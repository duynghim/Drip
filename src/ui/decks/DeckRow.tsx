import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Deck } from '../../domain/types'
import { ROW } from './rowUtils'
import { DeckBadge } from '../shared/DeckBadge'

export function DeckRow({ deck, dueCount }: { deck: Deck; dueCount: number }) {
  return (
    <Link to={`/decks/${deck.id}`} className={ROW}>
      <DeckBadge color={deck.color} icon={deck.icon} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-extrabold">{deck.name}</p>
        <p className="mt-0.5 text-sm text-ink-soft">{deck.archived ? 'Archived' : dueCount > 0 ? `${dueCount} due` : 'Nothing due'}</p>
      </div>
      <ChevronRight className="shrink-0 text-ink-soft" size={22} aria-hidden="true" />
    </Link>
  )
}
