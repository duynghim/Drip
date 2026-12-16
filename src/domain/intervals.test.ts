import { describe, expect, it } from 'vitest'
import { formatDuration, formatInterval } from './intervals'

const MIN = 60_000
const DAY = 24 * 60 * MIN

describe('formatInterval', () => {
  it('formats minutes, hours and days', () => {
    expect(formatInterval(20_000)).toBe('<1m')
    expect(formatInterval(MIN)).toBe('1m')
    expect(formatInterval(10 * MIN)).toBe('10m')
    expect(formatInterval(5 * 60 * MIN)).toBe('5h')
    expect(formatInterval(3 * DAY)).toBe('3d')
  })

  it('uses months and years with a decimal comma', () => {
    expect(formatInterval(45 * DAY)).toBe('1.5mo')
    expect(formatInterval(60 * DAY)).toBe('2mo')
    expect(formatInterval(438 * DAY)).toBe('1.2y')
  })
})

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(12_000)).toBe('12 sec')
    expect(formatDuration(7 * MIN)).toBe('7 min')
    expect(formatDuration(65 * MIN)).toBe('1 h 5 min')
    expect(formatDuration(120 * MIN)).toBe('2 h')
  })
})
