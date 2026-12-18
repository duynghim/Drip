import { Undo2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { answerCard, undoAnswer, type AnsweredCard } from '../../data/study'
import { buildQueue, mergeQueues } from '../../domain/queue'
import { formatInterval } from '../../domain/intervals'
import { addAnswer, emptyStats, removeAnswer } from '../../domain/sessionStats'
import type { Card, Deck, Grade } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDailyRange, useMultiStudyCards, useScheduler } from '../data/hooks'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
import { tap } from '../shared/haptics'
import { ErrorState, Skeleton } from '../shared/states'
import { DoneScreen } from './DoneScreen'
import { StudyCard } from './StudyCard'
import { useNow } from './useNow'

interface HistoryItem {
  previous: Card
  answered: AnsweredCard
  grade: Grade
  durationMs: number
}

/**
 * One deck, or every deck of a folder (`decks` has several entries). Each deck keeps its own daily new-card limit.
 * Needs a <Suspense> boundary above (useScheduler suspends while ts-fsrs builds its scheduler).
 */
export function StudySession({ decks, title, color }: { decks: Deck[]; title: string; color: number }) {
  const { uid } = useUser()
  const scheduler = useScheduler()
  const cards = useMultiStudyCards(decks)
  const daily = useDailyRange(1) // today's counters of all decks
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
    if (cards.status !== 'ready' || daily.status !== 'ready') return null
    const at = new Date(now.getTime() + aheadMs)
    return mergeQueues(
      decks.map((deck) =>
        buildQueue({
          cards: cards.data.filter((c) => c.deckId === deck.id),
          newPerDay: deck.newPerDay,
          newDoneToday: daily.data.filter((e) => e.deckId === deck.id).reduce((sum, e) => sum + e.newDone, 0),
          now: at,
        }),
      ),
    )
  }, [cards, daily, decks, now, aheadMs])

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

  const accent = DECK_COLORS[color as DeckColor] ?? DECK_COLORS[1]
  const deckIds = new Set(decks.map((d) => d.id))
  const done = daily.status === 'ready' ? daily.data.filter((e) => deckIds.has(e.deckId)).reduce((sum, e) => sum + e.newDone + e.reviewDone, 0) : 0
  const remaining = queue ? queue.cards.length : 0
  const progress = done + remaining === 0 ? 0 : done / (done + remaining)
  const waitMs = queue?.nextLearningAt ? Math.max(0, queue.nextLearningAt.getTime() - now.getTime() - aheadMs) : 0

  return (
    <div className="mx-auto flex h-dvh max-w-xl flex-col pt-[env(safe-area-inset-top)] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-2 px-2 py-2">
        <Link to="/" aria-label="Exit" className="flex size-12 items-center justify-center rounded-full text-ink-soft hover:bg-brand-50 active:bg-brand-100">
          <X size={26} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-center text-sm font-medium">{title}</p>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            {/* scaleX instead of width: animates on the compositor, springs a little past each step */}
            <motion.div className={`h-full origin-left rounded-full ${accent.bg}`} initial={false} animate={{ scaleX: progress }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} />
          </div>
        </div>
        <button
          type="button"
          onClick={handleUndo}
          disabled={undoCount === 0}
          aria-label="Undo"
          className="flex size-12 items-center justify-center rounded-full text-ink-soft hover:bg-brand-50 active:bg-brand-100 disabled:opacity-40"
        >
          <Undo2 size={24} aria-hidden="true" />
        </button>
      </header>

      {cards.status === 'error' || daily.status === 'error' ? (
        <div className="m-4"><ErrorState message="Could not load cards." /></div>
      ) : !queue ? (
        <div className="m-4 flex-1"><Skeleton className="h-full min-h-64 rounded-sheet" /></div>
      ) : current ? (
        <>
          <p className="px-6 py-2 text-center text-sm font-medium text-ink-soft" data-testid="remaining">
            {Math.max(remaining, 1)} left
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
