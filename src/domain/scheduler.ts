import { DefaultScheduler, Rating, State } from 'ts-fsrs'
import type { FsrsCard, FsrsRevlog, Grade } from './types'

/** Answer buttons in display order. */
export const GRADES = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as const satisfies readonly Grade[]

export const DEFAULT_SCHEDULER_OPTIONS = {
  version: 'FSRS-7',
  desiredRetention: 0.9,
  learningSteps: ['1m', '10m'],
  relearningSteps: ['10m'],
  // Keep explicit learning steps (Anki-like). With true, FSRS-7 may jump a brand new card straight to days.
  allowModelOverride: false,
  enableFuzz: true, // fuzz is seeded by cardId + reps, so it is deterministic per card
  maximumInterval: 36_500,
} as const

/** Per-user overrides (later from meta/settings). */
export interface SchedulerOptions {
  desiredRetention?: number
  enableFuzz?: boolean
  maximumInterval?: number
}

type FsrsScheduler = Awaited<ReturnType<typeof DefaultScheduler<'FSRS-7'>>>

export interface ReviewResult {
  card: FsrsCard
  revlog: FsrsRevlog
}

export interface Scheduler {
  /** Fresh scheduling state for a new card. Pass the Firestore doc id so fuzz is stable per card. */
  newCard(cardId: string, now: Date): FsrsCard
  /** Apply an answer. Pure: returns new objects, never mutates `card`. */
  review(card: FsrsCard, grade: Grade, now: Date): ReviewResult
  /** Next due date for each button, used to label the 4 answer buttons. */
  previewDue(card: FsrsCard, now: Date): Record<Grade, Date>
}

/** ts-fsrs v6 builds its scheduler asynchronously: create one at startup and reuse it. */
export async function createScheduler(options: SchedulerOptions = {}): Promise<Scheduler> {
  const fsrs: FsrsScheduler = await DefaultScheduler({ ...DEFAULT_SCHEDULER_OPTIONS, ...options })

  return {
    newCard: (cardId, now) => fsrs.newCard({ now, cardId }),
    review: (card, grade, now) => fsrs.review({ card, grade, now }),
    previewDue(card, now) {
      const due = {} as Record<Grade, Date>
      for (const item of fsrs.preview({ card, now })) due[item.grade] = item.card.dueAt
      return due
    },
  }
}

export function isLearning(card: FsrsCard): boolean {
  return card.state === State.Learning || card.state === State.Relearning
}
