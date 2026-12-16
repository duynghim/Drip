import { Clock } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { cardStatus, filterCards, type StatusFilter } from '../../domain/cardFilter'
import { endOfStudyDayKey } from '../../domain/dates'
import type { Card, Deck } from '../../domain/types'
import { useStudyDay } from '../data/useStudyDay'
import { btn, inlineInput } from '../shared/classes'
import { CardEditor } from './CardEditor'
import { FILTER_OPTIONS, formatDue, plainPreview, STATUS_BADGE, STATUS_LABEL } from './cardFormat'

// Rendering thousands of rows at once is slow; show a page and grow on demand
const PAGE = 100

const CHIP = 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 font-semibold'

export function CardTable({ cards, decks }: { cards: Card[]; decks: Deck[] }) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [shown, setShown] = useState(PAGE)
  const [editingId, setEditingId] = useState<string | null>(null)
  const deferredText = useDeferredValue(text)

  const dayKey = useStudyDay()
  const dayEnd = useMemo(() => endOfStudyDayKey(dayKey), [dayKey])
  const filtered = useMemo(
    () => filterCards(cards, { text: deferredText, status, dayEnd }),
    [cards, deferredText, status, dayEnd],
  )
  const now = useNow(60_000)
  const visible = filtered.slice(0, shown)

  return (
    <div className="rounded-sheet bg-card p-5 ring-1 ring-line">
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          className={`${inlineInput} w-full`}
          placeholder="Tìm thẻ"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setShown(PAGE)
          }}
        />
        <div role="radiogroup" aria-label="Lọc theo trạng thái" className="-mx-1 flex w-full gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {FILTER_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={status === o.value}
              onClick={() => {
                setStatus(o.value)
                setShown(PAGE)
              }}
              className={`h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                status === o.value ? 'bg-brand-700 text-white' : 'bg-card text-ink-soft ring-1 ring-line hover:bg-brand-50'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-2 text-sm text-ink-soft">
        {filtered.length === cards.length ? `${cards.length} thẻ` : `${filtered.length} / ${cards.length} thẻ`}
      </p>

      {cards.length === 0 ? (
        <p className="py-10 text-center text-ink-soft">Chưa có thẻ.</p>
      ) : (
        // One block per card instead of a table: no columns to squeeze on a phone, status and due date sit together
        <ul className="-mx-2 divide-y divide-line">
          {visible.map((card) => {
            const s = cardStatus(card)
            const due = formatDue(card, now)
            const editing = editingId === card.id
            return (
              <li key={card.id}>
                <button
                  type="button"
                  aria-expanded={editing}
                  onClick={() => setEditingId(editing ? null : card.id)}
                  className={`block w-full rounded-2xl px-2 py-4 text-left hover:bg-surface ${editing ? 'bg-surface' : ''}`}
                >
                  <span className="line-clamp-2 font-semibold">{plainPreview(card.front)}</span>
                  <span className="mt-1 line-clamp-1 text-sm text-ink-soft">{plainPreview(card.back)}</span>
                  <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                    {/* Same chip shape for status and due-now; only the tint differs */}
                    <span className={`${CHIP} ${STATUS_BADGE[s]}`}>{STATUS_LABEL[s]}</span>
                    {due && (
                      <span className={due.now ? `${CHIP} bg-hard/15 text-hard-ink` : 'inline-flex h-7 items-center gap-1 whitespace-nowrap font-medium text-ink-soft'}>
                        <Clock size={13} aria-hidden="true" /> {due.text}
                      </span>
                    )}
                    {card.tags.length > 0 && (
                      <span className="min-w-0 truncate font-medium text-link">{card.tags.map((t) => `#${t}`).join(' ')}</span>
                    )}
                  </span>
                </button>
                {editing && (
                  <div className="px-2 pb-3">
                    <CardEditor card={card} decks={decks} onDone={() => setEditingId(null)} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {filtered.length > shown && (
        <div className="mt-4 text-center">
          <button className={btn.ghost} onClick={() => setShown((n) => n + PAGE)}>
            Hiện thêm ({filtered.length - shown} thẻ nữa)
          </button>
        </div>
      )}
    </div>
  )
}

/** Current time, refreshed every `intervalMs` (for "5 phút nữa" labels). */
function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
