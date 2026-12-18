import { Flame, Hourglass, PartyPopper } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router'
import { formatDuration } from '../../domain/intervals'
import { successRate, type SessionStats } from '../../domain/sessionStats'
import { computeStreak, answersByDay } from '../../domain/streak'
import { useStudyDay } from '../data/useStudyDay'
import { useDailyRange } from '../data/hooks'
import { btn } from '../shared/classes'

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
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <motion.div
        initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        className="flex size-28 items-center justify-center rounded-full bg-card text-link shadow-[var(--shadow-cloud)] ring-1 ring-line"
        aria-hidden="true"
      >
        {waitingLabel ? <Hourglass size={52} /> : <PartyPopper size={52} />}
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
