import { describe, expect, it } from 'vitest'
import { currentSlot, normalizeReminder, parseTime } from './reminder'
import { at } from './testUtils'

const on = (times: string[]) => ({ enabled: true, times })

describe('parseTime', () => {
  it('accepts HH:mm only', () => {
    expect(parseTime('20:00')).toBe(1200)
    expect(parseTime('00:05')).toBe(5)
    expect(parseTime('24:00')).toBeNull()
    expect(parseTime('8:00')).toBeNull()
    expect(parseTime('20:60')).toBeNull()
  })
})

describe('normalizeReminder', () => {
  it('falls back to defaults for garbage and keeps valid sorted unique times', () => {
    expect(normalizeReminder(undefined)).toEqual({ enabled: false, times: ['20:00'] })
    expect(normalizeReminder({ reminderEnabled: 'yes', reminderTimes: 5 })).toEqual({ enabled: false, times: ['20:00'] })
    expect(normalizeReminder({ reminderEnabled: true, reminderTimes: ['21:30', 'x', '08:00', '08:00', '12:00'] })).toEqual({
      enabled: true,
      times: ['08:00', '12:00'], // sorted, deduped, capped at 2
    })
  })
})

describe('currentSlot', () => {
  it('is null when disabled or before the first time', () => {
    expect(currentSlot({ enabled: false, times: ['20:00'] }, at(2026, 12, 15, 20, 5))).toBeNull()
    expect(currentSlot(on(['20:00']), at(2026, 12, 15, 19, 59))).toBeNull()
  })

  it('returns the latest passed slot with a per-day key', () => {
    const settings = on(['08:00', '20:00'])
    expect(currentSlot(settings, at(2026, 12, 15, 8, 0))).toEqual({ key: '2026-12-15#0', index: 0 })
    expect(currentSlot(settings, at(2026, 12, 15, 20, 15))).toEqual({ key: '2026-12-15#1', index: 1 })
    expect(currentSlot(settings, at(2026, 12, 16, 20, 15))?.key).toBe('2026-12-16#1')
  })

  it('still sends a late run but drops a slot that is too old', () => {
    expect(currentSlot(on(['20:00']), at(2026, 12, 15, 22, 59))?.key).toBe('2026-12-15#0')
    expect(currentSlot(on(['20:00']), at(2026, 12, 15, 23, 30))).toBeNull()
  })
})
