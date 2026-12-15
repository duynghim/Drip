import { describe, expect, it } from 'vitest'
import { formatDuration, formatInterval } from './intervals'

const MIN = 60_000
const DAY = 24 * 60 * MIN

describe('formatInterval', () => {
  it('formats minutes, hours and days', () => {
    expect(formatInterval(20_000)).toBe('<1 phút')
    expect(formatInterval(MIN)).toBe('1 phút')
    expect(formatInterval(10 * MIN)).toBe('10 phút')
    expect(formatInterval(5 * 60 * MIN)).toBe('5 giờ')
    expect(formatInterval(3 * DAY)).toBe('3 ngày')
  })

  it('uses months and years with a decimal comma', () => {
    expect(formatInterval(45 * DAY)).toBe('1,5 tháng')
    expect(formatInterval(60 * DAY)).toBe('2 tháng')
    expect(formatInterval(438 * DAY)).toBe('1,2 năm')
  })
})

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(12_000)).toBe('12 giây')
    expect(formatDuration(7 * MIN)).toBe('7 phút')
    expect(formatDuration(65 * MIN)).toBe('1 giờ 5 phút')
    expect(formatDuration(120 * MIN)).toBe('2 giờ')
  })
})
