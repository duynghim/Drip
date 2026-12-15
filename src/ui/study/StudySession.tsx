import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { answerCard, undoAnswer, type AnsweredCard } from '../../data/study'
import { buildQueue } from '../../domain/queue'
import { formatInterval } from '../../domain/intervals'
import { addAnswer, emptyStats, removeAnswer } from '../../domain/sessionStats'
import type { Card, Deck, Grade } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDailyCounts, useScheduler, useStudyCards } from '../data/hooks'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
import { tap } from '../shared/haptics'
import { DoneScreen } from './DoneScreen'
import { StudyCard } from './StudyCard'
import { useNow } from './useNow'

interface HistoryItem {
  previous: Card
  answered: AnsweredCard
  grade: Grade
  durationMs: number
}

/** Needs a <Suspense> boundary above (useScheduler suspends while ts-fsrs builds its scheduler). */
export function StudySession({ deck }: { deck: Deck }) {
  const { uid } = useUser()
  const scheduler = useScheduler()
  const cards = useStudyCards(deck)
  const counts = useDailyCounts(deck.id)
  const now = useNow(1000)

  const [aheadMs, setAheadMs] = useState(0) // "study early" pushes the clock forward to pull learning cards in
  const [stats, setStats] = useState(emptyStats)
  const [pinned, setPinned] = useState<Card | null>(null) // card restored by undo, shown until answered
  const [exitGrade, setExitGrade] = useState<Grade | null>(null)
  const history = useRef<HistoryItem[]>([])
  const [undoCount, setUndoCount] = useState(0)
  // Bumped on every answer/undo so a card re-shown after undo is a fresh component, never the exiting one revived
  const [slot, setSlot] = useState(0)

  const queue = useMemo(() => {
    if (cards.status !== 'ready' || counts.status !== 'ready') return null
    return buildQueue({
      cards: cards.data,
      newPerDay: deck.newPerDay,
      newDoneToday: counts.data.newDone,
      now: new Date(now.getTime() + aheadMs),
    })
  }, [cards, counts, deck.newPerDay, now, aheadMs])

  const current = pinned ?? queue?.cards[0] ?? null

  function handleAnswer(grade: Grade, durationMs: number) {
    if (!current) return
    const result = answerCard(uid, scheduler, current, grade, durationMs)
    history.current.push({ previous: current, answered: result.value, grade, durationMs })
    setUndoCount(history.current.length)
    setStats((s) => addAnswer(s, grade, durationMs))
    setExitGrade(grade)
    setPinned(null)
    setSlot((n) => n + 1)
  }

  function handleUndo() {
    const last = history.current.pop()
    if (!last) return
    undoAnswer(uid, last.previous, last.answered)
    tap()
    setUndoCount(history.current.length)
    setStats((s) => removeAnswer(s, last.grade, last.durationMs))
    setExitGrade(null)
    setPinned(last.previous)
    setSlot((n) => n + 1)
  }

  const undoRef = useRef(handleUndo)
  useEffect(() => {
    undoRef.current = handleUndo
  })
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const undoKey = ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') || (!e.ctrlKey && !e.metaKey && e.key === 'u')
      if (undoKey) {
        e.preventDefault()
        undoRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const accent = DECK_COLORS[deck.color as DeckColor] ?? DECK_COLORS[1]
  const done = counts.status === 'ready' ? counts.data.newDone + counts.data.reviewDone : 0
  const remaining = queue ? queue.cards.length : 0
  const progress = done + remaining === 0 ? 0 : done / (done + remaining)
  const waitMs = queue?.nextLearningAt ? Math.max(0, queue.nextLearningAt.getTime() - now.getTime() - aheadMs) : 0

  return (
    <div className="mx-auto flex h-dvh max-w-xl flex-col pt-[env(safe-area-inset-top)] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-2 px-2 py-2">
        <Link to="/" aria-label="Thoát" className="flex size-12 items-center justify-center rounded-full text-2xl text-ink-soft hover:bg-brand-50">
          ✕
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-center text-sm font-semibold text-ink-soft">{deck.name}</p>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-drop-soft" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${accent.bg}`} style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <button
          type="button"
          onClick={handleUndo}
          disabled={undoCount === 0}
          aria-label="Hoàn tác"
          className="flex size-12 items-center justify-center rounded-full text-2xl text-ink-soft hover:bg-brand-50 disabled:opacity-30"
        >
          ↶
        </button>
      </header>

      {cards.status === 'error' || counts.status === 'error' ? (
        <p className="m-6 text-center text-again">Không tải được thẻ. Thử tải lại trang.</p>
      ) : !queue ? (
        <p className="m-6 text-center text-ink-soft">Đang tải…</p>
      ) : current ? (
        <>
          <p className="px-6 pb-2 text-center text-xs text-ink-soft" data-testid="remaining">
            Còn {Math.max(remaining, 1)} thẻ
          </p>
          {/* Only the current card is mounted; the key resets flip state and timer for every new card or review */}
          <AnimatePresence mode="popLayout" custom={exitGrade} initial={false}>
            <motion.div key={`${current.id}:${slot}`} className="flex min-h-0 flex-1 flex-col">
              <StudyCard accent={accent} card={current} scheduler={scheduler} onAnswer={handleAnswer} />
            </motion.div>
          </AnimatePresence>
        </>
      ) : (
        <DoneScreen
          stats={stats}
          waitingLabel={queue.nextLearningAt ? formatInterval(waitMs) : null}
          onStudyEarly={queue.nextLearningAt ? () => setAheadMs((a) => a + waitMs + 1000) : undefined}
        />
      )}
    </div>
  )
}
