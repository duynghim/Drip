import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { buildQueue } from '../../domain/queue'
import { answersByDay, computeStreak, type DailyEntry } from '../../domain/streak'
import type { Deck } from '../../domain/types'
import { useDailyRange, useDecks, useStudyCards } from '../data/hooks'
import { useStudyDay } from '../data/useStudyDay'
import { isBackupOverdue } from '../shared/backupReminder'
import { btn } from '../shared/classes'
import { ProgressBar } from '../shared/ProgressBar'
import { DeckBadge } from '../shared/DeckBadge'
import { DripBuddy, type BuddyMood } from '../shared/DripBuddy'
import { Flame } from '../shared/Flame'
import { DripMark } from '../shared/DripMark'
import { EmptyState, ErrorState, ListSkeleton } from '../shared/states'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
import { useNow } from './useNow'

const EMPTY: DailyEntry[] = []

/** Home tab: what is left to study today first, then one row per deck. */
export function StudyHome() {
  const allDecks = useDecks()
  // Archived decks stay out of Home and the daily total
  const decks = useMemo(() => (allDecks.status === 'ready' ? { ...allDecks, data: allDecks.data.filter((d) => !d.archived) } : allDecks), [allDecks])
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

  const buddyMood: BuddyMood = totalRemaining === 0 ? 'cheer' : totalRemaining !== null && totalRemaining > 40 ? 'oops' : 'busy'

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3">
        <DripMark size={40} />
        <h1 className="mr-auto bg-gradient-to-b from-coral-soft to-coral bg-clip-text text-3xl font-extrabold text-transparent">Drip</h1>
        <Link
          to="/activity"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-card px-4 shadow-[var(--shadow-cloud)] ring-2 ring-line transition active:translate-y-1 active:shadow-none motion-reduce:transition-none"
          data-testid="streak"
          aria-label={`${streak}-day streak`}
        >
          <Flame size={20} lit={streak > 0} /> <span className="text-base font-extrabold text-coral">{streak}</span>
        </Link>
      </header>

      <section className="relative overflow-hidden rounded-sheet bg-card p-6 pr-32 text-ink min-h-40 shadow-[var(--shadow-cloud)] ring-2 ring-line">
        <Clouds />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pb-2">
          <DripBuddy mood={buddyMood} size={96} />
        </div>
        {totalRemaining === 0 && deckIds.length > 0 ? (
          <>
            <p className="relative text-2xl font-semibold">{todayDone > 0 ? 'All done for today!' : 'Nothing to review'}</p>
            <p className="relative mt-1 text-sm font-medium text-ink-soft">
              Reviewed <span data-testid="today-count">{todayDone}</span> cards
            </p>
          </>
        ) : (
          <>
            <p className="relative text-sm font-medium text-ink-soft">Due today</p>
            <p className="relative mt-1 text-5xl font-bold text-link">
              {totalRemaining ?? '–'}
              <span className="ml-2 text-lg font-medium text-ink-soft">cards</span>
            </p>
            <p className="relative mt-2 text-sm font-medium text-ink-soft">
              Reviewed <span data-testid="today-count">{todayDone}</span> cards
            </p>
            <div className="relative mt-3 w-2/3">
              <ProgressBar value={totalRemaining === null || todayDone + totalRemaining === 0 ? 0 : todayDone / (todayDone + totalRemaining)} fillClass="bg-coral" height={14} label="Daily goal" delay={0.2} />
              <p className="mt-1 text-xs font-extrabold uppercase tracking-wide text-ink-soft">Daily goal</p>
            </div>
          </>
        )}
      </section>

      {isBackupOverdue() && (
        <Link to="/settings" className="flex min-h-12 items-center rounded-full bg-hard/15 px-5 py-3 text-sm font-medium">
          No backup in 30 days. Tap to export.
        </Link>
      )}

      {decks.status === 'loading' && <ListSkeleton />}
      {decks.status === 'error' && <ErrorState message="Could not load decks." />}

      {decks.status === 'ready' && decks.data.length === 0 && (
        <EmptyState title="No decks yet">
          <Link to="/decks" className={`${btn.primary} mt-2`}>
            Create a deck
          </Link>
        </EmptyState>
      )}

      {decks.status === 'ready' && decks.data.length > 0 && (
        <>
          <h2 className="px-1 pt-1 text-xl font-extrabold">Your decks</h2>
          <ul className="space-y-3">
            {decks.data.map((deck, i) => (
              <motion.li key={deck.id} initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.08 * i }}>
                <DeckTile deck={deck} entries={entries} dayKey={dayKey} onRemaining={reportRemaining} />
              </motion.li>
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
      className={`flex min-h-24 items-center gap-4 rounded-sheet bg-card p-4 shadow-[var(--shadow-cloud)] ring-2 ring-line transition active:translate-y-1 active:shadow-none motion-reduce:transition-none ${hasWork ? '' : 'opacity-80'}`}
    >
      <DeckBadge color={deck.color} icon={deck.icon} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-extrabold">{deck.name}</p>
        <p className="mt-0.5 text-sm font-semibold text-ink-soft">
          {remaining === null ? 'Loading…' : remaining > 0 ? `${remaining} to review` : done > 0 ? `Done · ${done} reviewed` : 'Nothing due'}
        </p>
        <div className="mt-3">
          <ProgressBar value={total === 0 ? 0 : done / total} fillClass={color.bg} height={14} label={`Today's progress: ${deck.name}`} delay={0.1} />
        </div>
      </div>
      {hasWork ? (
        <span className="btn-3d btn-3d-primary flex min-h-11 shrink-0 items-center rounded-2xl px-4 text-xs" style={{ ['--face' as string]: `var(--color-deck-${deck.color})`, ['--edge' as string]: `color-mix(in srgb, var(--color-deck-${deck.color}) 65%, black)` }}>
          Start
        </span>
      ) : (
        <motion.span
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mastered text-white"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 12, delay: 0.3 }}
        >
          <Check size={22} strokeWidth={3.5} aria-label="Nothing due" />
        </motion.span>
      )}
    </Link>
  )
}

/** Two soft clouds that drift slowly behind the hero. Transform only, and static under reduced motion. */
function Clouds() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <motion.div className="absolute -right-6 top-3" animate={{ x: [0, -10, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}>
        <Cloud className="h-14 w-24 text-drop-soft" />
      </motion.div>
      <motion.div className="absolute -right-2 bottom-4" animate={{ x: [0, 12, 0] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}>
        <Cloud className="h-10 w-16 text-brand-100" />
      </motion.div>
    </div>
  )
}

function Cloud({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 96 56" className={className} fill="currentColor">
      <circle cx="28" cy="34" r="18" />
      <circle cx="52" cy="24" r="22" />
      <circle cx="74" cy="36" r="16" />
      <rect x="12" y="34" width="76" height="18" rx="9" />
    </svg>
  )
}
