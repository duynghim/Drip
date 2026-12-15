import { FirebaseError } from 'firebase/app'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { isNative } from '../native/platform'
import { auth, googleProvider } from './firebase'

export type AppUser = {
  uid: string
  name: string | null
  email: string | null
  photoUrl: string | null
}

function toAppUser(user: User): AppUser {
  return {
    uid: user.uid,
    name: user.displayName,
    email: user.email,
    photoUrl: user.photoURL,
  }
}

/** Subscribes to auth changes. Returns the unsubscribe function. */
export function watchUser(callback: (user: AppUser | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => callback(user ? toAppUser(user) : null))
}

// User closed the popup or opened a second one: not an error worth showing
const CANCEL_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

export async function signInWithGoogle(): Promise<'ok' | 'cancelled'> {
  try {
    if (isNative) await signInWithGoogleNative()
    else await signInWithPopup(auth, googleProvider)
    return 'ok'
  } catch (e) {
    if (e instanceof FirebaseError && CANCEL_CODES.has(e.code)) return 'cancelled'
    if (isNativeCancel(e)) return 'cancelled'
    throw e
  }
}

/**
 * The popup flow does not work inside a WebView. The native plugin shows the Google account picker and returns
 * an idToken; we sign in to the Firebase JS SDK with it so Firestore and the rest share one session.
 */
async function signInWithGoogleNative(): Promise<void> {
  const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication')
  const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })
  const idToken = result.credential?.idToken
  if (!idToken) throw new Error('Native Google sign-in returned no idToken')
  await signInWithCredential(auth, GoogleAuthProvider.credential(idToken))
}

// The plugin rejects with { code: 'SIGN_IN_CANCELED' } when the user dismisses the account picker
function isNativeCancel(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { code?: unknown }).code === 'SIGN_IN_CANCELED'
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth)
  if (isNative) {
    // Forget the Google account choice too, otherwise the picker may silently reuse it
    const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication')
    await FirebaseAuthentication.signOut().catch((e: unknown) => console.warn('[auth] native signOut failed', e))
  }
}

/** Firebase ID token (JWT) for calling our own backend later. Auto-refreshed by the SDK. */
export async function getIdToken(): Promise<string | null> {
  return auth.currentUser ? auth.currentUser.getIdToken() : null
}
