import { Flame, Play } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { buildQueue } from '../../domain/queue'
import { answersByDay, computeStreak, type DailyEntry } from '../../domain/streak'
import type { Deck } from '../../domain/types'
import { useDailyRange, useDecks, useStudyCards } from '../data/hooks'
import { useStudyDay } from '../data/useStudyDay'
import { isBackupOverdue } from '../shared/backupReminder'
import { btn } from '../shared/classes'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
import { ProgressRing } from './DeckProgressRing'
import { useNow } from './useNow'

const EMPTY: DailyEntry[] = []

/** Home tab: one coloured tile per deck with today's progress, plus the streak. */
export function StudyHome() {
  const decks = useDecks()
  const range = useDailyRange(400)
  const dayKey = useStudyDay()

  const entries = range.status === 'ready' ? range.data : EMPTY
  const byDay = useMemo(() => answersByDay(entries), [entries])
  const streak = computeStreak(byDay, dayKey)
  const todayDone = byDay.get(dayKey) ?? 0

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold text-brand-700">Drip 💧</h1>
      </header>

      <section className="relative overflow-hidden rounded-card bg-gradient-to-br from-brand-700 to-brand-500 p-6 text-white shadow-xl shadow-brand-700/25">
        <div aria-hidden="true" className="absolute -right-8 -top-8 size-36 rounded-full bg-white/10" />
        <p className="text-sm font-medium text-white/80">Hôm nay bạn đã ôn</p>
        <p className="mt-1 text-5xl font-bold" data-testid="today-count">
          {todayDone}
          <span className="ml-2 text-lg font-semibold text-white/80">thẻ</span>
        </p>
        <p
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-sm font-semibold"
          data-testid="streak"
        >
          <Flame size={16} aria-hidden="true" /> {streak} ngày liên tiếp
        </p>
      </section>

      {isBackupOverdue() && (
        <Link to="/settings" className="block rounded-btn bg-hard/20 px-4 py-3 text-sm font-medium">
          Đã hơn 30 ngày chưa sao lưu. Chạm để xuất file sao lưu.
        </Link>
      )}

      {decks.status === 'loading' && <p className="text-ink-soft">Đang tải…</p>}
      {decks.status === 'error' && <p className="text-again">Không tải được danh sách deck. Thử tải lại trang.</p>}

      {decks.status === 'ready' && decks.data.length === 0 && (
        <div className="space-y-4 rounded-card bg-card p-8 text-center text-ink-soft">
          <p>Chưa có deck nào. Tạo deck rồi thêm thẻ để bắt đầu ôn.</p>
          <Link to="/decks" className={`${btn.primary} inline-block`}>
            Tạo deck
          </Link>
        </div>
      )}

      {decks.status === 'ready' && decks.data.length > 0 && (
        <h2 className="px-1 pt-2 text-lg font-bold">Bộ thẻ của bạn</h2>
      )}

      {decks.status === 'ready' && decks.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {decks.data.map((deck) => (
            <li key={deck.id}>
              <DeckTile deck={deck} entries={entries} dayKey={dayKey} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function DeckTile({ deck, entries, dayKey }: { deck: Deck; entries: DailyEntry[]; dayKey: string }) {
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

  const done = today.newDone + today.reviewDone
  const total = remaining === null ? 0 : done + remaining

  return (
    <Link
      to={`/study/${deck.id}`}
      className={`relative flex min-h-44 flex-col justify-between overflow-hidden rounded-card p-5 text-white shadow-lg shadow-brand-900/15 transition active:scale-[0.98] motion-reduce:transition-none ${color.bg}`}
    >
      <div aria-hidden="true" className="absolute -right-6 -top-6 size-28 rounded-full bg-white/15" />
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate text-lg font-bold">{deck.name}</p>
        <ProgressRing value={total === 0 ? 0 : done / total} size={44} stroke={5}>
          {''}
        </ProgressRing>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-5xl font-bold leading-none">{remaining === null ? '–' : remaining}</p>
          <p className="mt-1 text-sm text-white/85">
            {remaining === null ? 'Đang tải…' : remaining > 0 ? 'thẻ cần ôn' : `Xong hôm nay · ${done} thẻ`}
          </p>
        </div>
        <span className="flex size-12 items-center justify-center rounded-full bg-white text-ink shadow-md">
          <Play size={22} fill="currentColor" aria-label="Học" />
        </span>
      </div>
    </Link>
  )
}
