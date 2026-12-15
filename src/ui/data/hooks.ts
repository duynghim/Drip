import { use } from 'react'
import { endOfStudyDay, shiftDayKey } from '../../domain/dates'
import type { DailyEntry } from '../../domain/streak'
import type { Card, DailyCounts, Deck } from '../../domain/types'
import { watchAllDueCards, watchDeckCards, watchStudyCards } from '../../data/cards'
import { watchDecks } from '../../data/decks'
import { getScheduler } from '../../data/schedulerInstance'
import { watchReminderSettings } from '../../data/settings'
import { watchDailyCounts, watchDailyRange } from '../../data/study'
import type { ReminderSettings } from '../../domain/reminder'
import { useUser } from '../auth/useAuth'
import { useStudyDay } from './useStudyDay'
import { useSubscription, type SubscriptionState } from './useSubscription'

export function useDecks(): SubscriptionState<Deck[]> {
  const { uid } = useUser()
  return useSubscription(`decks:${uid}`, (onData, onError) => watchDecks(uid, onData, onError))
}

export function useDeckCards(deckId: string | null, max = 500): SubscriptionState<Card[]> {
  const { uid } = useUser()
  const key = deckId ? `deckCards:${uid}:${deckId}:${max}` : null
  return useSubscription(key, (onData, onError) => watchDeckCards(uid, deckId!, max, onData, onError))
}

/** Raw material for buildQueue(): due started cards + oldest new cards of one deck for today. */
export function useStudyCards(deck: Deck | null): SubscriptionState<Card[]> {
  const { uid } = useUser()
  const dayKey = useStudyDay()
  const key = deck ? `studyCards:${uid}:${deck.id}:${dayKey}:${deck.newPerDay}` : null
  return useSubscription(key, (onData, onError) =>
    watchStudyCards(uid, deck!.id, endOfStudyDay(new Date()), deck!.newPerDay, onData, onError),
  )
}

export function useAllDueCards(): SubscriptionState<Card[]> {
  const { uid } = useUser()
  const dayKey = useStudyDay()
  return useSubscription(`allDue:${uid}:${dayKey}`, (onData, onError) =>
    watchAllDueCards(uid, endOfStudyDay(new Date()), onData, onError),
  )
}

export function useDailyCounts(deckId: string | null): SubscriptionState<DailyCounts> {
  const { uid } = useUser()
  const dayKey = useStudyDay()
  const key = deckId ? `daily:${uid}:${dayKey}:${deckId}` : null
  return useSubscription(key, (onData, onError) => watchDailyCounts(uid, dayKey, deckId!, onData, onError))
}

/** Daily counters of all decks for the last `days` study days (today included). Feeds streak and heatmap. */
export function useDailyRange(days: number): SubscriptionState<DailyEntry[]> {
  const { uid } = useUser()
  const dayKey = useStudyDay()
  const from = shiftDayKey(dayKey, days - 1)
  return useSubscription(`dailyRange:${uid}:${from}`, (onData, onError) => watchDailyRange(uid, from, onData, onError))
}

export function useReminderSettings(): SubscriptionState<ReminderSettings> {
  const { uid } = useUser()
  return useSubscription(`settings:${uid}`, (onData, onError) => watchReminderSettings(uid, onData, onError))
}

/** Suspends until the scheduler is built (a few ms, once). Needs a <Suspense> boundary above. */
export function useScheduler() {
  return use(getScheduler())
}
