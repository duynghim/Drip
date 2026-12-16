const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** One decimal, no trailing ".0" (1.5 -> "1.5", 2.0 -> "2"). */
function decimal(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return String(rounded)
}

/**
 * Short label for the time until a card is due again, shown under the answer buttons.
 * Months are 30 days and years 365, like Anki: precise enough for a hint.
 */
export function formatInterval(ms: number): string {
  if (ms < MINUTE) return '<1m'
  if (ms < HOUR) return `${Math.round(ms / MINUTE)}m`
  if (ms < DAY) return `${Math.round(ms / HOUR)}h`
  const days = ms / DAY
  if (days < 30) return `${Math.round(days)}d`
  if (days < 365) return `${decimal(days / 30)}mo`
  return `${decimal(days / 365)}y`
}

/** "3 min", "1 h 5 min": total time spent in a session. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.round(ms / MINUTE)
  if (totalMinutes < 1) return `${Math.max(1, Math.round(ms / 1000))} sec`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes} min`
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
}
