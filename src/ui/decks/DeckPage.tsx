import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { fetchDeckCards } from '../../data/cards'
import { deleteDeck } from '../../data/decks'
import { cardsToCsv } from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDeckCards, useDecks } from '../data/hooks'
import { btn } from '../shared/classes'
import { DECK_COLORS, type DeckColor } from '../shared/deckColors'
import { Dialog } from '../shared/Dialog'
import { downloadText, safeFileName } from '../shared/download'
import { AddCardForm } from './AddCardForm'
import { CardTable } from './CardTable'
import { DeckFormDialog } from './DeckFormDialog'
import { ImportCsvDialog } from './ImportCsvDialog'

/** Listener limit for the card browser. Above this the table shows the newest cards only. */
export const DECK_CARDS_LIMIT = 2000

export function DeckPage() {
  const { deckId } = useParams()
  const decks = useDecks()

  if (decks.status === 'loading') return <p className="p-6 text-ink-soft">Đang tải…</p>
  if (decks.status === 'error') return <p className="p-6 text-again">Không tải được deck.</p>

  const deck = decks.data.find((d) => d.id === deckId)
  if (!deck) {
    return (
      <div className="space-y-3 p-6">
        <p>Không tìm thấy deck này, có thể đã bị xóa.</p>
        <Link to="/decks" className="font-medium text-brand-700 underline">
          Về danh sách deck
        </Link>
      </div>
    )
  }
  // key: reset all local state (filters, editors) when switching deck
  return <DeckView key={deck.id} deck={deck} decks={decks.data} />
}

type DialogName = 'edit' | 'import' | 'delete' | null

function DeckView({ deck, decks }: { deck: Deck; decks: Deck[] }) {
  const { uid } = useUser()
  const navigate = useNavigate()
  const cards = useDeckCards(deck.id, DECK_CARDS_LIMIT)
  const [dialog, setDialog] = useState<DialogName>(null)
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const color = DECK_COLORS[deck.color as DeckColor] ?? DECK_COLORS[1]
  const loaded = cards.status === 'ready' ? cards.data : []

  async function exportCsv() {
    setBusy('export')
    setError(null)
    try {
      // Fresh full read: the table listener is capped and newest-first
      const all = await fetchDeckCards(uid, deck.id)
      await downloadText(cardsToCsv(all), `${safeFileName(deck.name)}.csv`)
    } catch (e) {
      console.error('[deck] export failed', e)
      setError('Xuất CSV thất bại, thử lại sau.')
    } finally {
      setBusy(null)
    }
  }

  async function removeDeck() {
    setBusy('delete')
    setError(null)
    try {
      await deleteDeck(uid, deck.id)
      navigate('/decks', { replace: true })
    } catch (e) {
      console.error('[deck] delete failed', e)
      setError('Xóa deck thất bại (cần có mạng). Thử lại sau.')
      setBusy(null)
      setDialog(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 md:p-0">
      <header className="flex flex-wrap items-center gap-3">
        <Link to="/decks" className={btn.ghost} aria-label="Về danh sách deck">
          ←
        </Link>
        <span className={`size-4 shrink-0 rounded-full ${color.bg}`} />
        <div className="mr-auto min-w-0">
          <h1 className="truncate text-2xl font-bold">{deck.name}</h1>
          <p className="text-sm text-ink-soft">
            {cards.status === 'ready' ? `${loaded.length} thẻ` : '…'} · {deck.newPerDay} thẻ mới/ngày
          </p>
        </div>
        <button className={btn.secondary} onClick={() => setDialog('import')}>
          Nhập CSV
        </button>
        <button className={btn.secondary} onClick={() => void exportCsv()} disabled={busy !== null}>
          {busy === 'export' ? 'Đang xuất…' : 'Xuất CSV'}
        </button>
        <button className={btn.ghost} onClick={() => setDialog('edit')}>
          Sửa
        </button>
        <button className={btn.danger} onClick={() => setDialog('delete')}>
          Xóa
        </button>
      </header>

      {error && <p className="rounded-btn bg-again/10 px-4 py-3 text-again">{error}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <AddCardForm deck={deck} existing={loaded} />
        <section className="min-w-0">
          {cards.status === 'loading' && <p className="text-ink-soft">Đang tải thẻ…</p>}
          {cards.status === 'error' && <p className="text-again">Không tải được thẻ.</p>}
          {cards.status === 'ready' && (
            <>
              {loaded.length >= DECK_CARDS_LIMIT && (
                <p className="mb-3 text-sm text-ink-soft">
                  Deck lớn: bảng chỉ hiện {DECK_CARDS_LIMIT} thẻ mới nhất. Xuất CSV vẫn lấy đủ.
                </p>
              )}
              <CardTable cards={loaded} decks={decks} />
            </>
          )}
        </section>
      </div>

      <DeckFormDialog open={dialog === 'edit'} onClose={() => setDialog(null)} deck={deck} />
      <ImportCsvDialog open={dialog === 'import'} onClose={() => setDialog(null)} deck={deck} />
      <Dialog open={dialog === 'delete'} onClose={() => busy !== 'delete' && setDialog(null)} title="Xóa deck?">
        <p className="text-ink-soft">
          Xóa <b className="text-ink">{deck.name}</b> cùng toàn bộ thẻ, lịch sử ôn và thống kê của deck. Không hoàn tác
          được.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button className={btn.ghost} onClick={() => setDialog(null)} disabled={busy === 'delete'}>
            Hủy
          </button>
          <button className={btn.dangerSolid} onClick={() => void removeDeck()} disabled={busy === 'delete'}>
            {busy === 'delete' ? 'Đang xóa…' : 'Xóa deck'}
          </button>
        </div>
      </Dialog>
    </div>
  )
}
