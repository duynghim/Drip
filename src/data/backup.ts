import { doc, getDoc, getDocs, limit, query, setDoc, writeBatch } from 'firebase/firestore'
import type { BackupData } from '../domain/backup'
import { normalizeReminder } from '../domain/reminder'
import type { DailyEntry } from '../domain/streak'
import { db } from './firebase'
import { cardsCol, dailyCol, dailyDoc, decksCol, reviewsCol, settingsDoc } from './refs'

/** Reads everything the user owns. Can be thousands of docs (review logs): meant for an explicit "export" tap. */
export async function readAllData(uid: string): Promise<BackupData> {
  const [decks, cards, reviews, daily, settings] = await Promise.all([
    getDocs(decksCol(uid)),
    getDocs(cardsCol(uid)),
    getDocs(reviewsCol(uid)),
    getDocs(dailyCol(uid)),
    getDoc(settingsDoc(uid)),
  ])
  return {
    decks: decks.docs.map((d) => d.data()),
    cards: cards.docs.map((d) => d.data()),
    reviews: reviews.docs.map((d) => d.data()),
    daily: daily.docs.map((d): DailyEntry => {
      const v = d.data()
      return { day: v.day, deckId: v.deckId, newDone: v.newDone ?? 0, reviewDone: v.reviewDone ?? 0 }
    }),
    reminder: settings.exists() ? normalizeReminder(settings.data()) : null,
  }
}

/** Restore is only allowed into an account with no decks, cards or review logs, so it can never overwrite anything. */
export async function isAccountEmpty(uid: string): Promise<boolean> {
  const [decks, cards, reviews] = await Promise.all([
    getDocs(query(decksCol(uid), limit(1))),
    getDocs(query(cardsCol(uid), limit(1))),
    getDocs(query(reviewsCol(uid), limit(1))),
  ])
  return decks.empty && cards.empty && reviews.empty
}

const CHUNK = 450 // under Firestore's 500-write batch limit, with headroom

export interface RestoreProgress {
  done: number
  total: number
}

/**
 * Writes a parsed backup. Decks go first and are committed before the cards (the rules check that a card's deck exists).
 * Not atomic: a failure midway leaves a partial restore, but the account was empty so nothing is lost; wipe and retry.
 * Awaits every commit, so it needs a connection (offline writes would never resolve).
 */
export async function restoreData(uid: string, data: BackupData, onProgress: (p: RestoreProgress) => void): Promise<void> {
  const total = data.decks.length + data.cards.length + data.reviews.length + data.daily.length
  let done = 0

  async function writeChunks<T>(items: readonly T[], add: (batch: ReturnType<typeof writeBatch>, item: T) => void) {
    for (let i = 0; i < items.length; i += CHUNK) {
      const slice = items.slice(i, i + CHUNK)
      const batch = writeBatch(db)
      for (const item of slice) add(batch, item)
      await batch.commit()
      done += slice.length
      onProgress({ done, total })
    }
  }

  await writeChunks(data.decks, (b, deck) => b.set(doc(decksCol(uid), deck.id), deck))
  await writeChunks(data.cards, (b, card) => b.set(doc(cardsCol(uid), card.id), card))
  await writeChunks(data.reviews, (b, log) => b.set(doc(reviewsCol(uid), log.id), log))
  await writeChunks(data.daily, (b, e) =>
    b.set(dailyDoc(uid, e.day, e.deckId), { day: e.day, deckId: e.deckId, newDone: e.newDone, reviewDone: e.reviewDone }),
  )
  if (data.reminder) {
    await setDoc(settingsDoc(uid), { reminderEnabled: data.reminder.enabled, reminderTimes: data.reminder.times })
  }
}
