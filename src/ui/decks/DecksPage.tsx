import { ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAllDueCards, useDecks } from '../data/hooks'
import { btn } from '../shared/classes'
import { DeckBadge } from '../shared/DeckBadge'
import { EmptyState, ErrorState, ListSkeleton } from '../shared/states'
import { DeckFormDialog } from './DeckFormDialog'

export function DecksPage() {
  const decks = useDecks()
  const due = useAllDueCards()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  const dueByDeck = useMemo(() => {
    const counts = new Map<string, number>()
    if (due.status === 'ready') for (const card of due.data) counts.set(card.deckId, (counts.get(card.deckId) ?? 0) + 1)
    return counts
  }, [due])

  const deckCount = decks.status === 'ready' ? decks.data.length : 0

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] md:p-0">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-bold">Decks</h1>
        <button className={btn.primary} onClick={() => setCreating(true)}>
          <Plus size={20} aria-hidden="true" /> New
        </button>
      </header>

      {decks.status === 'loading' && <ListSkeleton />}
      {decks.status === 'error' && <ErrorState message="Could not load decks." />}
      {decks.status === 'ready' && decks.data.length === 0 && (
        <EmptyState title="No decks yet" />
      )}

      {decks.status === 'ready' && decks.data.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {decks.data.map((deck) => {
            const dueCount = dueByDeck.get(deck.id) ?? 0
            return (
              <li key={deck.id}>
                <Link
                  to={`/decks/${deck.id}`}
                  className="flex min-h-20 items-center gap-4 rounded-sheet bg-card p-4 shadow-sm shadow-brand-900/5 ring-1 ring-line transition active:scale-[0.98] motion-reduce:transition-none"
                >
                  <DeckBadge color={deck.color} icon={deck.icon} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold">{deck.name}</p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {dueCount > 0 ? `${dueCount} due` : 'Nothing due'}
                    </p>
                  </div>
                  <ChevronRight className="shrink-0 text-ink-soft" size={22} aria-hidden="true" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <DeckFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        defaultColor={(deckCount % 7) + 1}
        onCreated={(id) => navigate(`/decks/${id}`)}
      />
    </div>
  )
}
