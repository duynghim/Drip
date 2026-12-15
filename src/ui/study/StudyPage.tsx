import { Suspense } from 'react'
import { Link, useParams } from 'react-router'
import { useDecks } from '../data/hooks'
import { btn } from '../shared/classes'
import { StudySession } from './StudySession'

/** Route /study/:deckId */
export function StudyPage() {
  const { deckId } = useParams()
  const decks = useDecks()

  if (decks.status === 'loading') return <Centered>Đang tải…</Centered>
  if (decks.status === 'error') return <Centered>Không tải được deck. Thử tải lại trang.</Centered>

  const deck = decks.data.find((d) => d.id === deckId)
  if (!deck) {
    return (
      <Centered>
        <p>Không tìm thấy deck này.</p>
        <Link to="/" className={`${btn.primary} mt-4 inline-block`}>
          Về trang chính
        </Link>
      </Centered>
    )
  }

  return (
    <Suspense fallback={<Centered>Đang tải…</Centered>}>
      <StudySession key={deck.id} deck={deck} />
    </Suspense>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center text-ink-soft">{children}</div>
}
