import { Rating, State } from 'ts-fsrs'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildAnswer, MAX_REVIEW_DURATION_MS } from './answer'
import { createScheduler, type Scheduler } from './scheduler'
import { at, makeCard } from './testUtils'

let scheduler: Scheduler
beforeAll(async () => {
  scheduler = await createScheduler()
})

describe('buildAnswer', () => {
  it('counts a new card toward newDone and does not mutate the input', () => {
    const now = at(2026, 12, 15, 9)
    const card = makeCard('c1', scheduler.newCard('c1', now))
    const answer = buildAnswer(scheduler, card, Rating.Good, now, 4200)

    expect(answer.counter).toBe('newDone')
    expect(answer.card.fsrs.state).toBe(State.Learning)
    expect(card.fsrs.state).toBe(State.New)
    expect(answer.log).toMatchObject({ cardId: 'c1', deckId: 'deck-1', reviewedAt: now, durationMs: 4200 })
    expect(answer.log.fsrs.rating).toBe(Rating.Good)
  })

  it('counts a learning card toward reviewDone', () => {
    const now = at(2026, 12, 15, 9)
    const first = buildAnswer(scheduler, makeCard('c1', scheduler.newCard('c1', now)), Rating.Good, now, 1000)
    const second = buildAnswer(scheduler, first.card, Rating.Good, at(2026, 12, 15, 9, 15), 1000)
    expect(second.counter).toBe('reviewDone')
  })

  it('uses the study day, not the calendar day, after midnight', () => {
    const now = at(2026, 12, 16, 1, 30) // 01:30 still belongs to Dec 15
    const answer = buildAnswer(scheduler, makeCard('c1', scheduler.newCard('c1', now)), Rating.Again, now, 0)
    expect(answer.dayKey).toBe('2026-12-15')
  })

  it('clamps duration to [0, MAX_REVIEW_DURATION_MS] as an integer', () => {
    const now = at(2026, 12, 15, 9)
    const card = makeCard('c1', scheduler.newCard('c1', now))
    expect(buildAnswer(scheduler, card, Rating.Good, now, -5).log.durationMs).toBe(0)
    expect(buildAnswer(scheduler, card, Rating.Good, now, 3_600_000).log.durationMs).toBe(MAX_REVIEW_DURATION_MS)
    expect(buildAnswer(scheduler, card, Rating.Good, now, 1234.6).log.durationMs).toBe(1235)
  })
})
