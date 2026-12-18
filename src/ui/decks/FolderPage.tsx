import { ArrowLeft, MoreVertical, Pencil, Play, Plus, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteFolder } from '../../data/folders'
import type { Folder } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDecks, useFolders } from '../data/hooks'
import { btn } from '../shared/classes'
import { Dialog } from '../shared/Dialog'
import { EmptyState, ErrorState, ListSkeleton } from '../shared/states'
import { DeckFormDialog } from './DeckFormDialog'
import { ImportCardsDialog } from './ImportCardsDialog'
import { DeckRow } from './DeckRow'
import { FolderFormDialog } from './FolderFormDialog'
import { useDueByDeck } from './rowUtils'

const ICON_BTN = 'flex size-12 shrink-0 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100 disabled:opacity-40'

/** Route /decks/folder/:folderId */
export function FolderPage() {
  const { folderId } = useParams()
  const folders = useFolders()

  if (folders.status === 'loading')
    return (
      <div className="p-5">
        <ListSkeleton rows={2} />
      </div>
    )
  if (folders.status === 'error')
    return (
      <div className="p-5">
        <ErrorState message="Could not load the folder." />
      </div>
    )

  const folder = folders.data.find((f) => f.id === folderId)
  if (!folder) {
    return (
      <div className="space-y-3 p-6">
        <p>Folder not found.</p>
        <Link to="/decks" className="font-medium text-link underline">
          Back to decks
        </Link>
      </div>
    )
  }
  return <FolderView key={folder.id} folder={folder} />
}

type DialogName = 'menu' | 'rename' | 'delete' | 'newDeck' | 'import' | null

function FolderView({ folder }: { folder: Folder }) {
  const { uid } = useUser()
  const navigate = useNavigate()
  const decks = useDecks()
  const dueByDeck = useDueByDeck()
  const [dialog, setDialog] = useState<DialogName>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inFolder = useMemo(() => (decks.status === 'ready' ? decks.data.filter((d) => d.folderId === folder.id && !d.archived) : []), [decks, folder.id])
  const totalDue = inFolder.reduce((sum, d) => sum + (dueByDeck.get(d.id) ?? 0), 0)

  async function removeFolder() {
    setBusy(true)
    setError(null)
    try {
      await deleteFolder(uid, folder.id)
      navigate('/decks', { replace: true })
    } catch (e) {
      console.error('[folder] delete failed', e)
      setError('Delete failed (needs a connection).')
      setBusy(false)
      setDialog(null)
    }
  }

  return (
    <div className="mx-auto max-w-5xl pb-28 md:p-0">
      <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-card/90 px-2 backdrop-blur pt-[env(safe-area-inset-top)] md:static md:rounded-2xl md:border-0">
        <Link to="/decks" className={ICON_BTN} aria-label="Back">
          <ArrowLeft size={26} aria-hidden="true" />
        </Link>
        <span className="mr-auto" />
        <button type="button" className={ICON_BTN} aria-label="More" onClick={() => setDialog('menu')}>
          <MoreVertical size={24} aria-hidden="true" />
        </button>
      </header>

      <div className="space-y-5 px-4 pt-5 md:px-0">
        <h1 className="text-3xl leading-tight font-bold break-words">{folder.name}</h1>

        {error && (
          <p role="alert" className="rounded-2xl bg-again/10 px-4 py-3 text-again">
            {error}
          </p>
        )}

        {inFolder.length > 0 && (
          <Link to={`/study/folder/${folder.id}`} className={`${btn.primary} w-full`}>
            <Play size={18} fill="currentColor" aria-hidden="true" />
            {totalDue > 0 ? `Study all · ${totalDue} due` : 'Study all'}
          </Link>
        )}

        {decks.status === 'loading' && <ListSkeleton rows={2} />}
        {decks.status === 'error' && <ErrorState message="Could not load decks." />}
        {decks.status === 'ready' && inFolder.length === 0 && (
          <EmptyState title="No decks in this folder">
            <button className={`${btn.secondary} mt-2`} onClick={() => setDialog('newDeck')}>
              <Plus size={20} aria-hidden="true" /> New deck
            </button>
          </EmptyState>
        )}
        {inFolder.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {inFolder.map((deck) => (
              <li key={deck.id}>
                <DeckRow deck={deck} dueCount={dueByDeck.get(deck.id) ?? 0} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {inFolder.length > 0 && (
        <button
          type="button"
          onClick={() => setDialog('newDeck')}
          className="fixed right-5 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 flex size-14 items-center justify-center rounded-full bg-coral text-white shadow-[0_10px_24px_rgb(255_90_102/0.35)] transition-transform active:scale-90 motion-reduce:transition-none"
          aria-label="New deck"
        >
          <Plus size={28} aria-hidden="true" />
        </button>
      )}

      <Dialog open={dialog === 'menu'} onClose={() => setDialog(null)} title={folder.name}>
        <ul className="-mx-2 space-y-1">
          {[
            { icon: Upload, label: 'Import deck', run: () => setDialog('import'), danger: false },
            { icon: Pencil, label: 'Rename folder', run: () => setDialog('rename'), danger: false },
            { icon: Trash2, label: 'Delete folder', run: () => setDialog('delete'), danger: true },
          ].map((item) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={item.run}
                className={`flex min-h-14 w-full items-center gap-4 rounded-2xl px-4 text-left text-base font-medium hover:bg-brand-50 active:bg-brand-100 ${item.danger ? 'text-again' : ''}`}
              >
                <item.icon size={22} aria-hidden="true" /> {item.label}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
      <ImportCardsDialog
        open={dialog === 'import'}
        onClose={() => setDialog(null)}
        target={{ kind: 'new', folderId: folder.id, color: (inFolder.length % 7) + 1 }}
        onOpenDeck={(id) => navigate(`/decks/${id}`)}
      />
      <FolderFormDialog open={dialog === 'rename'} onClose={() => setDialog(null)} folder={folder} />
      <DeckFormDialog
        open={dialog === 'newDeck'}
        onClose={() => setDialog(null)}
        defaultColor={(inFolder.length % 7) + 1}
        defaultFolderId={folder.id}
        onCreated={(id) => navigate(`/decks/${id}`)}
      />
      <Dialog open={dialog === 'delete'} onClose={() => !busy && setDialog(null)} title="Delete folder?">
        <p className="text-ink-soft">
          <span className="font-semibold text-ink">{folder.name}</span> will be deleted. Its decks and cards are kept.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button className={btn.ghost} onClick={() => setDialog(null)} disabled={busy}>
            Cancel
          </button>
          <button className={btn.dangerSolid} onClick={() => void removeFolder()} disabled={busy}>
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </Dialog>
    </div>
  )
}
