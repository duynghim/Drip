import { Rating } from 'ts-fsrs'
import { beforeAll, describe, expect, it } from 'vitest'
import { filterCards, isLeech, LEECH_THRESHOLD, searchKey } from './cardFilter'
import { createScheduler, type Scheduler } from './scheduler'
import { at, makeCard } from './testUtils'
import type { Card } from './types'

let scheduler: Scheduler
let cards: Card[]
const now = at(2026, 12, 15, 9)
const dayEnd = at(2026, 12, 16, 4)

beforeAll(async () => {
  scheduler = await createScheduler()
  const fresh = { ...makeCard('n', scheduler.newCard('n', now)), front: 'Đường đi của request', tags: ['spring'] }
  const learning = makeCard('l', scheduler.review(scheduler.newCard('l', now), Rating.Good, now).card)
  const graduated = scheduler.review(scheduler.newCard('r', now), Rating.Easy, now).card
  const dueReview = makeCard('r', { ...graduated, dueAt: at(2026, 12, 15, 23) })
  const laterReview = makeCard('r2', { ...graduated, dueAt: at(2026, 12, 20) })
  cards = [fresh, learning, dueReview, laterReview]
})

const ids = (list: Card[]) => list.map((c) => c.id)

describe('leeches', () => {
  it('flags cards at the lapse threshold and filters them', () => {
    const base = cards[2]!
    const leech = { ...base, id: 'x', fsrs: { ...base.fsrs, lapses: LEECH_THRESHOLD } }
    const almost = { ...base, id: 'y', fsrs: { ...base.fsrs, lapses: LEECH_THRESHOLD - 1 } }
    expect(isLeech(leech)).toBe(true)
    expect(isLeech(almost)).toBe(false)
    expect(ids(filterCards([leech, almost, ...cards], { text: '', status: 'leech', dayEnd }))).toEqual(['x'])
  })
})

describe('filterCards', () => {
  it('filters by status', () => {
    expect(ids(filterCards(cards, { text: '', status: 'new', dayEnd }))).toEqual(['n'])
    expect(ids(filterCards(cards, { text: '', status: 'learning', dayEnd }))).toEqual(['l'])
    expect(ids(filterCards(cards, { text: '', status: 'review', dayEnd }))).toEqual(['r', 'r2'])
  })

  it('"due" means started cards due before the end of the study day', () => {
    expect(ids(filterCards(cards, { text: '', status: 'due', dayEnd }))).toEqual(['l', 'r'])
  })

  it('searches front, back and tags without diacritics, all words must match', () => {
    expect(ids(filterCards(cards, { text: 'duong REQUEST', status: 'all', dayEnd }))).toEqual(['n'])
    expect(ids(filterCards(cards, { text: 'spring', status: 'all', dayEnd }))).toEqual(['n'])
    expect(ids(filterCards(cards, { text: 'duong missing', status: 'all', dayEnd }))).toEqual([])
  })

  it('strips Vietnamese marks', () => {
    expect(searchKey('Tiếng Việt Đẹp')).toBe('tieng viet dep')
  })
})
