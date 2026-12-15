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
        className="flex size-28 items-center justify-center rounded-full bg-brand-100 text-link"
        aria-hidden="true"
      >
        {waitingLabel ? <Hourglass size={52} /> : <PartyPopper size={52} />}
      </motion.div>

      <div>
        <h1 className="text-3xl font-bold" data-testid="done-title">
          {waitingLabel ? 'Chờ thẻ đang học' : studied ? 'Xong hôm nay!' : 'Không còn thẻ cần ôn'}
        </h1>
        <p className="mt-1 text-ink-soft">
          {waitingLabel
            ? `Thẻ kế tiếp đến hạn sau ${waitingLabel}.`
            : studied
              ? 'Mỗi giọt nhớ thêm một chút.'
              : 'Quay lại sau hoặc thêm thẻ mới vào deck.'}
        </p>
      </div>

      {studied && (
        <dl className="grid w-full max-w-sm grid-cols-3 gap-3">
          <Stat label="Thẻ" value={String(stats.answered)} />
          <Stat label="Thời gian" value={formatDuration(stats.totalMs)} />
          <Stat label="Nhớ" value={`${Math.round(successRate(stats) * 100)}%`} />
        </dl>
      )}

      {streak !== null && streak > 0 && (
        <p className="inline-flex items-center gap-2 rounded-full bg-hard/15 px-4 py-2 font-semibold">
          <Flame size={18} className="text-hard" aria-hidden="true" /> {streak} ngày liên tiếp
        </p>
      )}

      <div className="flex w-full max-w-sm flex-col gap-2">
        {waitingLabel && onStudyEarly && (
          <button type="button" className={`${btn.secondary} min-h-14 ring-1 ring-brand-200`} onClick={onStudyEarly}>
            Học sớm
          </button>
        )}
        <Link to="/" className={`${btn.primary} min-h-14 text-center`}>
          Về trang chính
        </Link>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-line">
      <dd className="whitespace-nowrap text-lg font-bold">{value}</dd>
      <dt className="text-xs text-ink-soft">{label}</dt>
    </div>
  )
}
