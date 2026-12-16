import { describe, expect, it } from 'vitest'
import { shiftDayKey } from './dates'
import { answersByDay, computeStreak, longestStreak } from './streak'

describe('shiftDayKey', () => {
  it('moves across month and year ends', () => {
    expect(shiftDayKey('2027-01-01', 1)).toBe('2026-12-31')
    expect(shiftDayKey('2026-02-28', -1)).toBe('2026-03-01')
  })
})

describe('streak', () => {
  it('sums decks per day and drops empty days', () => {
    const totals = answersByDay([
      { day: '2026-12-15', deckId: 'a', newDone: 3, reviewDone: 10 },
      { day: '2026-12-15', deckId: 'b', newDone: 0, reviewDone: 2 },
      { day: '2026-12-14', deckId: 'a', newDone: 0, reviewDone: 0 },
    ])
    expect([...totals]).toEqual([['2026-12-15', 15]])
  })

  it('counts back from today', () => {
    const days = new Set(['2026-12-13', '2026-12-14', '2026-12-15'])
    expect(computeStreak(days, '2026-12-15')).toBe(3)
  })

  it('keeps the streak alive when today has no reviews yet', () => {
    const days = new Set(['2026-12-13', '2026-12-14'])
    expect(computeStreak(days, '2026-12-15')).toBe(2)
  })

  it('breaks on a missed day', () => {
    const days = new Set(['2026-12-11', '2026-12-13', '2026-12-15'])
    expect(computeStreak(days, '2026-12-15')).toBe(1)
    expect(computeStreak(new Set<string>(), '2026-12-15')).toBe(0)
  })

  it('finds the longest run, also across a month end', () => {
    const days = new Set(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-10', '2026-12-11'])
    expect(longestStreak(days)).toBe(4)
    expect(longestStreak(new Set<string>())).toBe(0)
  })
})
