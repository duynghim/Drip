import { State } from 'ts-fsrs'
import { startOfStudyDay, startOfStudyDayOffset } from './dates'
import type { Card } from './types'

/**
 * Number of non-new cards due on each of the next `days` study days.
 * Index 0 is today and also counts everything overdue. Used for the stats chart and push reminders.
 */
export function forecast(cards: Card[], days: number, now: Date): number[] {
  const counts = Array.from({ length: Math.max(0, days) }, () => 0)
  if (days <= 0) return counts

  // Precompute day boundaries once instead of per card
  const boundaries = Array.from({ length: days }, (_, i) => startOfStudyDayOffset(now, i + 1).getTime())
  const todayStart = startOfStudyDay(now).getTime()

  for (const card of cards) {
    if (card.fsrs.state === State.New) continue
    const due = card.fsrs.dueAt.getTime()
    if (due < todayStart) {
      counts[0]++
      continue
    }
    const day = boundaries.findIndex((end) => due < end)
    if (day !== -1) counts[day]++
  }
  return counts
}
