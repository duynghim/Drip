import { registerDevice, unregisterDevice } from '../data/devices'
import { isNative } from './platform'

// Notification channel the reminder sender targets (see reminder/firestoreDeps.ts). Must exist before the first push.
const CHANNEL_ID = 'review'

export type PushPermission = 'unsupported' | 'granted' | 'denied' | 'prompt'

// Resolves to the module, never to the plugin object itself: a Capacitor plugin is a Proxy that answers every
// property (including `then`) with a native call, so returning it from an async function never resolves.
async function messagingModule() {
  return import('@capacitor-firebase/messaging')
}

export async function getPushPermission(): Promise<PushPermission> {
  if (!isNative) return 'unsupported'
  const { receive } = await (await messagingModule()).FirebaseMessaging.checkPermissions()
  if (receive === 'granted') return 'granted'
  return receive === 'denied' ? 'denied' : 'prompt'
}

async function ensureChannel(): Promise<void> {
  const { FirebaseMessaging: plugin, Importance } = await messagingModule()
  await plugin.createChannel({
    id: CHANNEL_ID,
    name: 'Review reminders',
    description: 'When cards are due',
    importance: Importance.High,
  })
}

/**
 * Asks for the notification permission (Android 13+ shows a system dialog), then registers this device.
 * Call it from a tap, not at startup, so the dialog has context.
 */
export async function enablePush(uid: string, onStep: (name: string) => void = () => {}): Promise<'granted' | 'denied'> {
  if (!isNative) return 'denied'
  onStep('loading plugin')
  const { FirebaseMessaging: plugin } = await step('plugin', withTimeout(messagingModule(), 10_000))
  onStep('asking permission')
  const { receive } = await step('permission', withTimeout(plugin.requestPermissions(), 60_000))
  if (receive !== 'granted') return 'denied'
  onStep('creating channel')
  await step('channel', withTimeout(ensureChannel(), 10_000))
  onStep('getting token')
  const { token } = await step('token', withTimeout(plugin.getToken(), 15_000))
  registerDevice(uid, token)
  return 'granted'
}

/** Tags a failure with the step that broke, so the Settings screen can say where it went wrong. */
async function step<T>(name: string, work: Promise<T>): Promise<T> {
  try {
    return await work
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`${name}: ${detail}`)
  }
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timed out')), ms))])
}

/** Forget this device (reminders off or sign out) so the sender stops targeting it. Best effort. */
export async function disablePush(uid: string): Promise<void> {
  if (!isNative) return
  try {
    const { token } = await (await messagingModule()).FirebaseMessaging.getToken()
    // Wait briefly for the server: if the caller signs out right after, the delete would lose its auth.
    // Offline, `synced` never resolves, hence the timeout.
    await Promise.race([unregisterDevice(uid, token).synced, new Promise((resolve) => setTimeout(resolve, 3000))])
  } catch (error) {
    console.warn('[push] could not unregister device', error)
  }
}

interface ListenerOptions {
  uid: string
  navigate: (route: string) => void
  showToast: (message: string) => void
}

/**
 * Wires everything that must be alive while the app runs and the user is signed in:
 * keeps the stored token fresh, handles taps on a notification and shows pushes that arrive in the foreground
 * (Android does not draw those itself). Returns the cleanup function.
 */
export async function startPush({ uid, navigate, showToast }: ListenerOptions): Promise<() => void> {
  if (!isNative || (await getPushPermission()) !== 'granted') return () => {}
  const { FirebaseMessaging: plugin } = await messagingModule()
  await ensureChannel()

  const { token } = await plugin.getToken()
  registerDevice(uid, token) // refreshes updatedAt on every launch

  const handles = await Promise.all([
    plugin.addListener('tokenReceived', ({ token: fresh }) => registerDevice(uid, fresh)),
    plugin.addListener('notificationActionPerformed', ({ notification }) => {
      const route = (notification.data as { route?: unknown } | undefined)?.route
      navigate(typeof route === 'string' && route.startsWith('/') ? route : '/')
    }),
    plugin.addListener('notificationReceived', ({ notification }) => {
      showToast([notification.title, notification.body].filter(Boolean).join(': '))
    }),
  ])
  return () => handles.forEach((h) => void h.remove())
}
