import { State } from 'ts-fsrs'
import type { Card } from './types'

export type CardStatus = 'new' | 'learning' | 'review' | 'relearning'
export type StatusFilter = 'all' | 'due' | 'leech' | CardStatus

/** A card forgotten this many times is a leech: the wording is the problem, not the memory. */
export const LEECH_THRESHOLD = 8

/** Derived from the lapse count, so there is no extra field to store or keep in sync. */
export function isLeech(card: Card): boolean {
  return card.fsrs.lapses >= LEECH_THRESHOLD
}

export function cardStatus(card: Card): CardStatus {
  switch (card.fsrs.state) {
    case State.New:
      return 'new'
    case State.Learning:
      return 'learning'
    case State.Relearning:
      return 'relearning'
    default:
      return 'review'
  }
}

/** Lowercase, no Vietnamese diacritics: "Đường" and "duong" both match. */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
}

export interface CardFilter {
  text: string
  status: StatusFilter
  /** Exclusive end of the current study day, for the 'due' filter. */
  dayEnd: Date
}

export function filterCards(cards: readonly Card[], { text, status, dayEnd }: CardFilter): Card[] {
  const words = searchKey(text).split(/\s+/).filter(Boolean)
  const dayEndMs = dayEnd.getTime()

  return cards.filter((card) => {
    const s = cardStatus(card)
    if (status === 'leech') {
      if (!isLeech(card)) return false
    } else if (status === 'due') {
      if (s === 'new' || card.fsrs.dueAt.getTime() >= dayEndMs) return false
    } else if (status !== 'all' && s !== status) {
      return false
    }
    if (words.length === 0) return true
    const haystack = searchKey(`${card.front}\n${card.back}\n${card.tags.join(' ')}`)
    return words.every((w) => haystack.includes(w))
  })
}
