import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { startPush } from '../../native/push'
import { showToast } from '../shared/toast'
import { useUser } from './useAuth'

/** Renders nothing. Keeps push wiring alive while a user is signed in (no-op in the browser). */
export function PushRegistrar() {
  const { uid } = useUser()
  const navigate = useNavigate()

  useEffect(() => {
    let cleanup: (() => void) | undefined
    let cancelled = false
    startPush({ uid, navigate: (route) => void navigate(route), showToast })
      .then((stop) => (cancelled ? stop() : (cleanup = stop)))
      .catch((error: unknown) => console.warn('[push] start failed', error))
    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [uid, navigate])

  return null
}
