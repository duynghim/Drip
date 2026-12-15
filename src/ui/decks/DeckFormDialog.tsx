import { Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { createDeck, updateDeck } from '../../data/decks'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn, input, label } from '../shared/classes'
import { DECK_COLOR_KEYS, DECK_COLORS } from '../shared/deckColors'
import { Dialog } from '../shared/Dialog'

interface Props {
  open: boolean
  onClose: () => void
  /** Edit this deck; omit to create a new one. */
  deck?: Deck
  /** Called with the id of a newly created deck. */
  onCreated?: (deckId: string) => void
  defaultColor?: number
}

export function DeckFormDialog({ open, onClose, deck, onCreated, defaultColor = 1 }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={deck ? 'Sửa bộ thẻ' : 'Bộ thẻ mới'}>
      {/* Remount on open so the form starts from the current deck values */}
      {open && <DeckForm deck={deck} onDone={onClose} onCreated={onCreated} defaultColor={defaultColor} />}
    </Dialog>
  )
}

function DeckForm({
  deck,
  onDone,
  onCreated,
  defaultColor,
}: {
  deck?: Deck
  onDone: () => void
  onCreated?: (deckId: string) => void
  defaultColor: number
}) {
  const { uid } = useUser()
  const [name, setName] = useState(deck?.name ?? '')
  const [color, setColor] = useState(deck?.color ?? defaultColor)
  const [newPerDay, setNewPerDay] = useState(String(deck?.newPerDay ?? 20))

  const perDay = Number(newPerDay)
  const valid = name.trim().length > 0 && name.trim().length <= 100 && Number.isInteger(perDay) && perDay >= 0 && perDay <= 9999

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    const values = { name: name.trim(), color, newPerDay: perDay }
    // Not awaiting `synced`: the local write shows up immediately, also offline
    if (deck) {
      updateDeck(uid, deck.id, values)
    } else {
      onCreated?.(createDeck(uid, values).value)
    }
    onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className={label} htmlFor="deck-name">
          Tên bộ thẻ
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

      <div>
        <span className={label}>Màu</span>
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
        <label className={label} htmlFor="deck-new">
          Thẻ mới mỗi ngày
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
          Hủy
        </button>
        <button type="submit" className={btn.primary} disabled={!valid}>
          {deck ? 'Lưu' : 'Tạo bộ thẻ'}
        </button>
      </div>
    </form>
  )
}
