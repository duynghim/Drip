import { ArrowLeft, Download, MoreHorizontal, Pencil, Play, Plus, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { fetchDeckCards } from '../../data/cards'
import { deleteDeck } from '../../data/decks'
import { cardsToCsv } from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { useDeckCards, useDecks } from '../data/hooks'
import { btn } from '../shared/classes'
import { DeckBadge } from '../shared/DeckBadge'
import { Dialog } from '../shared/Dialog'
import { ErrorState, ListSkeleton } from '../shared/states'
import { useIsMobile } from '../shared/useIsMobile'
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
    <div className="mx-auto max-w-7xl space-y-5 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-24 md:p-0">
      <header className="flex items-center gap-2">
        <Link to="/decks" className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-brand-50 active:bg-brand-100" aria-label="Về danh sách deck">
          <ArrowLeft size={24} aria-hidden="true" />
        </Link>
        <span className="hidden sm:block">
          <DeckBadge color={deck.color} />
        </span>
        <div className="mr-auto min-w-0 pl-1 sm:pl-0">
          <h1 className="truncate text-xl font-bold md:text-2xl">{deck.name}</h1>
          <p className="text-sm text-ink-soft">
            {cards.status === 'ready' ? `${loaded.length} thẻ` : '…'}
            <span className="hidden sm:inline"> · {deck.newPerDay} mới/ngày</span>
          </p>
        </div>
        <Link to={`/study/${deck.id}`} className={`${btn.primary} shrink-0`}>
          <Play size={18} fill="currentColor" aria-hidden="true" /> Ôn
        </Link>
        <button className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-brand-50 active:bg-brand-100 md:hidden" aria-label="Thêm tùy chọn" onClick={() => setDialog('menu')}>
          <MoreHorizontal size={24} aria-hidden="true" />
        </button>
        <div className="hidden items-center gap-1 md:flex">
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
        </div>
      </header>

      {error && <p role="alert" className="rounded-2xl bg-again/10 px-4 py-3 text-again">{error}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {!isMobile && <AddCardForm deck={deck} existing={loaded} />}
        <section className="min-w-0">
          {cards.status === 'loading' && <ListSkeleton rows={3} />}
          {cards.status === 'error' && <ErrorState message="Không tải được thẻ." />}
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

      <Dialog open={dialog === 'menu'} onClose={() => setDialog(null)} title={deck.name}>
        <ul className="-mx-2 space-y-1">
          {[
            { icon: Upload, label: 'Nhập CSV', run: () => setDialog('import'), danger: false },
            { icon: Download, label: 'Xuất CSV', run: () => { setDialog(null); void exportCsv() }, danger: false },
            { icon: Pencil, label: 'Sửa deck', run: () => setDialog('edit'), danger: false },
            { icon: Trash2, label: 'Xóa deck', run: () => setDialog('delete'), danger: true },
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
