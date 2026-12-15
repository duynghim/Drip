import { State } from 'ts-fsrs'
import { endOfStudyDay } from './dates'
import { isLearning } from './scheduler'
import type { Card } from './types'

export interface QueueInput {
  cards: Card[] // all cards of the deck (or several decks)
  newPerDay: number
  newDoneToday: number
  now: Date
}

export interface StudyQueue {
  cards: Card[]
  /** Earliest learning card that is not due yet but still due today; lets the UI say "come back in 3 minutes". */
  nextLearningAt: Date | null
}

const byDue = (a: Card, b: Card) => a.fsrs.dueAt.getTime() - b.fsrs.dueAt.getTime()
const byCreated = (a: Card, b: Card) => a.createdAt.getTime() - b.createdAt.getTime()

/**
 * Order: (re)learning cards due now, then review cards due today, then new cards up to the daily limit.
 * Learning cards come first because their steps are minutes long and they are the most fragile.
 */
export function buildQueue({ cards, newPerDay, newDoneToday, now }: QueueInput): StudyQueue {
  const nowMs = now.getTime()
  const dayEndMs = endOfStudyDay(now).getTime()

  const learningDue: Card[] = []
  const learningLater: Card[] = []
  const reviewDue: Card[] = []
  const fresh: Card[] = []

  for (const card of cards) {
    const due = card.fsrs.dueAt.getTime()
    if (card.fsrs.state === State.New) fresh.push(card)
    else if (isLearning(card.fsrs)) {
      if (due <= nowMs) learningDue.push(card)
      else if (due < dayEndMs) learningLater.push(card)
    } else if (due < dayEndMs) reviewDue.push(card)
  }

  const newLimit = Math.max(0, newPerDay - newDoneToday)
  learningLater.sort(byDue)

  return {
    cards: [...learningDue.sort(byDue), ...reviewDue.sort(byDue), ...fresh.sort(byCreated).slice(0, newLimit)],
    nextLearningAt: learningLater[0]?.fsrs.dueAt ?? null,
  }
}
