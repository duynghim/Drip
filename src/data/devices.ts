import { deleteDoc, setDoc, Timestamp } from 'firebase/firestore'
import { deviceDoc } from './refs'
import { track, type PendingWrite } from './writes'

/**
 * Remember this device's FCM token so the reminder sender can reach it. The token is the doc id,
 * so registering the same device again only refreshes `updatedAt`.
 */
export function registerDevice(uid: string, token: string, now = new Date()): PendingWrite {
  return track(undefined, setDoc(deviceDoc(uid, token), { platform: 'android', updatedAt: Timestamp.fromDate(now) }), 'registerDevice')
}

export function unregisterDevice(uid: string, token: string): PendingWrite {
  return track(undefined, deleteDoc(deviceDoc(uid, token)), 'unregisterDevice')
}
