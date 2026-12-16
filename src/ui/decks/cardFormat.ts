import type { CardStatus, StatusFilter } from '../../domain/cardFilter'
import type { Card } from '../../domain/types'

export const STATUS_LABEL: Record<CardStatus, string> = {
  new: 'New',
  learning: 'Learning',
  review: 'Review',
  relearning: 'Relearning',
}

export const STATUS_BADGE: Record<CardStatus, string> = {
  new: 'bg-ink/5 text-ink-soft',
  learning: 'bg-brand-100 text-link',
  review: 'bg-good/12 text-good-ink',
  relearning: 'bg-again/10 text-again-ink',
}

export const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Due' },
  { value: 'leech', label: 'Leeches' },
  { value: 'new', label: 'New' },
  { value: 'learning', label: 'Learning' },
  { value: 'review', label: 'Review' },
  { value: 'relearning', label: 'Relearning' },
]

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export interface DueLabel {
  text: string
  /** Due now: shown as a highlighted chip instead of quiet grey text */
  now: boolean
}

/** "Due", "in 5m", "in 3d", or a date when far away. New cards have no due date (null). */
export function formatDue(card: Card, now: Date): DueLabel | null {
  if (card.fsrs.state === 0) return null
  const diff = card.fsrs.dueAt.getTime() - now.getTime()
  if (diff <= 0) return { text: 'Due', now: true }
  if (diff < HOUR) return { text: `in ${Math.max(1, Math.round(diff / MINUTE))}m`, now: false }
  if (diff < DAY) return { text: `in ${Math.round(diff / HOUR)}h`, now: false }
  if (diff < 60 * DAY) return { text: `in ${Math.round(diff / DAY)}d`, now: false }
  return { text: `Due ${card.fsrs.dueAt.toLocaleDateString('en-GB')}`, now: false }
}

/** First line of the text, without the most common markdown symbols, for list rows. */
export function plainPreview(text: string, max = 120): string {
  const line = text.replace(/```[\s\S]*?```/g, '[code]').replace(/[*_`#>]/g, '').trim().split('\n')[0] ?? ''
  return line.length > max ? `${line.slice(0, max)}…` : line
}
