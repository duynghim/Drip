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
          className={`${inlineInput} min-w-48 flex-1`}
          placeholder="Tìm trong thẻ (không cần dấu)…"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setShown(PAGE)
          }}
        />
        <select
          className={inlineInput}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as StatusFilter)
            setShown(PAGE)
          }}
        >
          {FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <p className="mb-2 text-sm text-ink-soft">
        {filtered.length === cards.length ? `${cards.length} thẻ` : `${filtered.length} / ${cards.length} thẻ`}
      </p>

      {cards.length === 0 ? (
        <p className="py-10 text-center text-ink-soft">Bộ thẻ trống. Thêm thẻ bằng nút + hoặc nhập CSV.</p>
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
                  className={`block w-full rounded-2xl px-2 py-3 text-left hover:bg-surface ${editing ? 'bg-surface' : ''}`}
                >
                  <span className="line-clamp-2 font-semibold">{plainPreview(card.front)}</span>
                  <span className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{plainPreview(card.back)}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 font-semibold ${STATUS_BADGE[s]}`}>{STATUS_LABEL[s]}</span>
                    {due && (
                      <span
                        className={`inline-flex items-center gap-1 whitespace-nowrap ${
                          due.now ? 'rounded-full bg-brand-700 px-2.5 py-1 font-semibold text-white' : 'font-medium text-ink-soft'
                        }`}
                      >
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
