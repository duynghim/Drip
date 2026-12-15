import { State } from 'ts-fsrs'
import { studyDayKey } from './dates'
import type { Scheduler } from './scheduler'
import type { Card, Grade, ReviewLog } from './types'

/** Longer than this is "walked away from the screen", not thinking time (Anki caps at 60s by default). */
export const MAX_REVIEW_DURATION_MS = 5 * 60 * 1000

export interface Answer {
  card: Card // card with the new scheduling state
  log: Omit<ReviewLog, 'id'>
  dayKey: string // study day the answer counts toward
  counter: 'newDone' | 'reviewDone'
}

/** Pure part of answering a card. The data layer persists the result in one batch. */
export function buildAnswer(scheduler: Scheduler, card: Card, grade: Grade, now: Date, durationMs: number): Answer {
  const { card: fsrs, revlog } = scheduler.review(card.fsrs, grade, now)
  const duration = Math.round(Math.min(Math.max(durationMs, 0), MAX_REVIEW_DURATION_MS))

  return {
    card: { ...card, fsrs },
    log: { cardId: card.id, deckId: card.deckId, reviewedAt: now, durationMs: duration, fsrs: revlog },
    dayKey: studyDayKey(now),
    // A new card counts toward the daily new limit; every later step (learning included) is a review
    counter: card.fsrs.state === State.New ? 'newDone' : 'reviewDone',
  }
}
