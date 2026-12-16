import { ArrowLeft, MoreVertical, Pencil, Plus, Search, Share, Trash2, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { fetchDeckCards } from '../../data/cards'
import { deleteDeck } from '../../data/decks'
import { cardsToCsv } from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDeckCards, useDecks } from '../data/hooks'
import { btn } from '../shared/classes'
import { Dialog } from '../shared/Dialog'
import { ErrorState, ListSkeleton } from '../shared/states'
import { useIsMobile } from '../shared/useIsMobile'
import { downloadText, safeFileName } from '../shared/download'
import { AddCardForm } from './AddCardForm'
import { CardTable } from './CardTable'
import { DeckFormDialog } from './DeckFormDialog'
import { DeckSummary, type StatusCounts } from './DeckSummary'
import { ImportCsvDialog } from './ImportCsvDialog'
import { cardStatus } from '../../domain/cardFilter'

/** Listener limit for the card browser. Above this the table shows the newest cards only. */
export const DECK_CARDS_LIMIT = 2000

export function DeckPage() {
  const { deckId } = useParams()
  const decks = useDecks()

  if (decks.status === 'loading') return <div className="p-5"><ListSkeleton rows={2} /></div>
  if (decks.status === 'error') return <div className="p-5"><ErrorState message="Không tải được deck." /></div>

  const deck = decks.data.find((d) => d.id === deckId)
  if (!deck) {
    return (
      <div className="space-y-3 p-6">
        <p>Không tìm thấy deck này, có thể đã bị xóa.</p>
        <Link to="/decks" className="font-medium text-link underline">
          Về danh sách deck
        </Link>
      </div>
    )
  }
  // key: reset all local state (filters, editors) when switching deck
  return <DeckView key={deck.id} deck={deck} decks={decks.data} />
}

const ICON_BTN = 'flex size-12 shrink-0 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100 disabled:opacity-40'

type DialogName = 'menu' | 'add' | 'edit' | 'import' | 'delete' | null

function DeckView({ deck, decks }: { deck: Deck; decks: Deck[] }) {
  const { uid } = useUser()
  const navigate = useNavigate()
  const cards = useDeckCards(deck.id, DECK_CARDS_LIMIT)
  const [dialog, setDialog] = useState<DialogName>(null)
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const loaded = cards.status === 'ready' ? cards.data : []
  // Phones: the card list comes first and adding a card opens a sheet from the FAB. Wider screens keep the form inline.
  const isMobile = useIsMobile()
  const [searchOpen, setSearchOpen] = useState(false)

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
    <div className="mx-auto max-w-7xl pb-28 md:p-0">
      {/* App bar: back on the left, search / export / more on the right */}
      <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-card px-2 pt-[env(safe-area-inset-top)] md:static md:rounded-2xl md:border-0">
        <Link to="/decks" className={ICON_BTN} aria-label="Về danh sách bộ thẻ">
          <ArrowLeft size={26} aria-hidden="true" />
        </Link>
        <span className="mr-auto" />
        <button type="button" className={ICON_BTN} aria-label="Tìm thẻ" aria-pressed={searchOpen} onClick={() => setSearchOpen((v) => !v)}>
          <Search size={24} aria-hidden="true" />
        </button>
        <button type="button" className={ICON_BTN} aria-label="Xuất CSV" disabled={busy !== null} onClick={() => void exportCsv()}>
          <Share size={24} aria-hidden="true" />
        </button>
        <button type="button" className={ICON_BTN} aria-label="Thêm tùy chọn" onClick={() => setDialog('menu')}>
          <MoreVertical size={24} aria-hidden="true" />
        </button>
      </header>

      <div className="space-y-6 px-4 pt-5 md:px-0">
        <h1 className="text-3xl leading-tight font-bold break-words">{deck.name}</h1>

        {error && <p role="alert" className="rounded-2xl bg-again/10 px-4 py-3 text-again">{error}</p>}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 space-y-6">
            <DeckSummary deck={deck} counts={counts} />
            {cards.status === 'loading' && <ListSkeleton rows={3} />}
            {cards.status === 'error' && <ErrorState message="Không tải được thẻ." />}
            {cards.status === 'ready' && counts && (
              <>
                {loaded.length >= DECK_CARDS_LIMIT && <p className="text-sm text-ink-soft">Chỉ hiện {DECK_CARDS_LIMIT} thẻ mới nhất.</p>}
                <CardTable cards={loaded} decks={decks} counts={counts} searchOpen={searchOpen} onCloseSearch={() => setSearchOpen(false)} />
              </>
            )}
          </div>
          {!isMobile && <AddCardForm deck={deck} existing={loaded} />}
        </div>
      </div>

      <Dialog open={dialog === 'menu'} onClose={() => setDialog(null)} title={deck.name}>
        <ul className="-mx-2 space-y-1">
          {[
            { icon: Upload, label: 'Nhập CSV', run: () => setDialog('import'), danger: false },
            { icon: Pencil, label: 'Sửa bộ thẻ', run: () => setDialog('edit'), danger: false },
            { icon: Trash2, label: 'Xóa bộ thẻ', run: () => setDialog('delete'), danger: true },
          ].map((item) => (
            <li key={item.label}>
              <button type="button" onClick={item.run} className={`flex min-h-14 w-full items-center gap-4 rounded-2xl px-4 text-left text-base font-medium hover:bg-brand-50 active:bg-brand-100 ${item.danger ? 'text-again' : ''}`}>
                <item.icon size={22} aria-hidden="true" /> {item.label}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
      {isMobile && (
        <>
          <button
            type="button"
            onClick={() => setDialog('add')}
            className="fixed right-5 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 flex size-14 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-lg shadow-brand-700/30 active:bg-brand-800"
            aria-label="Thêm thẻ"
          >
            <Plus size={28} aria-hidden="true" />
          </button>
          <Dialog open={dialog === 'add'} onClose={() => setDialog(null)} title="Thêm thẻ">
            <AddCardForm deck={deck} existing={loaded} inSheet />
          </Dialog>
        </>
      )}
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
