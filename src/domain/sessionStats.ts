import { Rating } from 'ts-fsrs'
import type { Grade } from './types'

export interface SessionStats {
  answered: number
  totalMs: number
  byGrade: Record<Grade, number>
}

export const emptyStats = (): SessionStats => ({
  answered: 0,
  totalMs: 0,
  byGrade: { [Rating.Again]: 0, [Rating.Hard]: 0, [Rating.Good]: 0, [Rating.Easy]: 0 },
})

export function addAnswer(stats: SessionStats, grade: Grade, durationMs: number): SessionStats {
  return {
    answered: stats.answered + 1,
    totalMs: stats.totalMs + durationMs,
    byGrade: { ...stats.byGrade, [grade]: stats.byGrade[grade] + 1 },
  }
}

export function removeAnswer(stats: SessionStats, grade: Grade, durationMs: number): SessionStats {
  return {
    answered: Math.max(0, stats.answered - 1),
    totalMs: Math.max(0, stats.totalMs - durationMs),
    byGrade: { ...stats.byGrade, [grade]: Math.max(0, stats.byGrade[grade] - 1) },
  }
}

/** Share of answers that were not "Again" (0..1); 0 when nothing was answered. */
export function successRate(stats: SessionStats): number {
  return stats.answered === 0 ? 0 : 1 - stats.byGrade[Rating.Again] / stats.answered
}
