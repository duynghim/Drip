// Integration test of the Admin SDK queries against the Firestore emulator (npm run test:rules runs it).
// FCM itself cannot be emulated: sending is replaced by a fake, only the data side is real.
import { initializeApp, deleteApp, type App } from 'firebase-admin/app'
import { getFirestore, Timestamp, type Firestore } from 'firebase-admin/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { at } from '../src/domain/testUtils'
import { runReminder, type ReminderDeps } from './core'
import { createFirestoreDeps } from './firestoreDeps'

const UID = 'alice'
let app: App
let db: Firestore

beforeAll(() => {
  process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
  app = initializeApp({ projectId: 'demo-drip' }, 'reminder-test')
  db = getFirestore(app)
})
afterAll(() => deleteApp(app))

const now = at(2026, 12, 15, 20, 5)
const user = () => db.collection('users').doc(UID)

async function clear() {
  await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-drip/databases/(default)/documents`, { method: 'DELETE' })
}

function card(deckId: string, state: number, dueAt: Date) {
  return { deckId, front: 'f', back: 'b', tags: [], fsrs: { state, dueAt: Timestamp.fromDate(dueAt) } }
}

async function seed() {
  await user().collection('meta').doc('settings').set({ reminderEnabled: true, reminderTimes: ['20:00'] })
  await user().collection('decks').doc('d1').set({ name: 'A', color: 1, newPerDay: 3 })
  await user().collection('decks').doc('d2').set({ name: 'B', color: 2, newPerDay: 10 })
  await user().collection('daily').doc('2026-12-15_d1').set({ day: '2026-12-15', deckId: 'd1', newDone: 1, reviewDone: 4 })
  const cards = user().collection('cards')
  await cards.doc('due1').set(card('d1', 2, at(2026, 12, 15, 9))) // due today
  await cards.doc('due2').set(card('d2', 1, at(2026, 12, 15, 20, 30))) // learning, later today
  await cards.doc('late').set(card('d1', 2, at(2026, 12, 16, 3))) // before the 04:00 rollover: still today
  await cards.doc('tomorrow').set(card('d1', 2, at(2026, 12, 16, 5))) // next study day
  for (let i = 0; i < 5; i++) await cards.doc(`new1-${i}`).set(card('d1', 0, at(2026, 12, 1))) // d1: 5 new, quota 3-1=2
  await cards.doc('new2-0').set(card('d2', 0, at(2026, 12, 1))) // d2: 1 new
  await user().collection('devices').doc('tokenA').set({ platform: 'android' })
  await user().collection('devices').doc('tokenB').set({ platform: 'android' })
}

describe('reminder against the Firestore emulator', () => {
  beforeEach(async () => {
    await clear()
    await seed()
  })

  it('counts due cards (study-day aware) and new cards within each deck quota', async () => {
    const deps = createFirestoreDeps(db, {} as never, UID)
    expect(await deps.countDue(new Date(at(2026, 12, 16, 4).getTime()))).toBe(3)
    expect(await deps.countNewAvailable('2026-12-15')).toBe(2 + 1)
  })

  it('sends once through a full run, then is idempotent', async () => {
    const real = createFirestoreDeps(db, {} as never, UID)
    const send = vi.fn(async (tokens: string[]) => ({ successCount: tokens.length, invalidTokens: ['tokenB'] }))
    const deps: ReminderDeps = { ...real, send }

    expect(await runReminder(deps, now)).toEqual({ status: 'sent', due: 3, fresh: 3, devices: 2, delivered: 2 })
    expect(send.mock.calls[0][0].sort()).toEqual(['tokenA', 'tokenB'])
    expect((await user().collection('devices').get()).docs.map((d) => d.id)).toEqual(['tokenA']) // dead token removed
    expect((await user().collection('meta').doc('notify').get()).get('lastSent')).toBe('2026-12-15#0')

    expect(await runReminder(deps, at(2026, 12, 15, 20, 20))).toEqual({ status: 'already-sent' })
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('gives the slot back when no device is registered', async () => {
    await user().collection('devices').doc('tokenA').delete()
    await user().collection('devices').doc('tokenB').delete()
    const deps = createFirestoreDeps(db, {} as never, UID)
    expect((await runReminder(deps, now)).status).toBe('no-devices')
    expect((await user().collection('meta').doc('notify').get()).get('lastSent')).toBeUndefined()
  })
})
