import { Flame, Target, Zap, CalendarDays, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { fetchLeeches, fetchRecentRatedLogs, fetchStartedCards } from '../../data/stats'
import { LEECH_THRESHOLD } from '../../domain/cardFilter'
import { forecast } from '../../domain/forecast'
import { shiftDayKey } from '../../domain/dates'
import { answersByDay, computeStreak } from '../../domain/streak'
import { computeRetention, type Retention } from '../../domain/stats'
import type { Card } from '../../domain/types'
import { plainPreview } from '../decks/cardFormat'
import { useUser } from '../auth/useAuth'
import { useDailyRange } from '../data/hooks'
import { useStudyDay } from '../data/useStudyDay'
import { ForecastChart } from './ForecastChart'
import { Heatmap } from './Heatmap'
import { Skeleton } from '../shared/states'

const FORECAST_DAYS = 30
const RETENTION_DAYS = 30

type Loaded<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }

export function StatsPage() {
  const { uid } = useUser()
  const dayKey = useStudyDay()
  const range = useDailyRange(400)
  const [retention, setRetention] = useState<Loaded<Retention>>({ status: 'loading' })
  const [due, setDue] = useState<Loaded<number[]>>({ status: 'loading' })
  const [leeches, setLeeches] = useState<Loaded<Card[]>>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    const since = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000)
    fetchRecentRatedLogs(uid, since)
      .then((logs) => !cancelled && setRetention({ status: 'ready', data: computeRetention(logs) }))
      .catch((e: unknown) => {
        console.error('[stats] retention failed', e)
        if (!cancelled) setRetention({ status: 'error' })
      })
    fetchStartedCards(uid)
      .then((cards) => !cancelled && setDue({ status: 'ready', data: forecast(cards, FORECAST_DAYS, new Date()) }))
      .catch((e: unknown) => {
        console.error('[stats] forecast failed', e)
        if (!cancelled) setDue({ status: 'error' })
      })
    fetchLeeches(uid, LEECH_THRESHOLD)
      .then((cards) => !cancelled && setLeeches({ status: 'ready', data: cards }))
      .catch((e: unknown) => {
        console.error('[stats] leeches failed', e)
        if (!cancelled) setLeeches({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [uid])

  const counts = useMemo(() => (range.status === 'ready' ? answersByDay(range.data) : new Map<string, number>()), [range])
  const streak = computeStreak(counts, dayKey)
  const today = counts.get(dayKey) ?? 0
  const week = useMemo(() => {
    let sum = 0
    for (let i = 0; i < 7; i++) sum += counts.get(shiftDayKey(dayKey, i)) ?? 0
    return sum
  }, [counts, dayKey])

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <h1 className="text-3xl font-extrabold">Stats</h1>

      <motion.dl
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.08 } } }}
      >
        <Tile icon={Flame} tone="text-coral" label="Streak" value={`${streak}`} unit="days" />
        <Tile icon={Zap} tone="text-hard-ink" label="Today" value={`${today}`} unit="reviews" />
        <Tile icon={CalendarDays} tone="text-link" label="Last 7 days" value={`${week}`} unit="reviews" />
        <Tile
          icon={Target}
          tone="text-good-ink"
          label={`Retention (${RETENTION_DAYS}d)`}
          value={retention.status === 'ready' && retention.data.trueRetention !== null ? `${Math.round(retention.data.trueRetention * 100)}%` : '–'}
          unit={retention.status === 'ready' && retention.data.reviewAnswers > 0 ? `${retention.data.reviewAnswers} reviews` : 'not enough data'}
        />
      </motion.dl>

      <section className="space-y-3 rounded-sheet bg-card shadow-[var(--shadow-cloud)] p-5 ring-2 ring-line">
        <h2 className="text-lg font-semibold">History</h2>
        {range.status === 'loading' ? <Skeleton className="h-28" /> : <Heatmap counts={counts} todayKey={dayKey} />}
      </section>

      <section className="space-y-3 rounded-sheet bg-card shadow-[var(--shadow-cloud)] p-5 ring-2 ring-line">
        <h2 className="text-lg font-semibold">Forecast ({FORECAST_DAYS} days)</h2>
        {due.status === 'loading' && <Skeleton className="h-32" />}
        {due.status === 'error' && <p className="text-again">Could not load the forecast.</p>}
        {due.status === 'ready' && <ForecastChart counts={due.data} todayKey={dayKey} />}
      </section>

      {leeches.status === 'ready' && leeches.data.length > 0 && (
        <section className="space-y-3 rounded-sheet bg-card shadow-[var(--shadow-cloud)] p-5 ring-2 ring-line">
          <h2 className="text-lg font-semibold">Leeches ({leeches.data.length})</h2>
          <p className="text-sm text-ink-soft">Forgotten {LEECH_THRESHOLD}+ times. Rewrite these cards or split them up.</p>
          <ul className="divide-y divide-line">
            {leeches.data.map((c) => (
              <li key={c.id}>
                <Link to={`/decks/${c.deckId}?filter=leech`} className="flex items-center gap-3 py-3 hover:text-link">
                  <span className="min-w-0 flex-1 truncate">{plainPreview(c.front, 80)}</span>
                  <span className="shrink-0 text-sm text-ink-soft">{c.fsrs.lapses} lapses</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Tile({ icon: Icon, tone, label, value, unit }: { icon: LucideIcon; tone: string; label: string; value: string; unit: string }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 22, scale: 0.92 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 18 } } }}
      className="rounded-3xl bg-card p-4 shadow-[var(--shadow-cloud)] ring-2 ring-line"
    >
      <dt className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide ${tone}`}>
        <Icon size={16} aria-hidden="true" /> {label}
      </dt>
      <dd className="mt-1.5 text-4xl font-extrabold tabular-nums">{value}</dd>
      <dd className="text-sm font-semibold text-ink-soft">{unit || ' '}</dd>
    </motion.div>
  )
}
