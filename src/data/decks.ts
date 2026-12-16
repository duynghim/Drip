import {
  deleteDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  doc,
  deleteField,
  type DocumentReference,
  type Unsubscribe,
} from 'firebase/firestore'
import type { Deck } from '../domain/types'
import { db } from './firebase'
import { cardsCol, dailyCol, deckDoc, decksCol, reviewsCol } from './refs'
import { track, type PendingWrite } from './writes'

export type DeckInput = Pick<Deck, 'name' | 'color' | 'newPerDay' | 'icon' | 'folderId' | 'archived'>

export function watchDecks(uid: string, onData: (decks: Deck[]) => void, onError: (e: Error) => void): Unsubscribe {
  const q = query(decksCol(uid), orderBy('createdAt'))
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => d.data())), onError)
}

/** Returns the new deck id right away; the deck shows up in watchDecks before the server confirms. */
export function createDeck(uid: string, input: DeckInput, now = new Date()): PendingWrite<string> {
  const ref = doc(decksCol(uid))
  const deck: Deck = { id: ref.id, ...input, createdAt: now }
  return track(ref.id, setDoc(ref, deck), 'createDeck')
}

/** `folderId: null` takes the deck out of its folder; `archived: false` removes the flag. */
export function updateDeck(
  uid: string,
  deckId: string,
  patch: Partial<Omit<DeckInput, 'folderId' | 'archived'>> & { folderId?: string | null; archived?: boolean },
): PendingWrite {
  const { folderId, archived, ...rest } = patch
  const data: Record<string, unknown> = { ...rest }
  if (folderId !== undefined) data.folderId = folderId === null ? deleteField() : folderId
  if (archived !== undefined) data.archived = archived ? true : deleteField()
  return track(undefined, updateDoc(deckDoc(uid, deckId), data), 'updateDeck')
}

// Firestore caps a batch at 500 writes
const BATCH_LIMIT = 500

/**
 * Deletes the deck and everything that references it (cards, review logs, daily counters).
 * NOT atomic: it runs several batches, and only sees documents in the local cache when offline.
 * The deck doc goes last so a half-finished delete can simply be retried.
 */
export async function deleteDeck(uid: string, deckId: string): Promise<void> {
  const [cards, reviews, daily] = await Promise.all([
    getDocs(query(cardsCol(uid), where('deckId', '==', deckId))),
    getDocs(query(reviewsCol(uid), where('deckId', '==', deckId))),
    getDocs(query(dailyCol(uid), where('deckId', '==', deckId))),
  ])
  const refs: DocumentReference[] = [...cards.docs, ...reviews.docs, ...daily.docs].map((d) => d.ref)

  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db)
    for (const ref of refs.slice(i, i + BATCH_LIMIT)) batch.delete(ref)
    await batch.commit()
  }
  await deleteDoc(deckDoc(uid, deckId))
}
