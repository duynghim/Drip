import { createContext } from 'react'
import type { AppUser } from '../../data/authService'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: AppUser }

export const AuthContext = createContext<AuthState | null>(null)
