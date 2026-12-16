import { Rating } from 'ts-fsrs'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildQueue, mergeQueues } from './queue'
import { createScheduler, type Scheduler } from './scheduler'
import { at, makeCard } from './testUtils'
import type { Card } from './types'

let scheduler: Scheduler
beforeAll(async () => {
  scheduler = await createScheduler()
})

const now = at(2026, 12, 15, 20)

function newCards(count: number): Card[] {
  return Array.from({ length: count }, (_, i) => {
    const created = at(2026, 12, 1, 8, i) // created in order
    return makeCard(`new-${i}`, scheduler.newCard(`new-${i}`, created), created)
  })
}

function reviewCardDue(id: string, dueAt: Date): Card {
  const base = scheduler.newCard(id, at(2026, 11, 1))
  const graduated = scheduler.review(base, Rating.Easy, at(2026, 11, 1)).card
  return makeCard(id, { ...graduated, dueAt })
}

function learningCardDue(id: string, dueAt: Date): Card {
  const base = scheduler.newCard(id, at(2026, 12, 15, 19))
  const learning = scheduler.review(base, Rating.Again, at(2026, 12, 15, 19)).card
  return makeCard(id, { ...learning, dueAt })
}

describe('buildQueue', () => {
  it('limits new cards to what is left of the daily quota, oldest first', () => {
    const queue = buildQueue({ cards: newCards(30), newPerDay: 20, newDoneToday: 15, now })
    expect(queue.cards.map((c) => c.id)).toEqual(['new-0', 'new-1', 'new-2', 'new-3', 'new-4'])
  })

  it('never returns a negative number of new cards when the quota is exceeded', () => {
    const queue = buildQueue({ cards: newCards(5), newPerDay: 10, newDoneToday: 12, now })
    expect(queue.cards).toEqual([])
  })

  it('orders learning, then review, then new', () => {
    const cards = [
      ...newCards(1),
      reviewCardDue('rev', at(2026, 12, 14, 9)),
      learningCardDue('learn', at(2026, 12, 15, 19, 50)),
    ]
    const queue = buildQueue({ cards, newPerDay: 20, newDoneToday: 0, now })
    expect(queue.cards.map((c) => c.id)).toEqual(['learn', 'rev', 'new-0'])
  })

  it('includes reviews due later today (before 04:00) but not tomorrow', () => {
    const cards = [
      reviewCardDue('tonight', at(2026, 12, 16, 2)),
      reviewCardDue('tomorrow', at(2026, 12, 16, 9)),
    ]
    const queue = buildQueue({ cards, newPerDay: 0, newDoneToday: 0, now })
    expect(queue.cards.map((c) => c.id)).toEqual(['tonight'])
  })

  it('holds back learning cards that are not due yet and reports when the next one is', () => {
    const soon = at(2026, 12, 15, 20, 5)
    const queue = buildQueue({ cards: [learningCardDue('learn', soon)], newPerDay: 0, newDoneToday: 0, now })
    expect(queue.cards).toEqual([])
    expect(queue.nextLearningAt).toEqual(soon)
  })
})

describe('mergeQueues', () => {
  it('puts reviews before new cards across decks and keeps the earliest learning wait', () => {
    const a = buildQueue({ cards: [...newCards(1), reviewCardDue('a-rev', at(2026, 12, 15, 1))], newPerDay: 5, newDoneToday: 0, now })
    const b = buildQueue({ cards: [reviewCardDue('b-rev', at(2026, 12, 15, 2))], newPerDay: 5, newDoneToday: 0, now })
    const merged = mergeQueues([
      { ...a, nextLearningAt: at(2026, 12, 15, 22) },
      { ...b, nextLearningAt: at(2026, 12, 15, 21) },
    ])
    expect(merged.cards.map((c) => c.id)).toEqual(['a-rev', 'b-rev', 'new-0'])
    expect(merged.nextLearningAt).toEqual(at(2026, 12, 15, 21))
  })

  it('handles no decks', () => {
    expect(mergeQueues([])).toEqual({ cards: [], nextLearningAt: null })
  })
})
