import { localDateKey } from './dates'

/** When to nudge the user to study. Times are local 'HH:mm', at most MAX_TIMES per day. */
export interface ReminderSettings {
  enabled: boolean
  times: string[]
}

export const MAX_REMINDER_TIMES = 2
export const DEFAULT_REMINDER: ReminderSettings = { enabled: false, times: ['20:00'] }

/** Minutes since midnight for 'HH:mm', or null when the text is not a valid time. */
export function parseTime(text: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

/** Tolerant reader for the Firestore settings doc: anything malformed falls back to defaults, never throws. */
export function normalizeReminder(raw: unknown): ReminderSettings {
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as { reminderEnabled?: unknown; reminderTimes?: unknown }
  const times = Array.isArray(data.reminderTimes)
    ? data.reminderTimes.filter((t): t is string => typeof t === 'string' && parseTime(t) !== null)
    : []
  const unique = [...new Set(times)].sort().slice(0, MAX_REMINDER_TIMES)
  return {
    enabled: data.reminderEnabled === true,
    times: unique.length > 0 ? unique : DEFAULT_REMINDER.times,
  }
}

export interface ReminderSlot {
  /** Unique per (calendar day, reminder index). Stored as "last sent" so a slot is only ever sent once. */
  key: string
  index: number
}

/** A reminder that is more than this late is skipped: a 20:00 nudge at 23:50 is just noise. */
export const MAX_LATE_MINUTES = 180

/**
 * The slot to send right now, or null. A slot is "due" from its time until MAX_LATE_MINUTES later,
 * so a delayed scheduler run still sends it (late), but a missed one does not fire hours afterwards.
 * Pure: whether it was already sent is the caller's business (compare `key` with the stored last key).
 */
export function currentSlot(settings: ReminderSettings, now: Date, maxLateMinutes = MAX_LATE_MINUTES): ReminderSlot | null {
  if (!settings.enabled) return null
  const minutes = now.getHours() * 60 + now.getMinutes()
  const times = settings.times.map(parseTime).filter((t): t is number => t !== null).sort((a, b) => a - b)

  let index = -1
  for (let i = 0; i < times.length; i++) if (times[i] <= minutes) index = i
  if (index === -1 || minutes - times[index] > maxLateMinutes) return null
  return { key: `${localDateKey(now)}#${index}`, index }
}
