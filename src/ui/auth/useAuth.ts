import { use } from 'react'
import type { AppUser } from '../../data/authService'
import { AuthContext, type AuthState } from './authContext'

export function useAuth(): AuthState {
  const state = use(AuthContext)
  if (!state) throw new Error('useAuth must be used inside <AuthProvider>')
  return state
}

/** For screens behind the auth gate, where a user is guaranteed. */
export function useUser(): AppUser {
  const state = useAuth()
  if (state.status !== 'signedIn') throw new Error('useUser called without a signed-in user')
  return state.user
}
