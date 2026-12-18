import { Flame, Hourglass } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { formatDuration } from '../../domain/intervals'
import { successRate, type SessionStats } from '../../domain/sessionStats'
import { computeStreak, answersByDay } from '../../domain/streak'
import { useStudyDay } from '../data/useStudyDay'
import { useDailyRange } from '../data/hooks'
import { btn } from '../shared/classes'
import { DripBuddy } from '../shared/DripBuddy'

interface Props {
  stats: SessionStats
  /** Cards still waiting for their learning step (< 1 day). Shown instead of the party when > 0. */
  waitingLabel?: string | null
  onStudyEarly?: () => void
}

export function DoneScreen({ stats, waitingLabel, onStudyEarly }: Props) {
  const reduceMotion = useReducedMotion() ?? false
  const dayKey = useStudyDay()
  const range = useDailyRange(400)
  const streak = range.status === 'ready' ? computeStreak(answersByDay(range.data), dayKey) : null
  const studied = stats.answered > 0

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      {studied && !waitingLabel && !reduceMotion && <Confetti />}
      <motion.div
        initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        className={waitingLabel ? 'flex size-28 items-center justify-center rounded-full bg-card text-link shadow-[var(--shadow-cloud)] ring-1 ring-line' : ''}
        aria-hidden="true"
      >
        {waitingLabel ? <Hourglass size={52} /> : <DripBuddy mood="happy" size={120} />}
      </motion.div>

      <div>
        <h1 className="text-3xl font-bold" data-testid="done-title">
          {waitingLabel ? 'Waiting for learning cards' : studied ? 'Done for today!' : 'Nothing to review'}
        </h1>
        {waitingLabel && <p className="mt-1 text-ink-soft">Next card in {waitingLabel}</p>}
      </div>

      {studied && (
        <dl className="grid w-full max-w-sm grid-cols-3 gap-3">
          <Stat label="Cards" value={String(stats.answered)} />
          <Stat label="Time" value={formatDuration(stats.totalMs)} />
          <Stat label="Recall" value={`${Math.round(successRate(stats) * 100)}%`} />
        </dl>
      )}

      {streak !== null && streak > 0 && (
        <p className="inline-flex items-center gap-2 rounded-full bg-coral/15 px-4 py-2 font-medium">
          <Flame size={18} className="text-coral" aria-hidden="true" /> {streak}-day streak
        </p>
      )}

      <div className="flex w-full max-w-sm flex-col gap-2">
        {waitingLabel && onStudyEarly && (
          <button type="button" className={`${btn.secondary} min-h-14 ring-1 ring-brand-200`} onClick={onStudyEarly}>
            Study early
          </button>
        )}
        <Link to="/" className={`${btn.primary} min-h-14 text-center`}>
          Home
        </Link>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl bg-card p-4 shadow-[var(--shadow-cloud)] ring-1 ring-line">
      <dd className="whitespace-nowrap text-lg font-semibold">{value}</dd>
      <dt className="text-xs text-ink-soft">{label}</dt>
    </div>
  )
}

const CONFETTI_COLORS = ['bg-drop', 'bg-coral', 'bg-mastered', 'bg-hard', 'bg-deck-3']

/** One burst when the session ends: 22 small pieces fly out from behind the icon and fade. Transform + opacity only. */
function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[34%] size-0">
      {Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.2
        const dist = 110 + ((i * 37) % 90)
        return (
          <motion.span
            key={i}
            className={`absolute -ml-1 -mt-1 block h-2.5 w-2 rounded-sm ${CONFETTI_COLORS[i % CONFETTI_COLORS.length]}`}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist + 40, opacity: 0, rotate: 240 + i * 25, scale: 1 }}
            transition={{ duration: 1.1 + (i % 4) * 0.12, ease: 'easeOut' }}
          />
        )
      })}
    </div>
  )
}
