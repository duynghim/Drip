import { describe, expect, it } from 'vitest'
import { backupOverdue, BackupError, parseBackup, serializeBackup, type BackupData } from './backup'
import { createScheduler } from './scheduler'
import { at } from './testUtils'

async function sample(): Promise<BackupData> {
  const scheduler = await createScheduler()
  const now = at(2026, 12, 15, 9)
  const fsrs = scheduler.review(scheduler.newCard('c1', now), 3, now)
  return {
    decks: [{ id: 'd1', name: 'Java', color: 2, newPerDay: 20, createdAt: now }],
    cards: [{ id: 'c1', deckId: 'd1', front: 'Q', back: 'A\n```java\nint x;\n```', tags: ['oop'], createdAt: now, updatedAt: now, fsrs: fsrs.card }],
    reviews: [{ id: 'r1', cardId: 'c1', deckId: 'd1', reviewedAt: now, durationMs: 1200, fsrs: fsrs.revlog }],
    daily: [{ day: '2026-12-15', deckId: 'd1', newDone: 1, reviewDone: 0 }],
    reminder: { enabled: true, times: ['20:00'] },
  }
}

describe('backup', () => {
  it('round-trips everything, including nested Dates', async () => {
    const data = await sample()
    const parsed = parseBackup(serializeBackup(data, new Date()))
    expect(parsed).toEqual(data)
    expect(parsed.cards[0].fsrs.dueAt).toBeInstanceOf(Date)
    expect(parsed.reviews[0].fsrs.reviewTime).toBeInstanceOf(Date)
  })

  it('rejects files that are not Drip backups', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError)
    expect(() => parseBackup('{"format":"other"}')).toThrow('không phải file sao lưu')
    expect(() => parseBackup('{"format":"drip-backup","version":99}')).toThrow('chưa được hỗ trợ')
  })

  it('rejects cards that point at a missing deck', async () => {
    const data = await sample()
    data.cards[0].deckId = 'ghost'
    expect(() => parseBackup(serializeBackup(data, new Date()))).toThrow('deck không có trong file')
  })
})

describe('backupOverdue', () => {
  it('is due after 30 days, never when there is no baseline', () => {
    const now = at(2026, 12, 15)
    expect(backupOverdue(null, now)).toBe(false)
    expect(backupOverdue(at(2026, 11, 20).toISOString(), now)).toBe(false)
    expect(backupOverdue(at(2026, 11, 15).toISOString(), now)).toBe(true)
    expect(backupOverdue('garbage', now)).toBe(false)
  })
})
