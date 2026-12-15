import { Check, Flame, Play } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { buildQueue } from '../../domain/queue'
import { answersByDay, computeStreak, type DailyEntry } from '../../domain/streak'
import type { Deck } from '../../domain/types'
import { useDailyRange, useDecks, useStudyCards } from '../data/hooks'
import { useStudyDay } from '../data/useStudyDay'
import { isBackupOverdue } from '../shared/backupReminder'
import { btn } from '../shared/classes'
import { DeckBadge } from '../shared/DeckBadge'
import { DripMark } from '../shared/DripMark'
import { EmptyState, ErrorState, ListSkeleton } from '../shared/states'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
import { useNow } from './useNow'

const EMPTY: DailyEntry[] = []

/** Home tab: what is left to study today first, then one row per deck. */
export function StudyHome() {
  const decks = useDecks()
  const range = useDailyRange(400)
  const dayKey = useStudyDay()

  const entries = range.status === 'ready' ? range.data : EMPTY
  const byDay = useMemo(() => answersByDay(entries), [entries])
  const streak = computeStreak(byDay, dayKey)
  const todayDone = byDay.get(dayKey) ?? 0

  // Each tile already builds its own queue; collect the counts here instead of building them twice
  const [remainingByDeck, setRemainingByDeck] = useState<Record<string, number>>({})
  const reportRemaining = useCallback((deckId: string, n: number) => {
    setRemainingByDeck((prev) => (prev[deckId] === n ? prev : { ...prev, [deckId]: n }))
  }, [])
  const deckIds = decks.status === 'ready' ? decks.data.map((d) => d.id) : []
  const known = deckIds.filter((id) => id in remainingByDeck)
  const totalRemaining = known.length === deckIds.length ? known.reduce((sum, id) => sum + remainingByDeck[id], 0) : null

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3">
        <DripMark size={40} />
        <h1 className="mr-auto text-2xl font-bold">Drip</h1>
        <p
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-bold ring-1 ring-line"
          data-testid="streak"
          aria-label={`${streak} ngày liên tiếp`}
        >
          <Flame size={18} className="text-hard" aria-hidden="true" /> {streak}
        </p>
      </header>

      <section className="relative overflow-hidden rounded-sheet bg-gradient-to-br from-brand-700 to-brand-500 p-6 text-white shadow-lg shadow-brand-700/20">
        <div aria-hidden="true" className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
        {totalRemaining === 0 && deckIds.length > 0 ? (
          <>
            <p className="text-2xl font-bold">{todayDone > 0 ? 'Xong hết hôm nay!' : 'Không có thẻ cần ôn'}</p>
            <p className="mt-1 text-sm font-medium text-white/90">
              Đã ôn <span data-testid="today-count">{todayDone}</span> thẻ. Quay lại vào ngày mai.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-white/90">Cần ôn hôm nay</p>
            <p className="mt-1 text-5xl font-bold">
              {totalRemaining ?? '–'}
              <span className="ml-2 text-lg font-semibold text-white/90">thẻ</span>
            </p>
            <p className="mt-2 text-sm font-medium text-white/90">
              Đã ôn <span data-testid="today-count">{todayDone}</span> thẻ
            </p>
          </>
        )}
      </section>

      {isBackupOverdue() && (
        <Link to="/settings" className="flex min-h-12 items-center rounded-2xl bg-hard/15 px-4 py-3 text-sm font-medium">
          Đã hơn 30 ngày chưa sao lưu. Chạm để xuất file sao lưu.
        </Link>
      )}

      {decks.status === 'loading' && <ListSkeleton />}
      {decks.status === 'error' && <ErrorState message="Không tải được danh sách deck." />}

      {decks.status === 'ready' && decks.data.length === 0 && (
        <EmptyState title="Chưa có bộ thẻ nào">
          <p>Tạo bộ thẻ rồi thêm thẻ để bắt đầu ôn.</p>
          <Link to="/decks" className={`${btn.primary} mt-5`}>
            Tạo bộ thẻ
          </Link>
        </EmptyState>
      )}

      {decks.status === 'ready' && decks.data.length > 0 && (
        <>
          <h2 className="px-1 pt-1 text-lg font-bold">Bộ thẻ của bạn</h2>
          <ul className="space-y-3">
            {decks.data.map((deck) => (
              <li key={deck.id}>
                <DeckTile deck={deck} entries={entries} dayKey={dayKey} onRemaining={reportRemaining} />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

function DeckTile({
  deck,
  entries,
  dayKey,
  onRemaining,
}: {
  deck: Deck
  entries: DailyEntry[]
  dayKey: string
  onRemaining: (deckId: string, n: number) => void
}) {
  const cards = useStudyCards(deck)
  const now = useNow(30_000) // learning cards become due while the home screen is open
  const color = DECK_COLORS[deck.color as DeckColor] ?? DECK_COLORS[1]

  const today = useMemo(() => {
    let newDone = 0
    let reviewDone = 0
    for (const e of entries) {
      if (e.day === dayKey && e.deckId === deck.id) {
        newDone += e.newDone
        reviewDone += e.reviewDone
      }
    }
    return { newDone, reviewDone }
  }, [entries, dayKey, deck.id])

  const remaining = useMemo(() => {
    if (cards.status !== 'ready') return null
    return buildQueue({ cards: cards.data, newPerDay: deck.newPerDay, newDoneToday: today.newDone, now }).cards.length
  }, [cards, deck.newPerDay, today.newDone, now])

  useEffect(() => {
    if (remaining !== null) onRemaining(deck.id, remaining)
  }, [deck.id, remaining, onRemaining])

  const done = today.newDone + today.reviewDone
  const hasWork = remaining !== null && remaining > 0
  const total = remaining === null ? 0 : done + remaining

  return (
    <Link
      to={`/study/${deck.id}`}
      className="flex min-h-24 items-center gap-4 rounded-sheet bg-card p-4 shadow-sm shadow-brand-900/5 ring-1 ring-line transition active:scale-[0.98] motion-reduce:transition-none"
    >
      <DeckBadge color={deck.color} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-bold">{deck.name}</p>
        <p className="mt-0.5 text-sm text-ink-soft">
          {remaining === null ? 'Đang tải…' : remaining > 0 ? `${remaining} thẻ cần ôn` : done > 0 ? `Xong hôm nay · ${done} thẻ` : 'Chưa có thẻ cần ôn'}
        </p>
        <div
          className="mt-2.5 h-2 overflow-hidden rounded-full bg-brand-100"
          role="progressbar"
          aria-label={`Tiến độ hôm nay: ${deck.name}`}
          aria-valuenow={Math.round((total === 0 ? 0 : done / total) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${color.bg}`} style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }} />
        </div>
      </div>
      {/* Only a deck with cards left gets the strong play affordance; the rest stay quiet */}
      {hasWork ? (
        <span className={`flex size-12 shrink-0 items-center justify-center rounded-full text-white ${color.bg}`}>
          <Play size={22} fill="currentColor" aria-label="Học" />
        </span>
      ) : (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-ink-soft">
          <Check size={22} strokeWidth={2.5} aria-label="Không còn thẻ" />
        </span>
      )}
    </Link>
  )
}
