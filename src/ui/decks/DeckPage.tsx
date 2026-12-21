import { ArrowLeft, Download, MoreVertical, Plus, Search, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { fetchDeckCards } from '../../data/cards'
import { cardsToCsv } from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDeckCards, useDecks } from '../data/hooks'
import { Dialog } from '../shared/Dialog'
import { ErrorState, ListSkeleton } from '../shared/states'
import { useIsMobile } from '../shared/useIsMobile'
import { isNative } from '../../native/platform'
import { downloadText, safeFileName } from '../shared/download'
import { AddCardForm } from './AddCardForm'
import { CardTable } from './CardTable'
import { DeckSummary, type StatusCounts } from './DeckSummary'
import { cardStatus } from '../../domain/cardFilter'

/** Listener limit for the card browser. Above this the table shows the newest cards only. */
export const DECK_CARDS_LIMIT = 2000

export function DeckPage() {
  const { deckId } = useParams()
  const decks = useDecks()

  if (decks.status === 'loading')
    return (
      <div className="p-5">
        <ListSkeleton rows={2} />
      </div>
    )
  if (decks.status === 'error')
    return (
      <div className="p-5">
        <ErrorState message="Could not load the deck." />
      </div>
    )

  const deck = decks.data.find((d) => d.id === deckId)
  if (!deck) {
    return (
      <div className="space-y-3 p-6">
        <p>Deck not found.</p>
        <Link to="/decks" className="font-medium text-link underline">
          Back to decks
        </Link>
      </div>
    )
  }
  // key: reset all local state (filters, editors) when switching deck
  return <DeckView key={deck.id} deck={deck} decks={decks.data} />
}

const ICON_BTN = 'flex size-12 shrink-0 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100 disabled:opacity-40'

function DeckView({ deck, decks }: { deck: Deck; decks: Deck[] }) {
  const { uid } = useUser()
  const [params] = useSearchParams()
  const cards = useDeckCards(deck.id, DECK_CARDS_LIMIT)
  const [addOpen, setAddOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loaded = cards.status === 'ready' ? cards.data : []
  // Phones: the card list comes first and adding a card opens a sheet from the FAB. Wider screens keep the form inline.
  const isMobile = useIsMobile()
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const closeSearch = () => {
    setSearchOpen(false)
    setQuery('')
  }

  const counts = useMemo<StatusCounts | null>(() => {
    if (cards.status !== 'ready') return null
    const c = { notStudied: 0, learning: 0, mastered: 0 }
    for (const card of cards.data) {
      const s = cardStatus(card)
      if (s === 'new') c.notStudied++
      else if (s === 'review') c.mastered++
      else c.learning++ // learning + relearning
    }
    return c
  }, [cards])

  async function exportCsv() {
    setBusy(true)
    setError(null)
    try {
      // Fresh full read: the table listener is capped and newest-first
      const all = await fetchDeckCards(uid, deck.id)
      await downloadText(cardsToCsv(all), `${safeFileName(deck.name)}.csv`)
    } catch (e) {
      console.error('[deck] export failed', e)
      setError('CSV export failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl pb-28 md:p-0">
      {searchOpen ? (
        <header className="sticky top-0 z-10 flex items-center gap-2 bg-surface px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 md:static">
          <div className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full bg-card px-4 ring-2 ring-line focus-within:ring-2 focus-within:ring-brand-500">
            <Search size={22} className="shrink-0 text-ink-soft" aria-hidden="true" />
            <input
              type="search"
              autoFocus
              aria-label="Search cards"
              placeholder="Search cards"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
          <button type="button" onClick={closeSearch} className="h-12 shrink-0 rounded-full px-3 text-base font-medium text-link hover:bg-brand-50">
            Cancel
          </button>
        </header>
      ) : (
        /* App bar: back on the left, search / export / more on the right */
        <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-card/90 px-2 backdrop-blur pt-[env(safe-area-inset-top)] md:static md:rounded-2xl md:border-0">
          <Link to="/decks" className={ICON_BTN} aria-label="Back">
            <ArrowLeft size={26} aria-hidden="true" />
          </Link>
          <span className="mr-auto" />
          <button type="button" className={ICON_BTN} aria-label="Search" onClick={() => setSearchOpen(true)}>
            <Search size={24} aria-hidden="true" />
          </button>
          <button type="button" className={ICON_BTN} aria-label={isNative ? 'Share CSV' : 'Export CSV'} disabled={busy} onClick={() => void exportCsv()}>
            {isNative ? <Share2 size={24} aria-hidden="true" /> : <Download size={24} aria-hidden="true" />}
          </button>
          <Link to={`/decks/${deck.id}/settings`} className={ICON_BTN} aria-label="Deck settings">
            <MoreVertical size={24} aria-hidden="true" />
          </Link>
        </header>
      )}

      <div className={`space-y-6 px-4 md:px-0 ${searchOpen ? 'pt-2' : 'pt-5'}`}>
        {!searchOpen && <h1 className="text-3xl leading-tight font-bold break-words">{deck.name}</h1>}

        {error && (
          <p role="alert" className="rounded-2xl bg-again/10 px-4 py-3 text-again">
            {error}
          </p>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-6">
            {!searchOpen && <DeckSummary deck={deck} counts={counts} />}
            {cards.status === 'loading' && <ListSkeleton rows={3} />}
            {cards.status === 'error' && <ErrorState message="Could not load cards." />}
            {cards.status === 'ready' && counts && (
              <>
                {!searchOpen && loaded.length >= DECK_CARDS_LIMIT && <p className="text-sm text-ink-soft">Showing the newest {DECK_CARDS_LIMIT} cards.</p>}
                <CardTable cards={loaded} decks={decks} counts={counts} searchOpen={searchOpen} query={query} initialStatus={params.get('filter') === 'leech' ? 'leech' : 'all'} />
              </>
            )}
          </div>
          {!isMobile && !searchOpen && <AddCardForm deck={deck} existing={loaded} />}
        </div>
      </div>

      {isMobile && (
        <>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="fixed right-5 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 flex size-14 items-center justify-center rounded-full bg-coral text-white shadow-[0_10px_24px_rgb(255_90_102/0.35)] transition-transform active:scale-90 motion-reduce:transition-none"
            aria-label="Add card"
          >
            <Plus size={28} aria-hidden="true" />
          </button>
          <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Add card">
            <AddCardForm deck={deck} existing={loaded} inSheet />
          </Dialog>
        </>
      )}
    </div>
  )
}
