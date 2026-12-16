import {
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore'
import { State } from 'ts-fsrs'
import type { CardDraft } from '../domain/cardDraft'
import type { Scheduler } from '../domain/scheduler'
import type { Card } from '../domain/types'
import { fsrsCardToDoc } from './converters'
import { db } from './firebase'
import { cardDoc, cardsCol } from './refs'
import { track, type PendingWrite } from './writes'

export type CardContent = Pick<Card, 'front' | 'back' | 'tags'>

const NOT_NEW_STATES = [State.Learning, State.Review, State.Relearning]

export function createCard(
  uid: string,
  scheduler: Scheduler,
  deckId: string,
  content: CardContent,
  now = new Date(),
): PendingWrite<string> {
  const ref = doc(cardsCol(uid))
  const card: Card = {
    id: ref.id,
    deckId,
    ...content,
    createdAt: now,
    updatedAt: now,
    fsrs: scheduler.newCard(ref.id, now), // doc id seeds fuzz, so it must be known before the first write
  }
  return track(ref.id, setDoc(ref, card), 'createCard')
}

/** Edits text only. Scheduling state is written exclusively by answerCard. */
export function updateCardContent(uid: string, cardId: string, patch: Partial<CardContent>, now = new Date()) {
  return track(undefined, updateDoc(cardDoc(uid, cardId), { ...patch, updatedAt: Timestamp.fromDate(now) }), 'updateCard')
}

/** Clears the leech flag by zeroing the lapse count. Review logs keep the full history. */
export function resetLapses(uid: string, cardId: string, now = new Date()) {
  return track(undefined, updateDoc(cardDoc(uid, cardId), { 'fsrs.lapses': 0, updatedAt: Timestamp.fromDate(now) }), 'resetLapses')
}

export function moveCard(uid: string, cardId: string, deckId: string, now = new Date()) {
  return track(undefined, updateDoc(cardDoc(uid, cardId), { deckId, updatedAt: Timestamp.fromDate(now) }), 'moveCard')
}

// Firestore caps a batch at 500 writes
const IMPORT_CHUNK = 500

/**
 * Bulk create in chunks of 500 writes. All chunks are applied to the local cache right away
 * (listeners see the cards immediately); `synced` resolves when every chunk reached the server.
 * Not atomic across chunks: if one is rejected the others still land. Items are assumed
 * already validated and deduped (planImport).
 * createdAt is spread by 1 ms per card so "oldest new card first" keeps the input order.
 */
export function importCards(
  uid: string,
  scheduler: Scheduler,
  deckId: string,
  items: readonly CardDraft[],
  now = new Date(),
): PendingWrite<number> {
  const commits: Promise<void>[] = []
  for (let start = 0; start < items.length; start += IMPORT_CHUNK) {
    const batch = writeBatch(db)
    items.slice(start, start + IMPORT_CHUNK).forEach((item, offset) => {
      const ref = doc(cardsCol(uid))
      const createdAt = new Date(now.getTime() + start + offset)
      const card: Card = {
        id: ref.id,
        deckId,
        front: item.front,
        back: item.back,
        tags: item.tags,
        createdAt,
        updatedAt: createdAt,
        fsrs: scheduler.newCard(ref.id, createdAt),
      }
      batch.set(ref, card)
    })
    commits.push(batch.commit())
  }
  return track(items.length, Promise.all(commits).then(() => undefined), 'importCards')
}

/** Front text of every card in a deck, for duplicate detection before an import. One-off read. */
export async function fetchDeckFronts(uid: string, deckId: string): Promise<string[]> {
  const snap = await getDocs(query(cardsCol(uid), where('deckId', '==', deckId)))
  return snap.docs.map((d) => d.data().front)
}

/** Every card of a deck, oldest first, for CSV export. One-off read. */
export async function fetchDeckCards(uid: string, deckId: string): Promise<Card[]> {
  const snap = await getDocs(query(cardsCol(uid), where('deckId', '==', deckId)))
  return snap.docs.map((d) => d.data()).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
}

/**
 * Puts every card of the deck back to "new". Review logs stay (past stats do not change); the daily counters
 * stay too. Chunks of 500, not atomic across chunks, like importCards.
 */
export async function resetDeckProgress(uid: string, scheduler: Scheduler, deckId: string, now = new Date()): Promise<number> {
  const snap = await getDocs(query(cardsCol(uid), where('deckId', '==', deckId)))
  for (let start = 0; start < snap.docs.length; start += IMPORT_CHUNK) {
    const batch = writeBatch(db)
    for (const d of snap.docs.slice(start, start + IMPORT_CHUNK)) {
      batch.update(d.ref, { fsrs: fsrsCardToDoc(scheduler.newCard(d.id, now)), updatedAt: Timestamp.fromDate(now) })
    }
    await batch.commit()
  }
  return snap.size
}

/** Review logs are kept on purpose (like Anki): past stats should not change when a card is deleted. */
export function deleteCard(uid: string, cardId: string): PendingWrite {
  return track(undefined, deleteDoc(cardDoc(uid, cardId)), 'deleteCard')
}

type OnCards = (cards: Card[]) => void
type OnError = (e: Error) => void

/** Newest first, for the card browser. Paging comes later; `max` keeps the listener bounded meanwhile. */
export function watchDeckCards(uid: string, deckId: string, max: number, onData: OnCards, onError: OnError): Unsubscribe {
  const q = query(cardsCol(uid), where('deckId', '==', deckId), orderBy('createdAt', 'desc'), limit(max))
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => d.data())), onError)
}

/**
 * Cards for one study session of a deck, without pulling the whole deck:
 *  - started cards (learning/review/relearning) due before the end of the study day
 *  - the oldest `newLimit` new cards
 * buildQueue() then trims new cards by what was already done today.
 * Two listeners are merged; nothing is emitted until both have delivered once.
 */
export function watchStudyCards(
  uid: string,
  deckId: string,
  dayEnd: Date,
  newLimit: number,
  onData: OnCards,
  onError: OnError,
): Unsubscribe {
  let due: Card[] | null = null
  let fresh: Card[] | null = null
  const emit = () => {
    if (due && fresh) onData([...due, ...fresh])
  }

  const dueQuery = query(
    cardsCol(uid),
    where('deckId', '==', deckId),
    where('fsrs.state', 'in', NOT_NEW_STATES),
    where('fsrs.dueAt', '<', Timestamp.fromDate(dayEnd)),
    orderBy('fsrs.dueAt'),
  )
  const unsubDue = onSnapshot(dueQuery, (snap) => {
    due = snap.docs.map((d) => d.data())
    emit()
  }, onError)

  let unsubNew: Unsubscribe = () => {}
  if (newLimit > 0) {
    const newQuery = query(
      cardsCol(uid),
      where('deckId', '==', deckId),
      where('fsrs.state', '==', State.New),
      orderBy('createdAt'),
      limit(newLimit),
    )
    unsubNew = onSnapshot(newQuery, (snap) => {
      fresh = snap.docs.map((d) => d.data())
      emit()
    }, onError)
  } else {
    fresh = []
  }

  return () => {
    unsubDue()
    unsubNew()
  }
}

/** Started cards due before `dayEnd` across all decks, for the due badges on the deck list. */
export function watchAllDueCards(uid: string, dayEnd: Date, onData: OnCards, onError: OnError): Unsubscribe {
  const q = query(
    cardsCol(uid),
    where('fsrs.state', 'in', NOT_NEW_STATES),
    where('fsrs.dueAt', '<', Timestamp.fromDate(dayEnd)),
    orderBy('fsrs.dueAt'),
  )
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => d.data())), onError)
}
