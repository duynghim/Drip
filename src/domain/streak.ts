import { shiftDayKey } from './dates'

export interface DailyEntry {
  day: string // study day key 'YYYY-MM-DD'
  deckId: string
  newDone: number
  reviewDone: number
}

/** Total answers per study day, summed over decks. Days with zero answers (e.g. fully undone) are dropped. */
export function answersByDay(entries: readonly DailyEntry[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const e of entries) totals.set(e.day, (totals.get(e.day) ?? 0) + e.newDone + e.reviewDone)
  for (const [day, total] of totals) if (total <= 0) totals.delete(day)
  return totals
}

/**
 * Consecutive study days with at least one answer, ending today. If today has nothing yet the
 * streak is still alive (ends yesterday), so opening the app in the morning does not show 0.
 */
export function computeStreak(activeDays: ReadonlySet<string> | ReadonlyMap<string, unknown>, todayKey: string): number {
  let day = activeDays.has(todayKey) ? todayKey : shiftDayKey(todayKey, 1)
  let streak = 0
  while (activeDays.has(day)) {
    streak++
    day = shiftDayKey(day, 1)
  }
  return streak
}

/** Longest run of consecutive active study days ever. */
export function longestStreak(activeDays: ReadonlySet<string> | ReadonlyMap<string, unknown>): number {
  let best = 0
  for (const day of activeDays.keys()) {
    if (activeDays.has(shiftDayKey(day, 1))) continue // not the first day of a run
    let length = 1
    let next = shiftDayKey(day, -1)
    while (activeDays.has(next)) {
      length++
      next = shiftDayKey(next, -1)
    }
    best = Math.max(best, length)
  }
  return best
}
