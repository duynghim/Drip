import { Fragment, useDeferredValue, useEffect, useMemo, useState } from 'react'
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
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-ink-soft">
            <tr className="border-b border-brand-100">
              <th className="py-2 pr-3 font-medium sm:w-[38%]">Mặt trước</th>
              <th className="hidden py-2 pr-3 font-medium sm:table-cell">Mặt sau</th>
              <th className="w-20 py-2 pr-3 font-medium sm:w-24">Trạng thái</th>
              <th className="w-16 py-2 font-medium sm:w-24">Đến hạn</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((card) => {
              const s = cardStatus(card)
              const editing = editingId === card.id
              return (
                <Fragment key={card.id}>
                  <tr
                    tabIndex={0}
                    onClick={() => setEditingId(editing ? null : card.id)}
                    onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && setEditingId(editing ? null : card.id)}
                    className={`cursor-pointer border-b border-brand-50 align-top hover:bg-surface ${editing ? 'bg-surface' : ''}`}
                  >
                    <td className="py-3 pr-3">
                      {/* Phones have no back column: two lines of front + one of back instead */}
                      <p className="line-clamp-2 font-medium sm:line-clamp-none sm:truncate">{plainPreview(card.front)}</p>
                      <p className="mt-0.5 truncate text-ink-soft sm:hidden">{plainPreview(card.back)}</p>
                      {card.tags.length > 0 && (
                        <p className="mt-1 truncate text-xs text-link">{card.tags.map((t) => `#${t}`).join(' ')}</p>
                      )}
                    </td>
                    <td className="hidden truncate py-3 pr-3 text-ink-soft sm:table-cell">{plainPreview(card.back)}</td>
                    <td className="py-3 pr-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[s]}`}>
                        {STATUS_LABEL[s]}
                      </span>
                    </td>
                    <td className="py-3 text-ink-soft">{formatDue(card, now)}</td>
                  </tr>
                  {editing && (
                    <tr>
                      <td colSpan={4} className="py-3">
                        <CardEditor card={card} decks={decks} onDone={() => setEditingId(null)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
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
