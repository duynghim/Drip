import type { Card, FsrsCard } from './types'

/** Local time in the test time zone (TZ is pinned in vite.config.ts). Month is 1-based. */
export function at(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(year, month - 1, day, hour, minute)
}

export function makeCard(id: string, fsrs: FsrsCard, createdAt = fsrs.dueAt): Card {
  return { id, deckId: 'deck-1', front: `front ${id}`, back: `back ${id}`, tags: [], createdAt, updatedAt: createdAt, fsrs }
}
