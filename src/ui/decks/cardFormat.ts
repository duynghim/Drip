import type { CardStatus, StatusFilter } from '../../domain/cardFilter'
import type { Card } from '../../domain/types'

export const STATUS_LABEL: Record<CardStatus, string> = {
  new: 'Mới',
  learning: 'Đang học',
  review: 'Ôn tập',
  relearning: 'Học lại',
}

export const STATUS_BADGE: Record<CardStatus, string> = {
  new: 'bg-drop-soft text-brand-700',
  learning: 'bg-hard/15 text-hard',
  review: 'bg-easy/15 text-easy',
  relearning: 'bg-again/10 text-again',
}

export const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'due', label: 'Đến hạn hôm nay' },
  { value: 'new', label: 'Mới' },
  { value: 'learning', label: 'Đang học' },
  { value: 'review', label: 'Ôn tập' },
  { value: 'relearning', label: 'Học lại' },
]

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** "Đến hạn", "5 phút nữa", "3 ngày nữa", or a date when far away. New cards have no due date. */
export function formatDue(card: Card, now: Date): string {
  if (card.fsrs.state === 0) return '—'
  const diff = card.fsrs.dueAt.getTime() - now.getTime()
  if (diff <= 0) return 'Đến hạn'
  if (diff < HOUR) return `${Math.max(1, Math.round(diff / MINUTE))} phút nữa`
  if (diff < DAY) return `${Math.round(diff / HOUR)} giờ nữa`
  if (diff < 60 * DAY) return `${Math.round(diff / DAY)} ngày nữa`
  return card.fsrs.dueAt.toLocaleDateString('vi-VN')
}

/** First line of the text, without the most common markdown symbols, for table cells. */
export function plainPreview(text: string, max = 120): string {
  const line = text.replace(/```[\s\S]*?```/g, '[code]').replace(/[*_`#>]/g, '').trim().split('\n')[0] ?? ''
  return line.length > max ? `${line.slice(0, max)}…` : line
}
