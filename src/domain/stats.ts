import { Rating, State } from 'ts-fsrs'
import { shiftDayKey } from './dates'

export interface HeatCell {
  day: string // study day key
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

/**
 * Calendar grid for the review heatmap: `weeks` columns of 7 days (Monday first), ending with the week of `todayKey`.
 * Days after today are returned with count 0 and `future: true` so the grid stays rectangular.
 * Levels are relative to the busiest day in range (quartiles of the max), so a light user still sees contrast.
 */
export function buildHeatmap(
  counts: ReadonlyMap<string, number>,
  todayKey: string,
  weeks: number,
): { cells: (HeatCell & { future: boolean })[][]; max: number } {
  const [y, m, d] = todayKey.split('-').map(Number)
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7 // Monday = 0
  const firstDay = shiftDayKey(todayKey, weekday + (weeks - 1) * 7)

  let max = 0
  const columns: (HeatCell & { future: boolean })[][] = []
  for (let w = 0; w < weeks; w++) {
    const column: (HeatCell & { future: boolean })[] = []
    for (let dow = 0; dow < 7; dow++) {
      const day = shiftDayKey(firstDay, -(w * 7 + dow))
      const future = day > todayKey // 'YYYY-MM-DD' keys sort chronologically as strings
      const count = future ? 0 : (counts.get(day) ?? 0)
      max = Math.max(max, count)
      column.push({ day, count, level: 0, future })
    }
    columns.push(column)
  }

  for (const column of columns) {
    for (const cell of column) cell.level = levelOf(cell.count, max)
  }
  return { cells: columns, max }
}

function levelOf(count: number, max: number): HeatCell['level'] {
  if (count <= 0 || max <= 0) return 0
  const ratio = count / max
  if (ratio > 0.75) return 4
  if (ratio > 0.5) return 3
  if (ratio > 0.25) return 2
  return 1
}

export interface RatedLog {
  rating: number
  state: number // card state BEFORE the answer (ts-fsrs revlog.state)
}

export interface Retention {
  /** Share of answers on mature (Review state) cards that were not "Again". null when there is no data. */
  trueRetention: number | null
  reviewAnswers: number
  totalAnswers: number
}

/**
 * "True retention": of the cards you saw again after a gap (state Review), how many did you remember.
 * Learning-step answers are excluded because failing a 1 minute step is normal, not forgetting.
 */
export function computeRetention(logs: readonly RatedLog[]): Retention {
  let reviewAnswers = 0
  let remembered = 0
  for (const log of logs) {
    if (log.state !== State.Review) continue
    reviewAnswers++
    if (log.rating !== Rating.Again) remembered++
  }
  return {
    trueRetention: reviewAnswers === 0 ? null : remembered / reviewAnswers,
    reviewAnswers,
    totalAnswers: logs.length,
  }
}
