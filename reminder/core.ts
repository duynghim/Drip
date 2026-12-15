import { endOfStudyDay, studyDayKey } from '../src/domain/dates'
import { currentSlot, type ReminderSettings } from '../src/domain/reminder'

/** Everything the reminder needs from the outside world, so the decision logic is testable without Firebase. */
export interface ReminderDeps {
  getSettings(): Promise<ReminderSettings>
  /** Atomically remembers `key` as sent. Resolves false when that key was already stored. */
  claimSlot(key: string): Promise<boolean>
  /** Forget a claim again (the send did not happen), so the next run may retry. */
  releaseSlot(key: string): Promise<void>
  /** Started cards (learning/review/relearning) due before `dayEnd`, across all decks. */
  countDue(dayEnd: Date): Promise<number>
  /** New cards the user may still learn today: per deck min(new cards, newPerDay - already done). */
  countNewAvailable(dayKey: string): Promise<number>
  getTokens(): Promise<string[]>
  send(tokens: string[], message: ReminderMessage): Promise<{ successCount: number; invalidTokens: string[] }>
  deleteTokens(tokens: string[]): Promise<void>
}

export interface ReminderMessage {
  title: string
  body: string
  route: string // where the app should go when the notification is tapped
}

export type ReminderResult =
  | { status: 'disabled' | 'no-slot' | 'already-sent' | 'nothing-due' | 'no-devices' }
  | { status: 'sent'; due: number; fresh: number; devices: number; delivered: number }
  | { status: 'failed'; devices: number }

/** User-facing text (Vietnamese on purpose). */
export function buildMessage(due: number, fresh: number): ReminderMessage {
  const parts: string[] = []
  if (due > 0) parts.push(`${due} thẻ cần ôn`)
  if (fresh > 0) parts.push(`${fresh} thẻ mới`)
  return { title: 'Tới giờ ôn bài 💧', body: `Hôm nay còn ${parts.join(' và ')}.`, route: '/' }
}

/**
 * One scheduler tick. Safe to run as often as you like: the slot is claimed in a transaction before sending,
 * so a retry or two overlapping runs never produce a duplicate push.
 */
export async function runReminder(deps: ReminderDeps, now: Date): Promise<ReminderResult> {
  const settings = await deps.getSettings()
  if (!settings.enabled) return { status: 'disabled' }

  const slot = currentSlot(settings, now)
  if (!slot) return { status: 'no-slot' }
  if (!(await deps.claimSlot(slot.key))) return { status: 'already-sent' }

  try {
    const [due, fresh] = await Promise.all([deps.countDue(endOfStudyDay(now)), deps.countNewAvailable(studyDayKey(now))])
    if (due + fresh === 0) return { status: 'nothing-due' } // slot stays claimed: nothing to say for this slot

    const tokens = await deps.getTokens()
    if (tokens.length === 0) {
      await deps.releaseSlot(slot.key) // a device registered later may still get this slot
      return { status: 'no-devices' }
    }

    const result = await deps.send(tokens, buildMessage(due, fresh))
    if (result.invalidTokens.length > 0) await deps.deleteTokens(result.invalidTokens)
    if (result.successCount === 0) {
      await deps.releaseSlot(slot.key)
      return { status: 'failed', devices: tokens.length }
    }
    return { status: 'sent', due, fresh, devices: tokens.length, delivered: result.successCount }
  } catch (error) {
    await deps.releaseSlot(slot.key).catch(() => {}) // best effort; rethrow so the run is visibly red
    throw error
  }
}
