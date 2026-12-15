import { useMemo, useRef, useState } from 'react'
import { createCard } from '../../data/cards'
import { getScheduler } from '../../data/schedulerInstance'
import { dedupeKey, normalizeDraft, parseTags } from '../../domain/cardDraft'
import type { Card, Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn } from '../shared/classes'
import { CardFields, type CardFieldValues } from './CardFields'

const EMPTY: CardFieldValues = { front: '', back: '', tags: '' }

export function AddCardForm({ deck, existing }: { deck: Deck; existing: Card[] }) {
  const { uid } = useUser()
  const [values, setValues] = useState(EMPTY)
  const [preview, setPreview] = useState(true)
  const [added, setAdded] = useState(0)
  const [saving, setSaving] = useState(false)
  const frontRef = useRef<HTMLTextAreaElement>(null)

  const existingKeys = useMemo(() => new Set(existing.map((c) => dedupeKey(c.front))), [existing])
  const draft = normalizeDraft({ front: values.front, back: values.back, tags: parseTags(values.tags) })
  const duplicate = values.front.trim() !== '' && existingKeys.has(dedupeKey(values.front))

  async function save() {
    if (!draft || saving) return
    setSaving(true)
    try {
      const scheduler = await getScheduler()
      createCard(uid, scheduler, deck.id, draft) // local write is instant; not awaiting server sync
      // Keep tags: consecutive cards usually share them
      setValues((v) => ({ ...EMPTY, tags: v.tags }))
      setAdded((n) => n + 1)
      frontRef.current?.focus()
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-card bg-card p-5 shadow-sm xl:sticky xl:top-8">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="mr-auto text-lg font-bold">Thêm thẻ</h2>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={preview} onChange={(e) => setPreview(e.target.checked)} />
          Xem trước
        </label>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <CardFields
          idPrefix="add"
          values={values}
          onChange={setValues}
          onSubmit={() => void save()}
          preview={preview}
          frontRef={frontRef}
          frontHint={duplicate ? 'Deck đã có thẻ với mặt trước này.' : null}
        />
        <div className="mt-4 flex items-center gap-3">
          <button type="submit" className={btn.primary} disabled={!draft || saving}>
            Lưu thẻ
          </button>
          <span className="text-sm text-ink-soft">
            Ctrl+Enter để lưu và thêm tiếp{added > 0 ? ` · đã thêm ${added}` : ''}
          </span>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Hỗ trợ Markdown: **đậm**, *nghiêng*, `code`, khối ```java … ```, danh sách, bảng.
        </p>
      </form>
    </section>
  )
}
