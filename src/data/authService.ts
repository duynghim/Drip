import { FirebaseError } from 'firebase/app'
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth'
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
    await signInWithPopup(auth, googleProvider)
    return 'ok'
  } catch (e) {
    if (e instanceof FirebaseError && CANCEL_CODES.has(e.code)) return 'cancelled'
    throw e
  }
}

export function signOut(): Promise<void> {
  return firebaseSignOut(auth)
}

/** Firebase ID token (JWT) for calling our own backend later. Auto-refreshed by the SDK. */
export async function getIdToken(): Promise<string | null> {
  return auth.currentUser ? auth.currentUser.getIdToken() : null
}
