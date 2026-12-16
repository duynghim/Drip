import { useState } from 'react'
import { deleteCard, moveCard, resetLapses, updateCardContent } from '../../data/cards'
import { isLeech } from '../../domain/cardFilter'
import { normalizeDraft, parseTags } from '../../domain/cardDraft'
import type { Card, Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn, input, label } from '../shared/classes'
import { CardFields, type CardFieldValues } from './CardFields'

const sameTags = (a: string[], b: string[]) => a.length === b.length && a.every((t, i) => t === b[i])

/** Inline editor for one card in the table. Only content and deck change here; scheduling is untouched. */
export function CardEditor({ card, decks, onDone }: { card: Card; decks: Deck[]; onDone: () => void }) {
  const { uid } = useUser()
  const [values, setValues] = useState<CardFieldValues>({ front: card.front, back: card.back, tags: card.tags.join(' ') })
  const [deckId, setDeckId] = useState(card.deckId)
  const [preview, setPreview] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const leech = isLeech(card)
  const [clearLeech, setClearLeech] = useState(true)

  const draft = normalizeDraft({ front: values.front, back: values.back, tags: parseTags(values.tags) })

  function save() {
    if (!draft) return
    const patch: Partial<Pick<Card, 'front' | 'back' | 'tags'>> = {}
    if (draft.front !== card.front) patch.front = draft.front
    if (draft.back !== card.back) patch.back = draft.back
    if (!sameTags(draft.tags, card.tags)) patch.tags = draft.tags
    if (Object.keys(patch).length > 0) updateCardContent(uid, card.id, patch)
    if (leech && clearLeech) resetLapses(uid, card.id)
    if (deckId !== card.deckId) moveCard(uid, card.id, deckId)
    onDone()
  }

  function remove() {
    deleteCard(uid, card.id)
    onDone()
  }

  return (
    <div className="space-y-4 rounded-2xl bg-surface p-4">
      <CardFields
        idPrefix={`edit-${card.id}`}
        values={values}
        onChange={setValues}
        onSubmit={save}
        onCancel={onDone}
        preview={preview}
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-56">
          <label className={label} htmlFor={`edit-${card.id}-deck`}>
            Deck
          </label>
          <select id={`edit-${card.id}-deck`} className={input} value={deckId} onChange={(e) => setDeckId(e.target.value)}>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <label className="mb-2.5 flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} />
          Preview
        </label>
        {leech && (
          <label className="mb-2.5 flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={clearLeech} onChange={(e) => setClearLeech(e.target.checked)} />
            Clear leech flag ({card.fsrs.lapses} lapses)
          </label>
        )}
        <div className="ml-auto flex items-center gap-2">
          {confirmDelete ? (
            <>
              <span className="text-sm text-again">Delete this card?</span>
              <button type="button" className={btn.dangerSolid} onClick={remove}>
                Delete
              </button>
              <button type="button" className={btn.ghost} onClick={() => setConfirmDelete(false)}>
                Keep
              </button>
            </>
          ) : (
            <>
              <button type="button" className={btn.danger} onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
              <button type="button" className={btn.ghost} onClick={onDone}>
                Cancel
              </button>
              <button type="button" className={btn.primary} onClick={save} disabled={!draft}>
                Save
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
