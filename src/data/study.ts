import { doc, increment, onSnapshot, writeBatch, type Unsubscribe } from 'firebase/firestore'
import { buildAnswer } from '../domain/answer'
import type { Scheduler } from '../domain/scheduler'
import type { Card, DailyCounts, Grade } from '../domain/types'
import { fsrsCardToDoc, reviewLogToDoc } from './converters'
import { db } from './firebase'
import { cardDoc, dailyDoc, reviewsCol } from './refs'
import { track, type PendingWrite } from './writes'

/**
 * Applies an answer and persists card state, review log and daily counter in ONE batch,
 * so they can never disagree (e.g. a log without the card moving on).
 * Synchronous on purpose: the returned card is the new state, show the next card right away.
 *
 * Concurrency: last write wins. Answering the same card in two tabs at once keeps whichever
 * batch lands last; both review logs are kept. Acceptable for a single-user app.
 */
export function answerCard(
  uid: string,
  scheduler: Scheduler,
  card: Card,
  grade: Grade,
  durationMs: number,
  now = new Date(),
): PendingWrite<Card> {
  const answer = buildAnswer(scheduler, card, grade, now, durationMs)
  const batch = writeBatch(db)

  // Only the fsrs map changes; front/back/updatedAt are content and stay untouched
  batch.update(cardDoc(uid, card.id), { fsrs: fsrsCardToDoc(answer.card.fsrs) })

  // Raw ref: the converter would also work, but the explicit doc keeps the batch readable
  batch.set(doc(reviewsCol(uid)).withConverter(null), reviewLogToDoc(answer.log))

  // increment(0) still creates the field, so the doc always has both counters (rules rely on that)
  batch.set(
    dailyDoc(uid, answer.dayKey, card.deckId),
    {
      day: answer.dayKey,
      deckId: card.deckId,
      newDone: increment(answer.counter === 'newDone' ? 1 : 0),
      reviewDone: increment(answer.counter === 'reviewDone' ? 1 : 0),
    },
    { merge: true },
  )

  return track(answer.card, batch.commit(), 'answerCard')
}

const ZERO: DailyCounts = { newDone: 0, reviewDone: 0 }

export function watchDailyCounts(
  uid: string,
  dayKey: string,
  deckId: string,
  onData: (counts: DailyCounts) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    dailyDoc(uid, dayKey, deckId),
    (snap) => {
      const d = snap.data()
      onData(d ? { newDone: d.newDone ?? 0, reviewDone: d.reviewDone ?? 0 } : ZERO)
    },
    onError,
  )
}
