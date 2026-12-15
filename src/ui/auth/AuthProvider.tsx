import { useEffect, useState, type ReactNode } from 'react'
import { watchUser } from '../../data/authService'
import { AuthContext, type AuthState } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(
    () => watchUser((user) => setState(user ? { status: 'signedIn', user } : { status: 'signedOut' })),
    [],
  )

  return <AuthContext value={state}>{children}</AuthContext>
}
