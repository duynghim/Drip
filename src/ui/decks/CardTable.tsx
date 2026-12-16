import { ArrowDownUp, Check, Clock, ListFilter, MoreVertical, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { cardStatus, filterCards, type StatusFilter } from '../../domain/cardFilter'
import { endOfStudyDayKey } from '../../domain/dates'
import type { Card, Deck } from '../../domain/types'
import { useStudyDay } from '../data/useStudyDay'
import { btn, inlineInput } from '../shared/classes'
import { Dialog } from '../shared/Dialog'
import { CardEditor } from './CardEditor'
import { FILTER_OPTIONS, formatDue, plainPreview, STATUS_BADGE, STATUS_LABEL } from './cardFormat'
import type { StatusCounts } from './DeckSummary'

// Rendering thousands of rows at once is slow; show a page and grow on demand
const PAGE = 100

const CHIP = 'inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 font-semibold'

interface Props {
  cards: Card[]
  decks: Deck[]
  counts: StatusCounts
  searchOpen: boolean
  onCloseSearch: () => void
}

/** "Cards in deck" block: status split bar, sort + filter, optional search, one card per row. */
export function CardTable({ cards, decks, counts, searchOpen, onCloseSearch }: Props) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [oldestFirst, setOldestFirst] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const [editingId, setEditingId] = useState<string | null>(null)
  const deferredText = useDeferredValue(searchOpen ? text : '')

  const dayKey = useStudyDay()
  const dayEnd = useMemo(() => endOfStudyDayKey(dayKey), [dayKey])
  const filtered = useMemo(() => {
    const list = filterCards(cards, { text: deferredText, status, dayEnd })
    return oldestFirst ? list.toReversed() : list // the listener delivers newest first
  }, [cards, deferredText, status, dayEnd, oldestFirst])
  const now = useNow(60_000)
  const visible = filtered.slice(0, shown)
  const total = cards.length
  const filterLabel = FILTER_OPTIONS.find((o) => o.value === status)?.label

  return (
    <section className="space-y-4">
      <h2 className="px-1 text-xl font-bold">Thẻ trong bộ ({total})</h2>

      <div className="space-y-3 px-1">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-ink/8" role="img" aria-label={`${counts.mastered} đã thuộc, ${counts.learning} đang học, ${counts.notStudied} chưa học`}>
          {total > 0 && (
            <>
              <div className="bg-good" style={{ width: `${(counts.mastered / total) * 100}%` }} />
              <div className="bg-brand-500" style={{ width: `${(counts.learning / total) * 100}%` }} />
            </>
          )}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-hidden="true">
          <Legend dot="bg-good" value={counts.mastered} label="Đã thuộc" />
          <Legend dot="bg-brand-500" value={counts.learning} label="Đang học" />
          <Legend dot="bg-ink/10" value={counts.notStudied} label="Chưa học" />
        </ul>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOldestFirst((v) => !v)}
          className="flex h-11 items-center gap-2 rounded-full pr-4 pl-2 text-sm font-semibold text-ink-soft hover:bg-brand-50"
        >
          <ArrowDownUp size={20} aria-hidden="true" />
          <span className="rounded-full bg-ink/5 px-3 py-1.5 text-ink">{oldestFirst ? 'Cũ nhất' : 'Mới nhất'}</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className="ml-auto flex h-11 items-center gap-2 rounded-full pr-2 pl-4 text-sm font-semibold hover:bg-brand-50"
        >
          <span className={`rounded-full px-3 py-1.5 ${status === 'all' ? 'bg-ink/5 text-ink' : 'bg-brand-100 text-link'}`}>
            {status === 'all' ? 'Lọc' : filterLabel}
          </span>
          <ListFilter size={20} className="text-ink-soft" aria-hidden="true" />
        </button>
      </div>

      {searchOpen && (
        <div className="relative">
          <input
            type="search"
            autoFocus
            className={`${inlineInput} w-full pr-12`}
            placeholder="Tìm thẻ"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setShown(PAGE)
            }}
          />
          <button
            type="button"
            aria-label="Đóng tìm kiếm"
            onClick={() => {
              setText('')
              onCloseSearch()
            }}
            className="absolute top-0 right-0 flex size-12 items-center justify-center text-ink-soft"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      )}

      {total === 0 ? (
        <p className="py-10 text-center text-ink-soft">Chưa có thẻ.</p>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-ink-soft">Không có thẻ nào khớp.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((card) => {
            const s = cardStatus(card)
            const due = formatDue(card, now)
            const editing = editingId === card.id
            const toggle = () => setEditingId(editing ? null : card.id)
            return (
              <li key={card.id} className="rounded-3xl bg-card ring-1 ring-line">
                <div className="flex items-start gap-1 py-2 pr-1 pl-5">
                  <button type="button" aria-expanded={editing} onClick={toggle} className="min-w-0 flex-1 py-3 text-left">
                    <span className="line-clamp-3 text-base">{plainPreview(card.front)}</span>
                    {/* Same chip shape for status and due-now; only the tint differs */}
                    <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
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
                  <button
                    type="button"
                    aria-label="Sửa thẻ"
                    onClick={toggle}
                    className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink hover:bg-brand-50"
                  >
                    <MoreVertical size={22} aria-hidden="true" />
                  </button>
                </div>
                {editing && (
                  <div className="px-4 pb-4">
                    <CardEditor card={card} decks={decks} onDone={() => setEditingId(null)} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {filtered.length > shown && (
        <div className="text-center">
          <button className={btn.ghost} onClick={() => setShown((n) => n + PAGE)}>
            Hiện thêm ({filtered.length - shown} thẻ nữa)
          </button>
        </div>
      )}

      <Dialog open={filterOpen} onClose={() => setFilterOpen(false)} title="Lọc">
        <ul className="-mx-2 space-y-1" role="radiogroup" aria-label="Lọc theo trạng thái">
          {FILTER_OPTIONS.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="radio"
                aria-checked={status === o.value}
                onClick={() => {
                  setStatus(o.value)
                  setShown(PAGE)
                  setFilterOpen(false)
                }}
                className="flex min-h-14 w-full items-center justify-between rounded-2xl px-4 text-left text-base font-medium hover:bg-brand-50"
              >
                {o.label}
                {status === o.value && <Check size={22} className="text-link" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </section>
  )
}

function Legend({ dot, value, label }: { dot: string; value: number; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`size-3 rounded-full ${dot}`} />
      <span>
        <b className="font-semibold">{value}</b> {label}
      </span>
    </li>
  )
}

/** Current time, refreshed every `intervalMs` (for "Còn 5 phút" labels). */
function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
