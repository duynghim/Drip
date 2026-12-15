import { Rating } from 'ts-fsrs'
import { beforeAll, describe, expect, it } from 'vitest'
import { forecast } from './forecast'
import { createScheduler, type Scheduler } from './scheduler'
import { at, makeCard } from './testUtils'
import type { Card } from './types'

let scheduler: Scheduler
beforeAll(async () => {
  scheduler = await createScheduler()
})

function dueAt(id: string, due: Date): Card {
  const base = scheduler.newCard(id, at(2026, 11, 1))
  const reviewed = scheduler.review(base, Rating.Easy, at(2026, 11, 1)).card
  return makeCard(id, { ...reviewed, dueAt: due })
}

describe('forecast', () => {
  const now = at(2026, 12, 15, 20)

  it('buckets due cards per study day, overdue counts as today, new cards ignored', () => {
    const cards = [
      dueAt('overdue', at(2026, 12, 10, 9)),
      dueAt('today', at(2026, 12, 15, 22)),
      dueAt('after-midnight', at(2026, 12, 16, 3)), // still today's study day
      dueAt('tomorrow', at(2026, 12, 16, 9)),
      dueAt('day-3', at(2026, 12, 18, 9)),
      dueAt('too-far', at(2027, 1, 30, 9)),
      makeCard('new', scheduler.newCard('new', now)),
    ]
    expect(forecast(cards, 4, now)).toEqual([3, 1, 0, 1])
  })

  it('returns an empty array for zero days', () => {
    expect(forecast([], 0, now)).toEqual([])
  })
})
