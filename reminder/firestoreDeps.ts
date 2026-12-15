import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore'
import type { Messaging } from 'firebase-admin/messaging'
import { normalizeReminder } from '../src/domain/reminder'
import type { ReminderDeps, ReminderMessage } from './core'

// Card.fsrs.state values from ts-fsrs (0 New, 1 Learning, 2 Review, 3 Relearning). Duplicated on purpose:
// this script must not depend on the app's runtime code, only on its data shape.
const STARTED_STATES = [1, 2, 3]
const NEW_STATE = 0

const INVALID_TOKEN_CODES = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'])

/**
 * Admin SDK implementation of ReminderDeps for one user. The Admin SDK bypasses security rules, which is why
 * it can write users/{uid}/meta/notify (closed to the client) and why this must only ever run on a trusted machine.
 */
export function createFirestoreDeps(db: Firestore, messaging: Messaging, uid: string): ReminderDeps {
  const user = db.collection('users').doc(uid)
  const notifyRef = user.collection('meta').doc('notify')

  return {
    async getSettings() {
      return normalizeReminder((await user.collection('meta').doc('settings').get()).data())
    },

    claimSlot: (key) =>
      db.runTransaction(async (tx) => {
        const snap = await tx.get(notifyRef)
        if (snap.get('lastSent') === key) return false
        tx.set(notifyRef, { lastSent: key, claimedAt: Timestamp.now() }, { merge: true })
        return true
      }),

    async releaseSlot(key) {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(notifyRef)
        if (snap.get('lastSent') === key) tx.update(notifyRef, { lastSent: FieldValue.delete() })
      })
    },

    async countDue(dayEnd) {
      const snap = await user
        .collection('cards')
        .where('fsrs.state', 'in', STARTED_STATES)
        .where('fsrs.dueAt', '<', Timestamp.fromDate(dayEnd))
        .count()
        .get()
      return snap.data().count
    },

    async countNewAvailable(dayKey) {
      const decks = await user.collection('decks').get()
      const perDeck = await Promise.all(
        decks.docs.map(async (deck) => {
          const [fresh, daily] = await Promise.all([
            user.collection('cards').where('deckId', '==', deck.id).where('fsrs.state', '==', NEW_STATE).count().get(),
            user.collection('daily').doc(`${dayKey}_${deck.id}`).get(),
          ])
          const allowed = Math.max(0, (deck.get('newPerDay') as number) - ((daily.get('newDone') as number | undefined) ?? 0))
          return Math.min(fresh.data().count, allowed)
        }),
      )
      return perDeck.reduce((sum, n) => sum + n, 0)
    },

    async getTokens() {
      return (await user.collection('devices').get()).docs.map((d) => d.id)
    },

    async send(tokens: string[], message: ReminderMessage) {
      const res = await messaging.sendEachForMulticast({
        tokens,
        notification: { title: message.title, body: message.body },
        data: { route: message.route },
        android: {
          priority: 'high',
          // Same tag: the second reminder of a day replaces the first instead of stacking
          notification: { channelId: 'review', tag: 'daily-review' },
        },
      })
      const invalidTokens = res.responses.flatMap((r, i) =>
        r.error && INVALID_TOKEN_CODES.has(r.error.code) ? [tokens[i]] : [],
      )
      return { successCount: res.successCount, invalidTokens }
    },

    async deleteTokens(tokens) {
      const batch = db.batch()
      for (const token of tokens) batch.delete(user.collection('devices').doc(token))
      await batch.commit()
    },
  }
}
