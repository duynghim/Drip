import { Timestamp } from 'firebase/firestore'
import { beforeAll, describe, expect, it } from 'vitest'
import { Rating } from 'ts-fsrs'
import { buildAnswer } from '../domain/answer'
import { createScheduler, type Scheduler } from '../domain/scheduler'
import { at, makeCard } from '../domain/testUtils'
import { cardFromDoc, cardToDoc, deckFromDoc, deckToDoc, reviewLogFromDoc, reviewLogToDoc } from './converters'

let scheduler: Scheduler
beforeAll(async () => {
  scheduler = await createScheduler()
})

describe('converters', () => {
  it('round-trips a new card and stores every date as Timestamp', () => {
    const now = at(2026, 12, 15, 9)
    const card = makeCard('c1', scheduler.newCard('c1', now))
    const doc = cardToDoc(card)

    expect(doc).not.toHaveProperty('id')
    expect(doc.createdAt).toBeInstanceOf(Timestamp)
    expect(doc.fsrs.dueAt).toBeInstanceOf(Timestamp)
    expect(doc.fsrs.lastReviewAt).toBeNull()
    expect(cardFromDoc('c1', doc)).toEqual(card)
  })

  it('round-trips a reviewed card and its review log', () => {
    const now = at(2026, 12, 15, 9)
    const answer = buildAnswer(scheduler, makeCard('c1', scheduler.newCard('c1', now)), Rating.Good, now, 1500)

    const cardDoc = cardToDoc(answer.card)
    expect(cardDoc.fsrs.lastReviewAt).toBeInstanceOf(Timestamp)
    expect(cardFromDoc('c1', cardDoc)).toEqual(answer.card)

    const logDoc = reviewLogToDoc(answer.log)
    expect(logDoc.fsrs.reviewTime).toBeInstanceOf(Timestamp)
    expect(reviewLogFromDoc('r1', logDoc)).toEqual({ id: 'r1', ...answer.log })
  })

  it('round-trips a deck', () => {
    const deck = { id: 'd1', name: 'Tiếng Nhật', color: 3, newPerDay: 20, createdAt: at(2026, 12, 1) }
    expect(deckFromDoc('d1', deckToDoc(deck))).toEqual(deck)
  })

  it('stores archived only when true', () => {
    const deck = { id: 'd1', name: 'x', color: 1, newPerDay: 5, createdAt: at(2026, 12, 1) }
    expect(deckToDoc(deck)).not.toHaveProperty('archived')
    expect(deckToDoc({ ...deck, archived: true })).toHaveProperty('archived', true)
    expect(deckFromDoc('d1', deckToDoc({ ...deck, archived: true })).archived).toBe(true)
    expect(deckFromDoc('d1', deckToDoc(deck)).archived).toBeUndefined()
  })

  it('fails loudly on a malformed date', () => {
    expect(() => deckFromDoc('d1', { name: 'x', color: 1, newPerDay: 1, createdAt: 'yesterday' })).toThrow(/createdAt/)
  })
})
