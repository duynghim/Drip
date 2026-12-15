import type { CardStatus, StatusFilter } from '../../domain/cardFilter'
import type { Card } from '../../domain/types'

export const STATUS_LABEL: Record<CardStatus, string> = {
  new: 'Mới',
  learning: 'Đang học',
  review: 'Ôn tập',
  relearning: 'Học lại',
}

export const STATUS_BADGE: Record<CardStatus, string> = {
  new: 'bg-brand-50 text-link',
  learning: 'bg-hard/12 text-hard-ink',
  review: 'bg-good/12 text-good-ink',
  relearning: 'bg-again/10 text-again-ink',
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

export interface DueLabel {
  text: string
  /** Due now: shown as a highlighted chip instead of quiet grey text */
  now: boolean
}

/** "Đến hạn", "Còn 5 phút", "Còn 3 ngày", or a date when far away. New cards have no due date (null). */
export function formatDue(card: Card, now: Date): DueLabel | null {
  if (card.fsrs.state === 0) return null
  const diff = card.fsrs.dueAt.getTime() - now.getTime()
  if (diff <= 0) return { text: 'Đến hạn', now: true }
  if (diff < HOUR) return { text: `Còn ${Math.max(1, Math.round(diff / MINUTE))} phút`, now: false }
  if (diff < DAY) return { text: `Còn ${Math.round(diff / HOUR)} giờ`, now: false }
  if (diff < 60 * DAY) return { text: `Còn ${Math.round(diff / DAY)} ngày`, now: false }
  return { text: `Hạn ${card.fsrs.dueAt.toLocaleDateString('vi-VN')}`, now: false }
}

/** First line of the text, without the most common markdown symbols, for list rows. */
export function plainPreview(text: string, max = 120): string {
  const line = text.replace(/```[\s\S]*?```/g, '[code]').replace(/[*_`#>]/g, '').trim().split('\n')[0] ?? ''
  return line.length > max ? `${line.slice(0, max)}…` : line
}
