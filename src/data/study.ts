import { doc, increment, onSnapshot, orderBy, query, where, writeBatch, type Unsubscribe } from 'firebase/firestore'
import { buildAnswer, type Answer } from '../domain/answer'
import type { Scheduler } from '../domain/scheduler'
import type { DailyEntry } from '../domain/streak'
import type { Card, DailyCounts, Grade } from '../domain/types'
import { fsrsCardToDoc, reviewLogToDoc } from './converters'
import { db } from './firebase'
import { cardDoc, dailyCol, dailyDoc, reviewsCol } from './refs'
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
): PendingWrite<AnsweredCard> {
  const answer = buildAnswer(scheduler, card, grade, now, durationMs)
  const batch = writeBatch(db)
  const reviewRef = doc(reviewsCol(uid)) // id is needed by undoAnswer

  // Only the fsrs map changes; front/back/updatedAt are content and stay untouched
  batch.update(cardDoc(uid, card.id), { fsrs: fsrsCardToDoc(answer.card.fsrs) })

  // Raw ref: the converter would also work, but the explicit doc keeps the batch readable
  batch.set(reviewRef.withConverter(null), reviewLogToDoc(answer.log))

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

  return track(
    { card: answer.card, reviewId: reviewRef.id, dayKey: answer.dayKey, counter: answer.counter },
    batch.commit(),
    'answerCard',
  )
}

/** What the UI needs to undo an answer later. */
export type AnsweredCard = Pick<Answer, 'card' | 'dayKey' | 'counter'> & { reviewId: string }

/**
 * Reverts one answer in ONE batch: restores the card's scheduling state, deletes the review log and
 * decrements the daily counter. Needs the rules to allow a counter to drop by 1 (see firestore.rules).
 * `previous` must be the card as it was before the answer. Only the most recent answer of a card should be
 * undone: an older one would restore a state that later answers already moved past.
 */
export function undoAnswer(uid: string, previous: Card, answered: AnsweredCard): PendingWrite {
  const batch = writeBatch(db)
  batch.update(cardDoc(uid, previous.id), { fsrs: fsrsCardToDoc(previous.fsrs) })
  batch.delete(doc(reviewsCol(uid), answered.reviewId))
  batch.set(
    dailyDoc(uid, answered.dayKey, previous.deckId),
    {
      day: answered.dayKey,
      deckId: previous.deckId,
      newDone: increment(answered.counter === 'newDone' ? -1 : 0),
      reviewDone: increment(answered.counter === 'reviewDone' ? -1 : 0),
    },
    { merge: true },
  )
  return track(undefined, batch.commit(), 'undoAnswer')
}

/**
 * Daily counters of every deck for study days >= `fromDay`. One small doc per (day, deck), so a year
 * of history is a few hundred docs. Feeds the home screen, streak and heatmap.
 */
export function watchDailyRange(
  uid: string,
  fromDay: string,
  onData: (entries: DailyEntry[]) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  const q = query(dailyCol(uid), where('day', '>=', fromDay), orderBy('day'))
  return onSnapshot(
    q,
    (snap) =>
      onData(
        snap.docs.map((d) => {
          const v = d.data()
          return { day: v.day, deckId: v.deckId, newDone: v.newDone ?? 0, reviewDone: v.reviewDone ?? 0 }
        }),
      ),
    onError,
  )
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
