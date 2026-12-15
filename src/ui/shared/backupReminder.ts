import { backupOverdue } from '../../domain/backup'

// Device-local on purpose: it only drives a gentle nudge, losing it just restarts the 30 day countdown.
const LAST_KEY = 'drip.lastBackupAt'
const BASELINE_KEY = 'drip.backupBaselineAt'

export function markBackupDone(now = new Date()): void {
  localStorage.setItem(LAST_KEY, now.toISOString())
}

/** True when the last backup (or, before the first one, the first time we looked) is 30+ days old. */
export function isBackupOverdue(now = new Date()): boolean {
  const last = localStorage.getItem(LAST_KEY)
  if (last) return backupOverdue(last, now)
  // Never backed up: count from the first visit instead of nagging a brand new user straight away
  let baseline = localStorage.getItem(BASELINE_KEY)
  if (!baseline) {
    baseline = now.toISOString()
    localStorage.setItem(BASELINE_KEY, baseline)
  }
  return backupOverdue(baseline, now)
}

export function lastBackupAt(): Date | null {
  const last = localStorage.getItem(LAST_KEY)
  return last ? new Date(last) : null
}
