import { useEffect, useMemo, useState } from 'react'
import { fetchRecentRatedLogs, fetchStartedCards } from '../../data/stats'
import { forecast } from '../../domain/forecast'
import { shiftDayKey } from '../../domain/dates'
import { answersByDay, computeStreak } from '../../domain/streak'
import { computeRetention, type Retention } from '../../domain/stats'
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
      <h1 className="text-3xl font-bold">Thống kê</h1>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Chuỗi ngày" value={`${streak}`} unit="ngày" />
        <Tile label="Hôm nay" value={`${today}`} unit="lượt" />
        <Tile label="7 ngày qua" value={`${week}`} unit="lượt" />
        <Tile
          label={`Nhớ (${RETENTION_DAYS} ngày)`}
          value={retention.status === 'ready' && retention.data.trueRetention !== null ? `${Math.round(retention.data.trueRetention * 100)}%` : '–'}
          unit={retention.status === 'ready' && retention.data.reviewAnswers > 0 ? `${retention.data.reviewAnswers} lượt` : 'chưa đủ dữ liệu'}
        />
      </dl>

      <section className="space-y-3 rounded-sheet bg-card p-5 ring-1 ring-line">
        <h2 className="text-lg font-bold">Lịch sử ôn</h2>
        {range.status === 'loading' ? <Skeleton className="h-28" /> : <Heatmap counts={counts} todayKey={dayKey} />}
      </section>

      <section className="space-y-3 rounded-sheet bg-card p-5 ring-1 ring-line">
        <h2 className="text-lg font-bold">Dự báo {FORECAST_DAYS} ngày</h2>
        {due.status === 'loading' && <Skeleton className="h-32" />}
        {due.status === 'error' && <p className="text-again">Không tải được dự báo.</p>}
        {due.status === 'ready' && <ForecastChart counts={due.data} todayKey={dayKey} />}
      </section>

      <p className="text-sm text-ink-soft">
        "Nhớ" là tỉ lệ bấm khác "Lại" trên các thẻ đã thuộc (không tính bước học đầu), mục tiêu của thuật toán là 90%.
      </p>
    </div>
  )
}

function Tile({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-line">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="mt-1 text-3xl font-bold text-link">{value}</dd>
      <dd className="text-sm text-ink-soft">{unit || ' '}</dd>
    </div>
  )
}
