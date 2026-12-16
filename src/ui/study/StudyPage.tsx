import { Suspense, useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { useDecks, useFolders } from '../data/hooks'
import { btn } from '../shared/classes'
import { StudySession } from './StudySession'

/** Route /study/:deckId */
export function StudyPage() {
  const { deckId } = useParams()
  const decks = useDecks()
  const deck = decks.status === 'ready' ? decks.data.find((d) => d.id === deckId) : undefined
  const list = useMemo(() => (deck ? [deck] : []), [deck])

  if (decks.status === 'loading') return <Centered>Loading…</Centered>
  if (decks.status === 'error') return <Centered>Could not load the deck.</Centered>
  if (!deck) return <NotFound what="Deck" />

  return (
    <Suspense fallback={<Centered>Loading…</Centered>}>
      <StudySession key={deck.id} decks={list} title={deck.name} color={deck.color} />
    </Suspense>
  )
}

/** Route /study/folder/:folderId: every deck of the folder in one session. */
export function StudyFolderPage() {
  const { folderId } = useParams()
  const decks = useDecks()
  const folders = useFolders()
  const folder = folders.status === 'ready' ? folders.data.find((f) => f.id === folderId) : undefined
  const inFolder = useMemo(
    () => (decks.status === 'ready' && folder ? decks.data.filter((d) => d.folderId === folder.id && !d.archived) : []),
    [decks, folder],
  )

  if (decks.status === 'loading' || folders.status === 'loading') return <Centered>Loading…</Centered>
  if (decks.status === 'error' || folders.status === 'error') return <Centered>Could not load the folder.</Centered>
  if (!folder) return <NotFound what="Folder" />

  return (
    <Suspense fallback={<Centered>Loading…</Centered>}>
      <StudySession key={folder.id} decks={inFolder} title={folder.name} color={1} />
    </Suspense>
  )
}

function NotFound({ what }: { what: string }) {
  return (
    <Centered>
      <p>{what} not found.</p>
      <Link to="/" className={`${btn.primary} mt-4 inline-block`}>
        Home
      </Link>
    </Centered>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center text-ink-soft">{children}</div>
}
