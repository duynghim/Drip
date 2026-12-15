import { onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore'
import { normalizeReminder, type ReminderSettings } from '../domain/reminder'
import { settingsDoc } from './refs'
import { track, type PendingWrite } from './writes'

/** Live reminder settings. A missing doc (first run) reads as the defaults. */
export function watchReminderSettings(
  uid: string,
  onData: (settings: ReminderSettings) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(settingsDoc(uid), (snap) => onData(normalizeReminder(snap.data())), onError)
}

/** Replaces the whole settings doc (it only holds reminder fields; rules reject unknown keys). */
export function saveReminderSettings(uid: string, settings: ReminderSettings): PendingWrite {
  return track(
    undefined,
    setDoc(settingsDoc(uid), { reminderEnabled: settings.enabled, reminderTimes: settings.times }),
    'saveReminderSettings',
  )
}
