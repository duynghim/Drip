import { Rating, State } from 'ts-fsrs'
import { beforeAll, describe, expect, it } from 'vitest'
import { createScheduler, GRADES, type Scheduler } from './scheduler'
import { at } from './testUtils'
import type { FsrsCard } from './types'

const MINUTE = 60_000
let scheduler: Scheduler

beforeAll(async () => {
  scheduler = await createScheduler()
})

/** Answer Good at each due time until the card reaches Review. */
function graduate(card: FsrsCard): FsrsCard {
  let current = card
  for (let i = 0; i < 10 && current.state !== State.Review; i++) {
    current = scheduler.review(current, Rating.Good, current.dueAt).card
  }
  expect(current.state).toBe(State.Review)
  return current
}

describe('scheduler', () => {
  const now = at(2026, 12, 15, 9)

  it('creates a new card due now', () => {
    const card = scheduler.newCard('c1', now)
    expect(card.state).toBe(State.New)
    expect(card.cardId).toBe('c1')
    expect(card.dueAt).toEqual(now)
  })

  it('follows the learning steps on a new card (Again 1m, Good 10m)', () => {
    const card = scheduler.newCard('c1', now)
    const again = scheduler.review(card, Rating.Again, now).card
    const good = scheduler.review(card, Rating.Good, now).card
    expect(again.state).toBe(State.Learning)
    expect(again.dueAt.getTime() - now.getTime()).toBe(1 * MINUTE)
    expect(good.state).toBe(State.Learning)
    expect(good.dueAt.getTime() - now.getTime()).toBe(10 * MINUTE)
  })

  it('does not mutate the input card', () => {
    const card = scheduler.newCard('c1', now)
    const snapshot = structuredClone(card)
    scheduler.review(card, Rating.Easy, now)
    expect(card).toEqual(snapshot)
  })

  it('moves a Review card to Relearning on Again and counts a lapse', () => {
    const review = graduate(scheduler.newCard('c2', now))
    const { card, revlog } = scheduler.review(review, Rating.Again, review.dueAt)
    expect(card.state).toBe(State.Relearning)
    expect(card.lapses).toBe(review.lapses + 1)
    expect(card.dueAt.getTime() - review.dueAt.getTime()).toBe(10 * MINUTE)
    expect(revlog.rating).toBe(Rating.Again)
    expect(revlog.state).toBe(State.Review) // revlog keeps the state before the answer
  })

  it('previews a due date for every button, Again earliest and Easy latest', () => {
    const review = graduate(scheduler.newCard('c3', now))
    const due = scheduler.previewDue(review, review.dueAt)
    const times = GRADES.map((grade) => due[grade].getTime())
    expect(times).toHaveLength(4)
    expect([...times].sort((a, b) => a - b)).toEqual(times)
  })
})
