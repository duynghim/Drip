import { useEffect, useRef, useState } from 'react'

export type Subscribe<T> = (onData: (data: T) => void, onError: (error: Error) => void) => () => void

export type SubscriptionState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; error: Error }

const LOADING = { status: 'loading' } as const

/**
 * Keeps one listener alive per `key`. Pass a key that changes whenever the query changes
 * (uid, deck id, study day...), or null to not subscribe. `subscribe` itself may be a new
 * function every render; only the key decides when to resubscribe.
 */
export function useSubscription<T>(key: string | null, subscribe: Subscribe<T>): SubscriptionState<T> {
  const [state, setState] = useState<{ key: string | null; value: SubscriptionState<T> }>({ key, value: LOADING })
  const subscribeRef = useRef(subscribe)

  useEffect(() => {
    subscribeRef.current = subscribe
  })

  useEffect(() => {
    if (key === null) return
    return subscribeRef.current(
      (data) => setState({ key, value: { status: 'ready', data } }),
      (error) => {
        console.error(`[firestore] listener ${key} failed`, error)
        setState({ key, value: { status: 'error', error } })
      },
    )
  }, [key])

  // Ignore a value left over from the previous key until the new listener delivers
  return state.key === key ? state.value : LOADING
}
