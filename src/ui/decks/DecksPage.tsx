import { ChevronRight, Folder as FolderIcon, FolderPlus, Import, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useDecks, useFolders } from '../data/hooks'
import { btn } from '../shared/classes'
import { EmptyState, ErrorState, ListSkeleton } from '../shared/states'
import { DeckFormDialog } from './DeckFormDialog'
import { DeckRow } from './DeckRow'
import { FolderFormDialog } from './FolderFormDialog'
import { ImportCardsDialog } from './ImportCardsDialog'
import { ROW, useDueByDeck } from './rowUtils'

export function DecksPage() {
  const decks = useDecks()
  const folders = useFolders()
  const dueByDeck = useDueByDeck()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'deck' | 'folder' | 'import' | null>(null)

  const folderList = useMemo(() => (folders.status === 'ready' ? folders.data : []), [folders])
  const allDecks = useMemo(() => (decks.status === 'ready' ? decks.data : []), [decks])
  const deckList = useMemo(() => allDecks.filter((d) => !d.archived), [allDecks])
  const archived = useMemo(() => allDecks.filter((d) => d.archived), [allDecks])
  // A deck whose folder no longer exists (restore, interrupted delete) is shown as unfiled
  const unfiled = useMemo(() => {
    const ids = new Set(folderList.map((f) => f.id))
    return deckList.filter((d) => !d.folderId || (folders.status !== 'loading' && !ids.has(d.folderId)))
  }, [deckList, folderList, folders.status])
  const perFolder = useMemo(() => {
    const map = new Map<string, { decks: number; due: number }>()
    for (const d of deckList) {
      if (!d.folderId) continue
      const entry = map.get(d.folderId) ?? { decks: 0, due: 0 }
      entry.decks++
      entry.due += dueByDeck.get(d.id) ?? 0
      map.set(d.folderId, entry)
    }
    return map
  }, [deckList, dueByDeck])

  const loading = decks.status === 'loading'
  const failed = decks.status === 'error' // a failing folders listener (rules not deployed yet) just hides folders
  const empty = !loading && !failed && allDecks.length === 0 && folderList.length === 0

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] md:p-0">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-3xl font-extrabold">Decks</h1>
        <button
          type="button"
          className="flex size-12 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100"
          aria-label="Import deck"
          title="Import deck"
          onClick={() => setDialog('import')}
        >
          <Import size={26} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="flex size-12 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100"
          aria-label="New folder" title="New folder"
          onClick={() => setDialog('folder')}
        >
          <FolderPlus size={24} aria-hidden="true" />
        </button>
        <button className={btn.primary} onClick={() => setDialog('deck')}>
          <Plus size={20} aria-hidden="true" /> New
        </button>
      </header>

      {loading && <ListSkeleton />}
      {failed && <ErrorState message="Could not load decks." />}
      {empty && <EmptyState title="No decks yet" />}

      {folderList.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-1 text-xs font-extrabold uppercase tracking-wide text-ink-soft">Folders</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {folderList.map((folder) => {
              const info = perFolder.get(folder.id) ?? { decks: 0, due: 0 }
              return (
                <li key={folder.id}>
                  <Link to={`/decks/folder/${folder.id}`} className={ROW}>
                    <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-link">
                      <FolderIcon size={24} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-extrabold">{folder.name}</p>
                      <p className="mt-0.5 text-sm text-ink-soft">
                        {info.decks} {info.decks === 1 ? 'deck' : 'decks'}
                        {info.due > 0 && ` · ${info.due} due`}
                      </p>
                    </div>
                    <ChevronRight className="shrink-0 text-ink-soft" size={22} aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {unfiled.length > 0 && (
        <section className="space-y-3">
          {folderList.length > 0 && <h2 className="px-1 text-xs font-extrabold uppercase tracking-wide text-ink-soft">Decks</h2>}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unfiled.map((deck) => (
              <li key={deck.id}>
                <DeckRow deck={deck} dueCount={dueByDeck.get(deck.id) ?? 0} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {archived.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-1 text-xs font-extrabold uppercase tracking-wide text-ink-soft">Archived</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {archived.map((deck) => (
              <li key={deck.id} className="opacity-70">
                <DeckRow deck={deck} dueCount={0} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <DeckFormDialog
        open={dialog === 'deck'}
        onClose={() => setDialog(null)}
        defaultColor={(deckList.length % 7) + 1}
        onCreated={(id) => navigate(`/decks/${id}`)}
      />
      <ImportCardsDialog
        open={dialog === 'import'}
        onClose={() => setDialog(null)}
        target={{ kind: 'new', color: (deckList.length % 7) + 1 }}
        onOpenDeck={(id) => navigate(`/decks/${id}`)}
      />
      <FolderFormDialog open={dialog === 'folder'} onClose={() => setDialog(null)} onCreated={(id) => navigate(`/decks/folder/${id}`)} />
    </div>
  )
}
