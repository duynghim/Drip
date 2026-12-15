import { useEffect, useState } from 'react'

/** Current time, refreshed every `intervalMs`. Lets a waiting study screen notice when a learning card is due. */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
