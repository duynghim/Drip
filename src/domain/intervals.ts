const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** One decimal, Vietnamese decimal comma, no trailing ",0" (1.5 -> "1,5", 2.0 -> "2"). */
function decimal(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return String(rounded).replace('.', ',')
}

/**
 * Short label for the time until a card is due again, shown under the answer buttons.
 * Months are 30 days and years 365, like Anki: precise enough for a hint.
 */
export function formatInterval(ms: number): string {
  if (ms < MINUTE) return '<1 phút'
  if (ms < HOUR) return `${Math.round(ms / MINUTE)} phút`
  if (ms < DAY) return `${Math.round(ms / HOUR)} giờ`
  const days = ms / DAY
  if (days < 30) return `${Math.round(days)} ngày`
  if (days < 365) return `${decimal(days / 30)} tháng`
  return `${decimal(days / 365)} năm`
}

/** "3 phút", "1 giờ 5 phút": total time spent in a session. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.round(ms / MINUTE)
  if (totalMinutes < 1) return `${Math.max(1, Math.round(ms / 1000))} giây`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes} phút`
  return minutes === 0 ? `${hours} giờ` : `${hours} giờ ${minutes} phút`
}
