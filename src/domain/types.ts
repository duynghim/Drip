import type { DefaultSchedulerCard, DefaultSchedulerRevlog, Grade } from 'ts-fsrs'

// Scheduling state owned by ts-fsrs. Stored as-is (dates become Timestamps in the data layer).
// Never hand-edit these fields: they must stay in sync with the ts-fsrs version.
export type FsrsCard = DefaultSchedulerCard
export type FsrsRevlog = DefaultSchedulerRevlog
export type { Grade }

export interface Deck {
  id: string
  name: string
  color: number // 1..7, see ui/shared/deckColors.ts
  icon?: string // key of ui/shared/deckIcons.ts; missing = default icon
  folderId?: string // missing = not in a folder. May point to a deleted folder (e.g. after a restore): treat as unfiled
  newPerDay: number
  archived?: boolean // hidden from Home, study and the main deck list; only stored when true
  createdAt: Date
}

/** Groups decks, e.g. "Java OOP". Purely organisational: cards and scheduling never look at it. */
export interface Folder {
  id: string
  name: string
  createdAt: Date
}

export interface Card {
  id: string
  deckId: string
  front: string
  back: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
  fsrs: FsrsCard
}

export interface ReviewLog {
  id: string
  cardId: string
  deckId: string
  reviewedAt: Date
  durationMs: number // time spent on the card before answering
  fsrs: FsrsRevlog // full revlog, needed later for stats, undo and the FSRS optimizer
}

// Per study day counters, keyed by studyDayKey() ('YYYY-MM-DD')
export interface DailyCounts {
  newDone: number
  reviewDone: number
}
