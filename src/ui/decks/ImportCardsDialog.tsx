import { useEffect, useMemo, useState } from 'react'
import { fetchDeckFronts, importCards } from '../../data/cards'
import { createDeck } from '../../data/decks'
import { getScheduler } from '../../data/schedulerInstance'
import { planImport } from '../../domain/cardDraft'
import {
  SEPARATORS,
  columnCount,
  deckNameFromFile,
  guessMapping,
  parseWithSeparator,
  rowsToDrafts,
  type ColumnMapping,
  type Separator,
} from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn, input, label } from '../shared/classes'
import { DEFAULT_DECK_ICON } from '../shared/deckIcons'
import { Dialog } from '../shared/Dialog'

export type ImportTarget =
  /** Add cards to a deck that exists. */
  | { kind: 'deck'; deck: Deck }
  /** Create a deck from the import; the name defaults to the file name. */
  | { kind: 'new'; folderId?: string; color: number }

interface Props {
  open: boolean
  onClose: () => void
  target: ImportTarget
  /** Called with the new deck's id after "Open deck" (new-deck imports only). */
  onOpenDeck?: (deckId: string) => void
}

export function ImportCardsDialog({ open, onClose, target, onOpenDeck }: Props) {
  const title = target.kind === 'new' ? 'Import deck' : `Import cards into "${target.deck.name}"`
  return (
    <Dialog open={open} onClose={onClose} title={title} wide tall>
      {open && <ImportCards target={target} onDone={onClose} onOpenDeck={onOpenDeck} />}
    </Dialog>
  )
}

const PREVIEW_ROWS = 5

type Phase =
  | { name: 'edit' }
  | { name: 'saving' }
  | { name: 'done'; count: number; synced: boolean; deckId: string }
  | { name: 'error' }

function ImportCards({ target, onDone, onOpenDeck }: { target: ImportTarget; onDone: () => void; onOpenDeck?: (id: string) => void }) {
  const { uid } = useUser()
  const existingDeck = target.kind === 'deck' ? target.deck : null
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [separator, setSeparator] = useState<Separator>('auto')
  const [mapping, setMapping] = useState<ColumnMapping | null>(null)
  const [deckName, setDeckName] = useState('')
  const [nameTouched, setNameTouched] = useState(false)
  const [existing, setExisting] = useState<string[] | null>(existingDeck ? null : [])
  const [phase, setPhase] = useState<Phase>({ name: 'edit' })

  // Fronts already in the deck, for duplicate detection (one read of the deck)
  const existingId = existingDeck?.id
  useEffect(() => {
    if (!existingId) return
    let cancelled = false
    fetchDeckFronts(uid, existingId)
      .then((fronts) => !cancelled && setExisting(fronts))
      .catch((e: unknown) => {
        console.error('[import] could not read existing cards', e)
        if (!cancelled) setExisting([])
      })
    return () => {
      cancelled = true
    }
  }, [uid, existingId])

  const table = useMemo(() => (text.trim() ? parseWithSeparator(text, separator) : null), [text, separator])
  const columns = table ? columnCount(table.rows) : 0
  const plan = useMemo(
    () => (table && mapping && existing ? planImport(rowsToDrafts(table.rows, mapping), existing) : null),
    [table, mapping, existing],
  )

  // New text or a new separator: guess the columns again
  function load(newText: string, sep: Separator) {
    setText(newText)
    setSeparator(sep)
    setMapping(newText.trim() ? guessMapping(parseWithSeparator(newText, sep).rows) : null)
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    if (!nameTouched) setDeckName(deckNameFromFile(file.name))
    load(await file.text(), separator) // UTF-8; Google Sheets and Anki export UTF-8
  }

  const nameOk = target.kind === 'deck' || (deckName.trim().length > 0 && deckName.trim().length <= 100)
  const canImport = !!plan && plan.cards.length > 0 && columns >= 2 && nameOk && phase.name !== 'saving'

  async function runImport() {
    if (!plan || !canImport) return
    setPhase({ name: 'saving' })
    try {
      const scheduler = await getScheduler()
      const deckId =
        target.kind === 'deck'
          ? target.deck.id
          : createDeck(uid, {
              name: deckName.trim(),
              color: target.color,
              icon: DEFAULT_DECK_ICON,
              newPerDay: 20,
              ...(target.folderId ? { folderId: target.folderId } : {}),
            }).value
      const write = importCards(uid, scheduler, deckId, plan.cards)
      setPhase({ name: 'done', count: write.value, synced: false, deckId })
      write.synced.then(
        () => setPhase({ name: 'done', count: write.value, synced: true, deckId }),
        () => setPhase({ name: 'error' }),
      )
    } catch (e) {
      console.error('[import] import failed', e)
      setPhase({ name: 'error' })
    }
  }

  if (phase.name === 'done' || phase.name === 'error') {
    return (
      <div className="space-y-6">
        {phase.name === 'done' ? (
          <p>
            Added {phase.count} cards. <span className="text-ink-soft">{phase.synced ? 'Synced.' : 'Syncing…'}</span>
          </p>
        ) : (
          <p className="text-again">Saving failed; some cards may be missing. See the console.</p>
        )}
        <div className="flex justify-end gap-2">
          {phase.name === 'done' && target.kind === 'new' && onOpenDeck ? (
            <>
              <button className={btn.ghost} onClick={onDone}>
                Close
              </button>
              <button
                className={btn.primary}
                onClick={() => {
                  onDone()
                  onOpenDeck(phase.deckId)
                }}
              >
                Open deck
              </button>
            </>
          ) : (
            <button className={btn.primary} onClick={onDone}>
              Done
            </button>
          )}
        </div>
      </div>
    )
  }

  const headerNames = table && mapping?.hasHeader ? table.rows[0] : null
  const columnName = (i: number) => headerNames?.[i]?.trim() || `Column ${i + 1}`
  const previewRows = table && mapping ? rowsToDrafts(table.rows, mapping).slice(0, PREVIEW_ROWS) : []

  return (
    <div className="flex flex-1 flex-col space-y-5">
      {target.kind === 'new' && (
        <div>
          <label className={label} htmlFor="import-name">
            Deck name
          </label>
          <input
            id="import-name"
            className={input}
            value={deckName}
            maxLength={100}
            placeholder="Name"
            onChange={(e) => {
              setNameTouched(true)
              setDeckName(e.target.value)
            }}
          />
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <label className={label + ' !mb-0'} htmlFor="import-text">
            Paste text or choose a file
          </label>
          {/* Custom button: the native file input prints its label in the device language */}
          <label className={`${btn.secondary} min-h-10 cursor-pointer text-sm focus-within:ring-2 focus-within:ring-brand-500`}>
            Choose file
            <input
              type="file"
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
              className="sr-only"
              onChange={(e) => {
                void onFile(e.target.files?.[0])
                e.target.value = '' // picking the same file again must fire onChange
              }}
            />
          </label>
        </div>
        <textarea
          id="import-text"
          className={`${input} h-32 font-card text-base`}
          placeholder={'front, back\nfront, back'}
          value={text}
          onChange={(e) => {
            setFileName(null)
            load(e.target.value, separator)
          }}
        />
        {fileName && <p className="text-sm text-ink-soft">File: {fileName}</p>}

        <div role="radiogroup" aria-label="Separator" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-soft">Separator</span>
          {SEPARATORS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={separator === s.id}
              onClick={() => load(text, s.id)}
              className={`min-h-10 rounded-xl px-4 text-sm font-extrabold ${separator === s.id ? 'bg-brand-700 text-white shadow-[0_3px_0_var(--color-brand-800)]' : 'bg-brand-50 text-link hover:bg-brand-100'}`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {table && mapping && (
        <>
          {columns >= 2 && separator !== 'dash' && (
            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
              <ColumnSelect id="import-front" text="Front" value={mapping.front} columns={columns} name={columnName}
                onChange={(v) => setMapping({ ...mapping, front: v ?? 0 })} />
              <ColumnSelect id="import-back" text="Back" value={mapping.back} columns={columns} name={columnName}
                onChange={(v) => setMapping({ ...mapping, back: v ?? 0 })} />
              <ColumnSelect id="import-tags" text="Tag" value={mapping.tags} columns={columns} name={columnName} optional
                onChange={(v) => setMapping({ ...mapping, tags: v })} />
              <label className="col-span-2 flex min-h-12 items-center gap-3 text-sm sm:col-span-3">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={mapping.hasHeader}
                  onChange={(e) => setMapping({ ...mapping, hasHeader: e.target.checked })}
                />
                First row is a header
              </label>
            </div>
          )}

          {table.errors.length > 0 && (
            <p className="text-sm text-warn">
              {table.errors.length} format errors, e.g. {table.errors[0]}
            </p>
          )}
          {columns < 2 && <p className="text-sm text-again">Needs at least 2 columns (front and back). Try another separator.</p>}

          {previewRows.length > 0 && (
            <ul className="divide-y divide-brand-50 overflow-hidden rounded-2xl border border-line">
              {previewRows.map((row, i) => (
                <li key={i} className="px-4 py-3 text-sm">
                  <p className="whitespace-pre-wrap break-words">{row.front}</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-ink-soft">{row.back}</p>
                  {row.tags.length > 0 && <p className="mt-0.5 text-brand-600">{row.tags.join(' ')}</p>}
                </li>
              ))}
            </ul>
          )}

          <p className="text-sm text-ink-soft">
            {plan ? (
              <>
                {plan.cards.length} cards will be added
                {plan.duplicates > 0 && <> · {plan.duplicates} duplicates skipped</>}
                {plan.invalid > 0 && <> · {plan.invalid} invalid rows skipped</>}
              </>
            ) : (
              'Checking duplicates…'
            )}
          </p>
        </>
      )}

      <div className="sticky mt-auto -mx-6 flex justify-end gap-2 border-t-2 border-line bg-card px-6 pt-3 bottom-[calc(-1*max(1.5rem,env(safe-area-inset-bottom)))] -mb-[max(1.5rem,env(safe-area-inset-bottom))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
        <button className={btn.primary} disabled={!canImport} onClick={() => void runImport()}>
          {phase.name === 'saving' ? 'Importing…' : `Import ${plan?.cards.length ?? 0} cards`}
        </button>
      </div>
    </div>
  )
}

function ColumnSelect(props: {
  id: string
  text: string
  value: number | null
  columns: number
  name: (i: number) => string
  optional?: boolean
  onChange: (value: number | null) => void
}) {
  return (
    <div>
      <label className={label} htmlFor={props.id}>
        {props.text}
      </label>
      <select
        id={props.id}
        className={input}
        value={props.value ?? ''}
        onChange={(e) => props.onChange(e.target.value === '' ? null : Number(e.target.value))}
      >
        {props.optional && <option value="">None</option>}
        {Array.from({ length: props.columns }, (_, i) => (
          <option key={i} value={i}>
            {props.name(i)}
          </option>
        ))}
      </select>
    </div>
  )
}
