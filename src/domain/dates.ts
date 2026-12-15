// A study day starts at 04:00 local time (same idea as Anki), so reviewing at 00:30
// still counts toward the previous day and does not burn the next day's new cards.
export const DAY_ROLLOVER_HOUR = 4

const HOUR_MS = 60 * 60 * 1000

/** Local calendar date as 'YYYY-MM-DD'. Never use toISOString() for this: it is UTC. */
export function localDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Key of the study day that `now` belongs to. */
export function studyDayKey(now: Date): string {
  return localDateKey(new Date(now.getTime() - DAY_ROLLOVER_HOUR * HOUR_MS))
}

/** Start of the study day containing `now` (local DAY_ROLLOVER_HOUR:00). */
export function startOfStudyDay(now: Date): Date {
  const shifted = new Date(now.getTime() - DAY_ROLLOVER_HOUR * HOUR_MS)
  return new Date(shifted.getFullYear(), shifted.getMonth(), shifted.getDate(), DAY_ROLLOVER_HOUR)
}

/** Start of the study day `offset` days after the one containing `now`. Calendar-based, safe across DST. */
export function startOfStudyDayOffset(now: Date, offset: number): Date {
  const start = startOfStudyDay(now)
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset, DAY_ROLLOVER_HOUR)
}

/** Exclusive end of the study day containing `now`. */
export function endOfStudyDay(now: Date): Date {
  return startOfStudyDayOffset(now, 1)
}

/** Exclusive end of the study day with this key ('YYYY-MM-DD' from studyDayKey). Pure, unlike endOfStudyDay(new Date()). */
export function endOfStudyDayKey(dayKey: string): Date {
  const [y, m, d] = dayKey.split('-').map(Number)
  return new Date(y, m - 1, d + 1, DAY_ROLLOVER_HOUR)
}

/** Day key `days` calendar days before `dayKey` (negative = after). Calendar-based, safe across DST. */
export function shiftDayKey(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split('-').map(Number)
  return localDateKey(new Date(y, m - 1, d - days))
}
