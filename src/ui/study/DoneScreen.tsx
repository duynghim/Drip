import { Hourglass, Zap } from 'lucide-react'
import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { formatDuration } from '../../domain/intervals'
import { successRate, type SessionStats } from '../../domain/sessionStats'
import { computeStreak, answersByDay } from '../../domain/streak'
import { useStudyDay } from '../data/useStudyDay'
import { useDailyRange } from '../data/hooks'
import { btn } from '../shared/classes'
import { DripBuddy } from '../shared/DripBuddy'
import { Flame } from '../shared/Flame'
import { celebrate } from '../shared/haptics'
import { sfx } from '../shared/sound'

interface Props {
  stats: SessionStats
  bestCombo?: number
  /** Cards still waiting for their learning step (< 1 day). Shown instead of the party when > 0. */
  waitingLabel?: string | null
  onStudyEarly?: () => void
}

/** Counts 0 -> value with an ease-out; jumps straight to the value for reduced motion. */
function CountUp({ value, delay = 0 }: { value: number; delay?: number }) {
  const reduce = useReducedMotion() ?? false
  const [n, setN] = useState(reduce ? value : 0)
  useEffect(() => {
    if (reduce) return
    const c = animate(0, value, { duration: 1.1, delay, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [value, delay, reduce])
  return <>{reduce ? value : n}</>
}

export function DoneScreen({ stats, bestCombo = 0, waitingLabel, onStudyEarly }: Props) {
  const reduceMotion = useReducedMotion() ?? false
  const dayKey = useStudyDay()
  const range = useDailyRange(400)
  const streak = range.status === 'ready' ? computeStreak(answersByDay(range.data), dayKey) : null
  const studied = stats.answered > 0
  const celebrating = studied && !waitingLabel
  const xp = stats.answered * 10 + bestCombo * 2

  useEffect(() => {
    if (!celebrating) return
    sfx.fanfare()
    celebrate()
  }, [celebrating])

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      {celebrating && !reduceMotion && <Confetti />}
      <motion.div
        initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        className={waitingLabel ? 'flex size-28 items-center justify-center rounded-full bg-card text-link shadow-[var(--shadow-cloud)] ring-2 ring-line' : ''}
        aria-hidden="true"
      >
        {waitingLabel ? <Hourglass size={52} /> : <DripBuddy mood={celebrating ? 'cheer' : 'happy'} size={132} />}
      </motion.div>

      <div>
        <h1 className="text-3xl font-extrabold" data-testid="done-title">
          {waitingLabel ? 'Waiting for learning cards' : studied ? 'Lesson complete!' : 'Nothing to review'}
        </h1>
        {waitingLabel && <p className="mt-1 text-ink-soft">Next card in {waitingLabel}</p>}
      </div>

      {studied && (
        <motion.dl
          className="grid w-full max-w-sm grid-cols-3 gap-3"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.35 } } }}
        >
          <Stat label="Total XP" tone="text-hard-ink" icon={<Zap size={16} fill="currentColor" aria-hidden="true" />} value={<CountUp value={xp} delay={0.4} />} />
          <Stat label="Time" tone="text-link" value={formatDuration(stats.totalMs)} />
          <Stat label="Recall" tone="text-good-ink" value={<><CountUp value={Math.round(successRate(stats) * 100)} delay={0.6} />%</>} />
        </motion.dl>
      )}

      {streak !== null && streak > 0 && (
        <motion.div
          initial={reduceMotion ? false : { scale: 0.6, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.9 }}
          className="flex items-center gap-3 rounded-3xl bg-coral/15 px-5 py-2 ring-2 ring-coral/30"
        >
          <Flame size={40} />
          <p className="text-left leading-tight">
            <span className="block text-3xl font-extrabold text-coral">
              <CountUp value={streak} delay={1} />
            </span>
            <span className="text-sm font-bold text-ink-soft">day streak</span>
          </p>
        </motion.div>
      )}

      <div className="flex w-full max-w-sm flex-col gap-2">
        {waitingLabel && onStudyEarly && (
          <button type="button" className={`${btn.secondary} min-h-14`} onClick={onStudyEarly}>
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

function Stat({ label, value, tone, icon }: { label: string; value: React.ReactNode; tone: string; icon?: React.ReactNode }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 24, scale: 0.9 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 18 } } }}
      className="rounded-3xl bg-card p-3 shadow-[var(--shadow-cloud)] ring-2 ring-line"
    >
      <dt className={`flex items-center justify-center gap-1 text-[11px] font-extrabold uppercase tracking-wide ${tone}`}>
        {icon}
        {label}
      </dt>
      <dd className="mt-1 whitespace-nowrap text-2xl font-extrabold tabular-nums">{value}</dd>
    </motion.div>
  )
}

const CONFETTI_COLORS = ['bg-drop', 'bg-coral', 'bg-mastered', 'bg-hard', 'bg-deck-3', 'bg-[#FFC800]']

/** Two bursts of 48 pieces from behind the mascot; they arc up, then fall with gravity. Transform + opacity only. */
function Confetti() {
  const pieces = Array.from({ length: 96 }, (_, i) => {
    const burst = i % 2
    const angle = -Math.PI / 2 + ((((i * 53) % 100) / 100) - 0.5) * Math.PI * 1.5
    const dist = 140 + ((i * 37) % 170)
    return { i, burst, x: Math.cos(angle) * dist, up: Math.sin(angle) * dist, round: i % 5 === 0 }
  })
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[30%] size-0">
      {pieces.map((p) => (
        <motion.span
          key={p.i}
          className={`absolute -ml-1 -mt-1 block ${p.round ? 'size-2.5 rounded-full' : 'h-3 w-2 rounded-sm'} ${CONFETTI_COLORS[p.i % CONFETTI_COLORS.length]}`}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.5 }}
          animate={{ x: [0, p.x, p.x * 1.15], y: [0, p.up, p.up + 420], opacity: [1, 1, 0], rotate: 360 + p.i * 40, scale: 1 }}
          transition={{ duration: 2.1 + (p.i % 5) * 0.15, delay: p.burst * 0.5 + (p.i % 7) * 0.02, times: [0, 0.4, 1], ease: 'easeOut' }}
        />
      ))}
    </div>
  )
}
