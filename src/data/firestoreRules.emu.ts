// Firestore security rules tests. Needs the emulator (Java), so it is NOT part of `npm test`.
// Run with: npm run test:rules
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import rules from '../../firestore.rules?raw'
import { collection, deleteDoc, deleteField, doc, increment, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore'
import { Rating } from 'ts-fsrs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { buildAnswer } from '../domain/answer'
import { createScheduler, type Scheduler } from '../domain/scheduler'
import { at } from '../domain/testUtils'
import type { Card } from '../domain/types'
import { cardToDoc, deckToDoc, folderToDoc, fsrsCardToDoc, reviewLogToDoc } from './converters'

let env: RulesTestEnvironment
let scheduler: Scheduler
const now = at(2026, 12, 15, 9)

beforeAll(async () => {
  scheduler = await createScheduler()
  // Host/port come from FIRESTORE_EMULATOR_HOST, set by `firebase emulators:exec`
  env = await initializeTestEnvironment({
    projectId: 'demo-drip',
    firestore: { rules },
  })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

// The test SDK returns a compat instance; it works with the modular functions at runtime
const dbAs = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore

const deck = { name: 'Tiếng Nhật', color: 3, newPerDay: 20, createdAt: now }
const makeCard = (id: string, deckId = 'd1'): Card => ({
  id,
  deckId,
  front: 'front',
  back: 'back',
  tags: [],
  createdAt: now,
  updatedAt: now,
  fsrs: scheduler.newCard(id, now),
})

async function seedDeck() {
  await assertSucceeds(setDoc(doc(dbAs('alice'), 'users/alice/decks/d1'), deckToDoc(deck)))
}

/** Same writes as data/study.ts answerCard(), against the test instance. */
function answerBatch(db: Firestore, card: Card, when: Date, reviewId: string) {
  const answer = buildAnswer(scheduler, card, Rating.Good, when, 3000)
  const batch = writeBatch(db)
  batch.update(doc(db, 'users/alice/cards', card.id), { fsrs: fsrsCardToDoc(answer.card.fsrs) })
  batch.set(doc(collection(db, 'users/alice/reviews'), reviewId), reviewLogToDoc(answer.log))
  batch.set(
    doc(db, 'users/alice/daily', `${answer.dayKey}_${card.deckId}`),
    {
      day: answer.dayKey,
      deckId: card.deckId,
      newDone: increment(answer.counter === 'newDone' ? 1 : 0),
      reviewDone: increment(answer.counter === 'reviewDone' ? 1 : 0),
    },
    { merge: true },
  )
  return { commit: batch.commit(), card: answer.card }
}

describe('firestore.rules', () => {
  it('validates folders and the optional folderId on decks', async () => {
    const db = dbAs('alice')
    const folder = { name: 'Java OOP', createdAt: now }
    await assertSucceeds(setDoc(doc(db, 'users/alice/folders/f1'), folderToDoc(folder)))
    await assertFails(setDoc(doc(db, 'users/alice/folders/f2'), { ...folderToDoc(folder), name: '' }))
    await assertFails(setDoc(doc(db, 'users/alice/folders/f2'), { ...folderToDoc(folder), extra: 1 }))
    await assertFails(setDoc(doc(dbAs('bob'), 'users/alice/folders/f3'), folderToDoc(folder)))
    await assertSucceeds(updateDoc(doc(db, 'users/alice/folders/f1'), { name: 'Java' }))
    await assertFails(updateDoc(doc(db, 'users/alice/folders/f1'), { createdAt: new Date() }))
    await assertSucceeds(setDoc(doc(db, 'users/alice/decks/d1'), deckToDoc({ ...deck, folderId: 'f1' })))
    await assertFails(updateDoc(doc(db, 'users/alice/decks/d1'), { folderId: 5 }))
    await assertSucceeds(updateDoc(doc(db, 'users/alice/decks/d1'), { folderId: deleteField() }))
    await assertSucceeds(deleteDoc(doc(db, 'users/alice/folders/f1')))
  })

  it('validates decks and keeps other users out', async () => {
    await seedDeck()
    const db = dbAs('alice')
    await assertFails(setDoc(doc(db, 'users/alice/decks/d2'), { ...deckToDoc(deck), color: 9 }))
    await assertFails(setDoc(doc(db, 'users/alice/decks/d2'), { ...deckToDoc(deck), extra: 1 }))
    await assertFails(setDoc(doc(dbAs('bob'), 'users/alice/decks/d3'), deckToDoc(deck)))
    await assertSucceeds(updateDoc(doc(db, 'users/alice/decks/d1'), { name: 'Mới', newPerDay: 10 }))
    await assertFails(updateDoc(doc(db, 'users/alice/decks/d1'), { createdAt: new Date() }))
  })

  it('accepts a boolean archived flag on decks and nothing else', async () => {
    await seedDeck()
    const db = dbAs('alice')
    await assertSucceeds(updateDoc(doc(db, 'users/alice/decks/d1'), { archived: true }))
    await assertFails(updateDoc(doc(db, 'users/alice/decks/d1'), { archived: 'yes' }))
    await assertSucceeds(updateDoc(doc(db, 'users/alice/decks/d1'), { archived: deleteField() }))
  })

  it('requires an existing deck and a matching fsrs.cardId for cards', async () => {
    await seedDeck()
    const db = dbAs('alice')
    await assertSucceeds(setDoc(doc(db, 'users/alice/cards/c1'), cardToDoc(makeCard('c1'))))
    await assertFails(setDoc(doc(db, 'users/alice/cards/c2'), cardToDoc(makeCard('c2', 'missing-deck'))))
    await assertFails(setDoc(doc(db, 'users/alice/cards/c3'), cardToDoc(makeCard('another-id'))))
    const badDue = { ...cardToDoc(makeCard('c4')), fsrs: { ...fsrsCardToDoc(makeCard('c4').fsrs), dueAt: 'soon' } }
    await assertFails(setDoc(doc(db, 'users/alice/cards/c4'), badDue))
  })

  it('accepts the answer batch, lets counters drop by 1 only and keeps logs immutable', async () => {
    await seedDeck()
    const db = dbAs('alice')
    let card = makeCard('c1')
    await assertSucceeds(setDoc(doc(db, 'users/alice/cards/c1'), cardToDoc(card)))

    for (const minutes of [0, 10, 25]) {
      const result = answerBatch(db, card, new Date(now.getTime() + minutes * 60_000), `r${minutes}`)
      await assertSucceeds(result.commit)
      card = result.card
    }

    // Counters after 3 answers: newDone 1, reviewDone 2. Undo drops one by 1, anything bigger is refused
    await assertFails(updateDoc(doc(db, 'users/alice/daily/2026-12-15_d1'), { reviewDone: 0 }))
    await assertSucceeds(updateDoc(doc(db, 'users/alice/daily/2026-12-15_d1'), { reviewDone: 1 }))
    await assertFails(updateDoc(doc(db, 'users/alice/reviews/r0'), { durationMs: 1 }))
    await assertFails(
      setDoc(doc(db, 'users/alice/daily/2026-12-15_other'), { day: '2026-12-15', deckId: 'd1', newDone: 1, reviewDone: 0 }),
    )
    await assertSucceeds(deleteDoc(doc(db, 'users/alice/reviews/r0')))
  })

  it('accepts the undo batch: card restored, log deleted, counter down by 1', async () => {
    await seedDeck()
    const db = dbAs('alice')
    const before = makeCard('c1')
    await assertSucceeds(setDoc(doc(db, 'users/alice/cards/c1'), cardToDoc(before)))
    const answered = answerBatch(db, before, now, 'r1')
    await assertSucceeds(answered.commit)

    const batch = writeBatch(db)
    batch.update(doc(db, 'users/alice/cards/c1'), { fsrs: fsrsCardToDoc(before.fsrs) })
    batch.delete(doc(db, 'users/alice/reviews/r1'))
    batch.set(
      doc(db, 'users/alice/daily/2026-12-15_d1'),
      { day: '2026-12-15', deckId: 'd1', newDone: increment(-1), reviewDone: increment(0) },
      { merge: true },
    )
    await assertSucceeds(batch.commit())
  })

  it('accepts a full 500-write import batch, including the deck it creates', async () => {
    const db = dbAs('alice')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users/alice/decks/d9'), deckToDoc(deck))
    for (let i = 0; i < 499; i++) batch.set(doc(db, `users/alice/cards/i${i}`), cardToDoc(makeCard(`i${i}`, 'd9')))
    await assertSucceeds(batch.commit())

    const second = writeBatch(db)
    for (let i = 0; i < 500; i++) second.set(doc(db, `users/alice/cards/j${i}`), cardToDoc(makeCard(`j${i}`, 'd9')))
    await assertSucceeds(second.commit())
  }, 60_000) // the emulator evaluates 1000 rule runs slowly

  it('rejects cards whose deck is deleted in the same batch', async () => {
    await seedDeck()
    const db = dbAs('alice')
    const batch = writeBatch(db)
    batch.delete(doc(db, 'users/alice/decks/d1'))
    batch.set(doc(db, 'users/alice/cards/c1'), cardToDoc(makeCard('c1')))
    await assertFails(batch.commit())
  })

  it('validates reminder settings and devices, and keeps meta/notify server-only', async () => {
    const db = dbAs('alice')
    const settings = doc(db, 'users/alice/meta/settings')
    await assertSucceeds(setDoc(settings, { reminderEnabled: true, reminderTimes: ['08:00', '20:30'] }))
    await assertFails(setDoc(settings, { reminderEnabled: true, reminderTimes: ['25:00'] }))
    await assertFails(setDoc(settings, { reminderEnabled: true, reminderTimes: ['08:00', '09:00', '10:00'] }))
    await assertFails(setDoc(settings, { reminderEnabled: 'yes', reminderTimes: ['08:00'] }))
    await assertFails(setDoc(settings, { reminderEnabled: true, reminderTimes: ['08:00'], extra: 1 }))
    await assertFails(setDoc(doc(dbAs('bob'), 'users/alice/meta/settings'), { reminderEnabled: true, reminderTimes: ['08:00'] }))

    const device = doc(db, 'users/alice/devices/token-123')
    await assertSucceeds(setDoc(device, { platform: 'android', updatedAt: now }))
    await assertFails(setDoc(doc(db, 'users/alice/devices/t2'), { platform: 'ios', updatedAt: now }))
    await assertSucceeds(deleteDoc(device))

    await assertFails(setDoc(doc(db, 'users/alice/meta/notify'), { lastSent: 'x' }))
  })

  it('closes unknown collections', async () => {
    await assertFails(setDoc(doc(dbAs('alice'), 'users/alice/junk/x'), { a: 1 }))
  })
})
