import type { Card, Deck, ReviewLog } from './types'
import type { DailyEntry } from './streak'
import type { ReminderSettings } from './reminder'

export const BACKUP_FORMAT = 'drip-backup'
export const BACKUP_VERSION = 1

export interface BackupData {
  decks: Deck[]
  cards: Card[]
  reviews: ReviewLog[]
  daily: DailyEntry[]
  reminder: ReminderSettings | null
}

// JSON has no Date. Dates are written as { "$date": ISO } so every Date nested anywhere (including whatever
// fields the scheduler library adds in a future version) survives a round trip without a field list to maintain.
const DATE_TAG = '$date'

function encode(value: unknown): unknown {
  if (value instanceof Date) return { [DATE_TAG]: value.toISOString() }
  if (Array.isArray(value)) return value.map(encode)
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]))
  }
  return value
}

function decode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decode)
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 1 && entries[0][0] === DATE_TAG && typeof entries[0][1] === 'string') {
      const date = new Date(entries[0][1])
      if (Number.isNaN(date.getTime())) throw new Error(`Invalid date in backup: ${entries[0][1]}`)
      return date
    }
    return Object.fromEntries(entries.map(([k, v]) => [k, decode(v)]))
  }
  return value
}

export function serializeBackup(data: BackupData, now: Date): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), ...(encode(data) as object) }, null, 1)
}

export class BackupError extends Error {}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Parses and sanity-checks a backup file. Throws BackupError with a message safe to show (Vietnamese UI text). */
export function parseBackup(text: string): BackupData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('File không phải JSON hợp lệ.')
  }
  if (!isRecord(raw) || raw.format !== BACKUP_FORMAT) throw new BackupError('Đây không phải file sao lưu của Drip.')
  if (raw.version !== BACKUP_VERSION) throw new BackupError(`Phiên bản sao lưu ${String(raw.version)} chưa được hỗ trợ.`)

  const data = decode(raw) as Record<string, unknown>
  const list = (key: string): Record<string, unknown>[] => {
    const value = data[key]
    if (!Array.isArray(value) || !value.every(isRecord)) throw new BackupError(`File sao lưu hỏng ở phần "${key}".`)
    return value
  }

  const decks = list('decks')
  const cards = list('cards')
  const reviews = list('reviews')
  const daily = list('daily')

  const deckIds = new Set<string>()
  for (const deck of decks) {
    if (typeof deck.id !== 'string' || typeof deck.name !== 'string') throw new BackupError('Có deck thiếu id hoặc tên.')
    deckIds.add(deck.id)
  }
  for (const card of cards) {
    if (typeof card.id !== 'string' || typeof card.front !== 'string' || typeof card.back !== 'string') {
      throw new BackupError('Có thẻ thiếu id hoặc nội dung.')
    }
    if (typeof card.deckId !== 'string' || !deckIds.has(card.deckId)) throw new BackupError(`Thẻ ${card.id} trỏ tới deck không có trong file.`)
    if (!isRecord(card.fsrs)) throw new BackupError(`Thẻ ${card.id} thiếu trạng thái lịch ôn.`)
  }

  const reminder = isRecord(data.reminder) ? (data.reminder as unknown as ReminderSettings) : null
  return {
    decks: decks as unknown as Deck[],
    cards: cards as unknown as Card[],
    reviews: reviews as unknown as ReviewLog[],
    daily: daily as unknown as DailyEntry[],
    reminder,
  }
}

/** Whole days since the last backup reminder baseline; used for the monthly "back up" nudge. */
export function backupOverdue(lastBackupIso: string | null, now: Date, everyDays = 30): boolean {
  if (!lastBackupIso) return false
  const last = new Date(lastBackupIso)
  if (Number.isNaN(last.getTime())) return false
  return now.getTime() - last.getTime() >= everyDays * 24 * 60 * 60 * 1000
}
