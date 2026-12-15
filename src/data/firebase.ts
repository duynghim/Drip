import { getApps, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

const env = import.meta.env

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

for (const [key, value] of Object.entries(firebaseConfig)) {
  if (!value) throw new Error(`Missing Firebase config: ${key}. Check .env.local`)
}

// HMR re-runs this module; reuse the existing app instead of initializing twice
const app = getApps()[0] ?? initializeApp(firebaseConfig)

export const auth = getAuth(app)
auth.languageCode = 'vi' // Google sign-in popup shown in Vietnamese

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

function createDb(): Firestore {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  } catch {
    // initializeFirestore can only be called once per app; on HMR fall back to the existing instance
    return getFirestore(app)
  }
}

export const db = createDb()

// Local emulators instead of the real project: `npm run emulators`, then `npm run dev:emu`
// (loads .env.emulator: demo-* project id + VITE_USE_EMULATORS=true, so nothing reaches production).
if (env.VITE_USE_EMULATORS === 'true' && !(globalThis as { __dripEmulators?: boolean }).__dripEmulators) {
  ;(globalThis as { __dripEmulators?: boolean }).__dripEmulators = true // connect only once across HMR
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
