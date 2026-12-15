import { useEffect, useState } from 'react'
import { endOfStudyDay, studyDayKey } from '../../domain/dates'

/** Current study day key; re-renders when the day rolls over (04:00), so day-bound queries resubscribe. */
export function useStudyDay(): string {
  const [dayKey, setDayKey] = useState(() => studyDayKey(new Date()))

  useEffect(() => {
    const msLeft = endOfStudyDay(new Date()).getTime() - Date.now()
    // +1s margin so studyDayKey() is already on the new day when the timer fires
    const timer = setTimeout(() => setDayKey(studyDayKey(new Date())), msLeft + 1000)
    return () => clearTimeout(timer)
  }, [dayKey])

  return dayKey
}
