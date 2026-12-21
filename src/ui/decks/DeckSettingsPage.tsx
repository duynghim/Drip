import {
  Archive,
  Check,
  ArchiveRestore,
  ArrowLeft,
  ChevronRight,
  Copy,
  Download,
  FolderInput,
  Hash,
  Palette,
  Pencil,
  RotateCcw,
  Share2,
  Trash2,
  Import,
  type LucideIcon,
} from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { fetchDeckCards, importCards, resetDeckProgress } from '../../data/cards'
import { createDeck, deleteDeck, updateDeck } from '../../data/decks'
import { getScheduler } from '../../data/schedulerInstance'
import { cardsToCsv } from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { isNative } from '../../native/platform'
import { useUser } from '../auth/useAuth'
import { useDecks, useFolders } from '../data/hooks'
import { btn, input, label } from '../shared/classes'
import { DECK_COLOR_KEYS, DECK_COLORS } from '../shared/deckColors'
import { DECK_ICON_KEYS, DECK_ICONS, DEFAULT_DECK_ICON } from '../shared/deckIcons'
import { DeckBadge } from '../shared/DeckBadge'
import { Dialog } from '../shared/Dialog'
import { downloadText, safeFileName } from '../shared/download'
import { ErrorState, ListSkeleton } from '../shared/states'
import { showToast } from '../shared/toast'
import { ImportCardsDialog } from './ImportCardsDialog'

/** Route /decks/:deckId/settings */
export function DeckSettingsPage() {
  const { deckId } = useParams()
  const decks = useDecks()

  if (decks.status === 'loading')
    return (
      <div className="p-5">
        <ListSkeleton rows={2} />
      </div>
    )
  if (decks.status === 'error')
    return (
      <div className="p-5">
        <ErrorState message="Could not load the deck." />
      </div>
    )
  const deck = decks.data.find((d) => d.id === deckId)
  if (!deck) {
    return (
      <div className="space-y-3 p-6">
        <p>Deck not found.</p>
        <Link to="/decks" className="font-medium text-link underline">
          Back to decks
        </Link>
      </div>
    )
  }
  return <Settings key={deck.id} deck={deck} />
}

type DialogName = 'name' | 'look' | 'perDay' | 'folder' | 'import' | 'reset' | 'delete' | null

const ICON_BTN = 'flex size-12 shrink-0 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100'

function Settings({ deck }: { deck: Deck }) {
  const { uid } = useUser()
  const navigate = useNavigate()
  const folders = useFolders()
  const [dialog, setDialog] = useState<DialogName>(null)
  const [busy, setBusy] = useState<'export' | 'duplicate' | 'reset' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const folderName = folders.status === 'ready' ? folders.data.find((f) => f.id === deck.folderId)?.name : undefined
  const close = () => busy === null && setDialog(null)

  async function run(kind: NonNullable<typeof busy>, failure: string, work: () => Promise<void>) {
    setBusy(kind)
    setError(null)
    try {
      await work()
    } catch (e) {
      console.error(`[deck] ${kind} failed`, e)
      setError(failure)
      setDialog(null)
    } finally {
      setBusy(null)
    }
  }

  const exportDeck = () =>
    run('export', 'Export failed.', async () => {
      // Fresh full read: the card browser listener is capped
      const all = await fetchDeckCards(uid, deck.id)
      await downloadText(cardsToCsv(all), `${safeFileName(deck.name)}.csv`)
    })

  const duplicate = () =>
    run('duplicate', 'Duplicate failed.', async () => {
      const [scheduler, cards] = await Promise.all([getScheduler(), fetchDeckCards(uid, deck.id)])
      const copy = createDeck(uid, {
        name: `${deck.name} (copy)`.slice(0, 100),
        color: deck.color,
        newPerDay: deck.newPerDay,
        ...(deck.icon ? { icon: deck.icon } : {}),
        ...(deck.folderId ? { folderId: deck.folderId } : {}),
      })
      // Writes reach the server in order, so the deck exists before its cards are checked. Cards start as new.
      importCards(uid, scheduler, copy.value, cards.map((c) => ({ front: c.front, back: c.back, tags: c.tags })))
      showToast('Deck duplicated')
      navigate(`/decks/${copy.value}`)
    })

  const reset = () =>
    run('reset', 'Reset failed (needs a connection).', async () => {
      const scheduler = await getScheduler()
      await resetDeckProgress(uid, scheduler, deck.id)
      setDialog(null)
      showToast('Progress reset')
    })

  const remove = () =>
    run('delete', 'Delete failed (needs a connection).', async () => {
      await deleteDeck(uid, deck.id)
      navigate('/decks', { replace: true })
    })

  function toggleArchive() {
    updateDeck(uid, deck.id, { archived: !deck.archived })
    showToast(deck.archived ? 'Deck restored' : 'Deck archived')
  }

  return (
    <div className="mx-auto max-w-2xl pb-28 md:p-0">
      <header className="sticky top-0 z-10 flex items-center gap-1 border-b-2 border-line bg-card px-2 pt-[env(safe-area-inset-top)] md:static md:rounded-2xl md:border-0">
        <Link to={`/decks/${deck.id}`} className={ICON_BTN} aria-label="Back">
          <ArrowLeft size={26} aria-hidden="true" />
        </Link>
        <h1 className="flex-1 pr-12 text-center text-lg font-extrabold">Settings</h1>
      </header>

      <div className="space-y-4 px-4 pt-5 md:px-0">
        <div className="flex items-center gap-4 px-1">
          <DeckBadge color={deck.color} icon={deck.icon} size="lg" />
          <p className="min-w-0 text-xl font-extrabold break-words">{deck.name}</p>
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-again/10 px-4 py-3 text-again">
            {error}
          </p>
        )}

        <Group>
          <Row icon={Pencil} label="Rename deck" onClick={() => setDialog('name')} />
          <Row icon={Palette} label="Icon & color" onClick={() => setDialog('look')} />
          <Row icon={Hash} label="New cards per day" value={String(deck.newPerDay)} onClick={() => setDialog('perDay')} />
          {(folders.status !== 'ready' || folders.data.length > 0) && (
            <Row icon={FolderInput} label="Move deck" value={folderName ?? 'None'} onClick={() => setDialog('folder')} />
          )}
        </Group>

        <Group>
          <Row icon={Import} label="Import cards" onClick={() => setDialog('import')} />
          <Row icon={isNative ? Share2 : Download} label="Export deck" disabled={busy !== null} onClick={() => void exportDeck()} />
          <Row icon={Copy} label="Duplicate deck" disabled={busy !== null} onClick={() => void duplicate()} />
        </Group>

        <Group>
          <Row icon={RotateCcw} label="Reset progress" onClick={() => setDialog('reset')} />
          <Row icon={deck.archived ? ArchiveRestore : Archive} label={deck.archived ? 'Restore deck' : 'Archive deck'} onClick={toggleArchive} />
          <Row icon={Trash2} label="Delete deck" danger onClick={() => setDialog('delete')} />
        </Group>
      </div>

      <RenameDialog open={dialog === 'name'} onClose={close} deck={deck} />
      <PerDayDialog open={dialog === 'perDay'} onClose={close} deck={deck} />
      <MoveDialog open={dialog === 'folder'} onClose={close} deck={deck} />
      <LookDialog open={dialog === 'look'} onClose={close} deck={deck} />
      <ImportCardsDialog open={dialog === 'import'} onClose={close} target={{ kind: 'deck', deck }} />

      <Dialog open={dialog === 'reset'} onClose={close} title="Reset progress?">
        <p className="text-ink-soft">
          Every card in <span className="font-semibold text-ink">{deck.name}</span> becomes new again. Review history and stats are kept.
        </p>
        <Actions onCancel={close} busy={busy === 'reset'}>
          <button className={btn.dangerSolid} onClick={() => void reset()} disabled={busy !== null}>
            {busy === 'reset' ? 'Resetting…' : 'Reset'}
          </button>
        </Actions>
      </Dialog>

      <Dialog open={dialog === 'delete'} onClose={close} title="Delete deck?">
        <p className="text-ink-soft">
          <span className="font-semibold text-ink">{deck.name}</span> and all its cards, reviews and stats will be deleted. This cannot be undone.
        </p>
        <Actions onCancel={close} busy={busy === 'delete'}>
          <button className={btn.dangerSolid} onClick={() => void remove()} disabled={busy !== null}>
            {busy === 'delete' ? 'Deleting…' : 'Delete'}
          </button>
        </Actions>
      </Dialog>
    </div>
  )
}

function Group({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-line overflow-hidden rounded-sheet bg-card shadow-[var(--shadow-cloud)] px-2 ring-2 ring-line">{children}</ul>
}

function Row({
  icon: Icon,
  label: text,
  value,
  danger = false,
  disabled = false,
  onClick,
}: {
  icon: LucideIcon
  label: string
  value?: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`flex min-h-16 w-full items-center gap-4 px-3 text-left text-base font-bold transition active:translate-y-0.5 disabled:opacity-40 ${danger ? 'text-again' : ''}`}
      >
        <Icon size={24} aria-hidden="true" className="shrink-0" />
        <span className="min-w-0 flex-1 truncate">{text}</span>
        {value && <span className="max-w-[40%] truncate text-ink-soft">{value}</span>}
        {!danger && value !== undefined && <ChevronRight size={22} className="shrink-0 text-ink-soft" aria-hidden="true" />}
      </button>
    </li>
  )
}

function Actions({ onCancel, busy, children }: { onCancel: () => void; busy?: boolean; children: ReactNode }) {
  return (
    <div className="mt-6 flex justify-end gap-2">
      <button type="button" className={btn.ghost} onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      {children}
    </div>
  )
}

function RenameDialog({ open, onClose, deck }: { open: boolean; onClose: () => void; deck: Deck }) {
  return (
    <Dialog open={open} onClose={onClose} title="Rename deck">
      {open && <RenameForm deck={deck} onDone={onClose} />}
    </Dialog>
  )
}

function RenameForm({ deck, onDone }: { deck: Deck; onDone: () => void }) {
  const { uid } = useUser()
  const [name, setName] = useState(deck.name)
  const valid = name.trim().length > 0
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    updateDeck(uid, deck.id, { name: name.trim() })
    onDone()
  }
  return (
    <form onSubmit={submit}>
      <label className={label} htmlFor="rename-deck">
        Name
      </label>
      <input id="rename-deck" className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus required />
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={btn.primary} disabled={!valid}>
          Save
        </button>
      </div>
    </form>
  )
}

function PerDayDialog({ open, onClose, deck }: { open: boolean; onClose: () => void; deck: Deck }) {
  return (
    <Dialog open={open} onClose={onClose} title="New cards per day">
      {open && <PerDayForm deck={deck} onDone={onClose} />}
    </Dialog>
  )
}

function PerDayForm({ deck, onDone }: { deck: Deck; onDone: () => void }) {
  const { uid } = useUser()
  const [value, setValue] = useState(String(deck.newPerDay))
  const n = Number(value)
  const valid = value.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 9999
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    updateDeck(uid, deck.id, { newPerDay: n })
    onDone()
  }
  return (
    <form onSubmit={submit}>
      <input aria-label="New cards per day" className={`${input} w-32`} type="number" inputMode="numeric" min={0} max={9999} step={1} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={btn.primary} disabled={!valid}>
          Save
        </button>
      </div>
    </form>
  )
}

function MoveDialog({ open, onClose, deck }: { open: boolean; onClose: () => void; deck: Deck }) {
  const { uid } = useUser()
  const folders = useFolders()
  const list = folders.status === 'ready' ? folders.data : []
  const current = list.some((f) => f.id === deck.folderId) ? deck.folderId : undefined

  function pick(folderId: string | null) {
    if ((folderId ?? undefined) !== current) updateDeck(uid, deck.id, { folderId })
    onClose()
  }

  const option = (key: string, text: string, selected: boolean, folderId: string | null) => (
    <li key={key}>
      <button
        type="button"
        onClick={() => pick(folderId)}
        aria-pressed={selected}
        className={`flex min-h-14 w-full items-center rounded-2xl px-4 text-left text-base hover:bg-brand-50 active:bg-brand-100 ${selected ? 'bg-brand-50 font-semibold text-link' : ''}`}
      >
        {text}
      </button>
    </li>
  )

  return (
    <Dialog open={open} onClose={onClose} title="Move deck">
      <ul className="-mx-2 space-y-1">
        {option('none', 'None', current === undefined, null)}
        {list.map((f) => option(f.id, f.name, f.id === current, f.id))}
      </ul>
    </Dialog>
  )
}

function LookDialog({ open, onClose, deck }: { open: boolean; onClose: () => void; deck: Deck }) {
  return (
    <Dialog open={open} onClose={onClose} title="Icon & color">
      {open && <LookForm deck={deck} onDone={onClose} />}
    </Dialog>
  )
}

function LookForm({ deck, onDone }: { deck: Deck; onDone: () => void }) {
  const { uid } = useUser()
  const [color, setColor] = useState(deck.color)
  const [icon, setIcon] = useState(deck.icon ?? DEFAULT_DECK_ICON)
  const tint = DECK_COLORS[color as keyof typeof DECK_COLORS]
  function submit(e: FormEvent) {
    e.preventDefault()
    updateDeck(uid, deck.id, { color, icon })
    onDone()
  }
  return (
    <form onSubmit={submit} className="space-y-4">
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
              className={`flex aspect-square w-full items-center justify-center rounded-2xl ${on ? `${tint?.soft ?? ''} ${tint?.text ?? ''} ring-2 ring-current` : 'bg-ink/5 text-ink-soft hover:bg-brand-50'}`}
            >
              <Icon size={24} aria-hidden="true" />
            </button>
          )
        })}
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={btn.primary}>
          Save
        </button>
      </div>
    </form>
  )
}
