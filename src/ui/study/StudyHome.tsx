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
  const streak = useMemo(() => computeStreak(answersByDay(entries), dayKey), [entries, dayKey])

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3">
        <h1 className="mr-auto text-3xl font-bold text-brand-700">Drip 💧</h1>
        <p
          className={`rounded-full px-4 py-2 text-sm font-semibold ${streak > 0 ? 'bg-drop-soft text-brand-700' : 'bg-card text-ink-soft'}`}
          data-testid="streak"
        >
          🔥 {streak} ngày
        </p>
      </header>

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

      {decks.status === 'ready' && (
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
      className={`flex min-h-32 items-center gap-4 rounded-card p-5 text-white shadow-lg shadow-brand-700/10 transition active:scale-[0.98] motion-reduce:transition-none ${color.bg}`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-bold">{deck.name}</p>
        <p className="mt-2 text-sm text-white/90">
          {remaining === null ? 'Đang tải…' : remaining > 0 ? `${remaining} thẻ cần ôn` : 'Xong hôm nay 🎉'}
        </p>
      </div>
      <ProgressRing value={total === 0 ? 0 : done / total} size={64}>
        {remaining === null ? '' : `${done}/${total}`}
      </ProgressRing>
    </Link>
  )
}
