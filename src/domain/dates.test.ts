import { describe, expect, it } from 'vitest'
import { endOfStudyDay, endOfStudyDayKey, localDateKey, startOfStudyDay, studyDayKey } from './dates'
import { at } from './testUtils'

describe('dates', () => {
  it('uses the local date, not UTC (06:30 in Vietnam is still the previous day in UTC)', () => {
    const morning = at(2026, 12, 15, 6, 30)
    expect(morning.toISOString().slice(0, 10)).toBe('2026-12-14') // the trap
    expect(localDateKey(morning)).toBe('2026-12-15')
  })

  it('counts reviews after midnight but before 04:00 toward the previous study day', () => {
    expect(studyDayKey(at(2026, 12, 16, 0, 30))).toBe('2026-12-15')
    expect(studyDayKey(at(2026, 12, 16, 3, 59))).toBe('2026-12-15')
    expect(studyDayKey(at(2026, 12, 16, 4, 0))).toBe('2026-12-16')
  })

  it('computes study day boundaries, including across a month end', () => {
    const lateNight = at(2026, 12, 31, 23, 0)
    expect(startOfStudyDay(lateNight)).toEqual(at(2026, 12, 31, 4))
    expect(endOfStudyDay(lateNight)).toEqual(at(2027, 1, 1, 4))
    expect(startOfStudyDay(at(2027, 1, 1, 2))).toEqual(at(2026, 12, 31, 4))
  })

  it('endOfStudyDayKey matches endOfStudyDay for the same day, across a month end', () => {
    const now = at(2026, 12, 31, 22)
    expect(endOfStudyDayKey(studyDayKey(now))).toEqual(endOfStudyDay(now))
    expect(endOfStudyDayKey('2026-12-31')).toEqual(at(2027, 1, 1, 4))
  })
})
