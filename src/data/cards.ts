import {
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore'
import { State } from 'ts-fsrs'
import type { Scheduler } from '../domain/scheduler'
import type { Card } from '../domain/types'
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

export function moveCard(uid: string, cardId: string, deckId: string, now = new Date()) {
  return track(undefined, updateDoc(cardDoc(uid, cardId), { deckId, updatedAt: Timestamp.fromDate(now) }), 'moveCard')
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
