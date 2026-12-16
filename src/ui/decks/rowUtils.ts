import { useMemo } from 'react'
import { useAllDueCards } from '../data/hooks'

export const ROW = 'flex min-h-20 items-center gap-4 rounded-sheet bg-card p-4 shadow-sm shadow-brand-900/5 ring-1 ring-line transition active:scale-[0.98] motion-reduce:transition-none'

/** Cards due today per deck id; empty until loaded. */
export function useDueByDeck(): Map<string, number> {
  const due = useAllDueCards()
  return useMemo(() => {
    const counts = new Map<string, number>()
    if (due.status === 'ready') for (const card of due.data) counts.set(card.deckId, (counts.get(card.deckId) ?? 0) + 1)
    return counts
  }, [due])
}
