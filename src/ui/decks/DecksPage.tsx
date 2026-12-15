import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAllDueCards, useDecks } from '../data/hooks'
import { btn } from '../shared/classes'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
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
    <div className="mx-auto max-w-5xl space-y-6 p-6 md:p-0">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-bold">Bộ thẻ</h1>
        <button className={btn.primary} onClick={() => setCreating(true)}>
          + Deck mới
        </button>
      </header>

      {decks.status === 'loading' && <p className="text-ink-soft">Đang tải…</p>}
      {decks.status === 'error' && <p className="text-again">Không tải được danh sách deck. Thử tải lại trang.</p>}
      {decks.status === 'ready' && decks.data.length === 0 && (
        <div className="rounded-card bg-card p-8 text-center text-ink-soft">
          Chưa có deck nào. Tạo deck mới rồi thêm thẻ hoặc nhập CSV.
        </div>
      )}

      {decks.status === 'ready' && decks.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.data.map((deck) => {
            const color = DECK_COLORS[deck.color as DeckColor] ?? DECK_COLORS[1]
            const dueCount = dueByDeck.get(deck.id) ?? 0
            return (
              <li key={deck.id}>
                <Link
                  to={`/decks/${deck.id}`}
                  className={`block rounded-card p-5 text-white shadow-lg shadow-brand-700/10 transition hover:-translate-y-0.5 hover:shadow-xl ${color.bg}`}
                >
                  <p className="truncate text-lg font-bold">{deck.name}</p>
                  <p className="mt-6 text-sm text-white/85">
                    {dueCount > 0 ? `${dueCount} thẻ đến hạn` : 'Không có thẻ đến hạn'} · {deck.newPerDay} mới/ngày
                  </p>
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
