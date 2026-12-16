import { getDocs, limit, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { State } from 'ts-fsrs'
import type { RatedLog } from '../domain/stats'
import type { Card } from '../domain/types'
import { cardsCol, reviewsCol } from './refs'

/**
 * Rating and pre-answer state of the user's recent answers, newest first. One-off read (not a listener):
 * stats do not need to be live, and `max` bounds the reads of a heavy month.
 */
export async function fetchRecentRatedLogs(uid: string, since: Date, max = 5000): Promise<RatedLog[]> {
  const snap = await getDocs(
    query(reviewsCol(uid), where('reviewedAt', '>=', Timestamp.fromDate(since)), orderBy('reviewedAt', 'desc'), limit(max)),
  )
  return snap.docs.map((d) => ({ rating: d.data().fsrs.rating, state: d.data().fsrs.state }))
}

/** Cards forgotten at least `min` times, worst first. One-off read. */
export async function fetchLeeches(uid: string, min: number, max = 200): Promise<Card[]> {
  const snap = await getDocs(query(cardsCol(uid), where('fsrs.lapses', '>=', min), orderBy('fsrs.lapses', 'desc'), limit(max)))
  return snap.docs.map((d) => d.data())
}

/** Every started card (learning/review/relearning), the input of the forecast chart. One-off read. */
export async function fetchStartedCards(uid: string): Promise<Card[]> {
  const snap = await getDocs(query(cardsCol(uid), where('fsrs.state', 'in', [State.Learning, State.Review, State.Relearning])))
  return snap.docs.map((d) => d.data())
}
