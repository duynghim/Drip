import { Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { createDeck, updateDeck } from '../../data/decks'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useFolders } from '../data/hooks'
import { btn, input, label } from '../shared/classes'
import { DECK_COLOR_KEYS, DECK_COLORS } from '../shared/deckColors'
import { DECK_ICON_KEYS, DECK_ICONS, DEFAULT_DECK_ICON } from '../shared/deckIcons'
import { Dialog } from '../shared/Dialog'

interface Props {
  open: boolean
  onClose: () => void
  /** Edit this deck; omit to create a new one. */
  deck?: Deck
  /** Called with the id of a newly created deck. */
  onCreated?: (deckId: string) => void
  defaultColor?: number
  /** Folder preselected for a new deck. */
  defaultFolderId?: string
}

export function DeckFormDialog({ open, onClose, deck, onCreated, defaultColor = 1, defaultFolderId }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={deck ? 'Edit deck' : 'New deck'}>
      {/* Remount on open so the form starts from the current deck values */}
      {open && <DeckForm deck={deck} onDone={onClose} onCreated={onCreated} defaultColor={defaultColor} defaultFolderId={defaultFolderId} />}
    </Dialog>
  )
}

function DeckForm({
  deck,
  onDone,
  onCreated,
  defaultColor,
  defaultFolderId,
}: {
  deck?: Deck
  onDone: () => void
  onCreated?: (deckId: string) => void
  defaultColor: number
  defaultFolderId?: string
}) {
  const { uid } = useUser()
  const [name, setName] = useState(deck?.name ?? '')
  const [color, setColor] = useState(deck?.color ?? defaultColor)
  const [icon, setIcon] = useState(deck?.icon ?? DEFAULT_DECK_ICON)
  const folders = useFolders()
  const folderList = folders.status === 'ready' ? folders.data : []
  // A deck pointing at a deleted folder counts as unfiled
  const [folderId, setFolderId] = useState(() => deck?.folderId ?? defaultFolderId ?? '')
  const effectiveFolderId = folders.status === 'ready' && !folderList.some((f) => f.id === folderId) ? '' : folderId
  const [newPerDay, setNewPerDay] = useState(String(deck?.newPerDay ?? 20))

  const perDay = Number(newPerDay)
  const valid = name.trim().length > 0 && name.trim().length <= 100 && Number.isInteger(perDay) && perDay >= 0 && perDay <= 9999

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    const values = { name: name.trim(), color, icon, newPerDay: perDay }
    // Not awaiting `synced`: the local write shows up immediately, also offline
    if (deck) {
      updateDeck(uid, deck.id, { ...values, folderId: effectiveFolderId || null })
    } else {
      onCreated?.(createDeck(uid, effectiveFolderId ? { ...values, folderId: effectiveFolderId } : values).value)
    }
    onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className={label} htmlFor="deck-name">
          Name
        </label>
        <input
          id="deck-name"
          className={input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          autoFocus
          required
        />
      </div>

      {folderList.length > 0 && (
        <div>
          <label className={label} htmlFor="deck-folder">
            Folder
          </label>
          <select id="deck-folder" className={input} value={effectiveFolderId} onChange={(e) => setFolderId(e.target.value)}>
            <option value="">None</option>
            {folderList.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <span className={label}>Color</span>
        <div className="grid grid-cols-7 gap-1.5">
          {DECK_COLOR_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={DECK_COLORS[key].name}
              aria-pressed={color === key}
              onClick={() => setColor(key)}
              className={`flex aspect-square w-full max-w-12 items-center justify-center rounded-full text-white ${DECK_COLORS[key].bg} ${color === key ? 'ring-4 ring-brand-200 ring-offset-2 ring-offset-card' : ''}`}
            >
              {color === key && <Check size={20} strokeWidth={3} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className={label}>Icon</span>
        <div className="grid grid-cols-5 gap-2">
          {DECK_ICON_KEYS.map((key) => {
            const Icon = DECK_ICONS[key]
            const on = icon === key
            return (
              <button
                key={key}
                type="button"
                aria-label={key}
                aria-pressed={on}
                onClick={() => setIcon(key)}
                className={`flex aspect-square w-full items-center justify-center rounded-2xl ${on ? `${DECK_COLORS[color as keyof typeof DECK_COLORS]?.soft ?? ''} ${DECK_COLORS[color as keyof typeof DECK_COLORS]?.text ?? ''} ring-2 ring-current` : 'bg-ink/5 text-ink-soft hover:bg-brand-50'}`}
              >
                <Icon size={24} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <label className={label} htmlFor="deck-new">
          New cards per day
        </label>
        <input
          id="deck-new"
          className={`${input} w-32`}
          type="number"
          min={0}
          max={9999}
          step={1}
          value={newPerDay}
          onChange={(e) => setNewPerDay(e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={btn.primary} disabled={!valid}>
          {deck ? 'Save' : 'Create'}
        </button>
      </div>
    </form>
  )
}
