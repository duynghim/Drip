import { useMemo, useRef, useState } from 'react'
import { createCard } from '../../data/cards'
import { getScheduler } from '../../data/schedulerInstance'
import { dedupeKey, normalizeDraft, parseTags } from '../../domain/cardDraft'
import type { Card, Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn } from '../shared/classes'
import { CardFields, type CardFieldValues } from './CardFields'

const EMPTY: CardFieldValues = { front: '', back: '', tags: '' }

/** `inSheet`: rendered inside a bottom sheet that already has the title and the card chrome. */
export function AddCardForm({ deck, existing, inSheet = false }: { deck: Deck; existing: Card[]; inSheet?: boolean }) {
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
    <section className={inSheet ? '' : 'rounded-sheet bg-card p-5 ring-1 ring-line xl:sticky xl:top-8'}>
      <div className={`flex items-center gap-3 ${inSheet ? '-mt-14 mb-2 justify-end' : 'mb-4'}`}>
        {!inSheet && <h2 className="mr-auto text-lg font-bold">Thêm thẻ</h2>}
        <label className="flex min-h-12 items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" className="size-5 accent-brand-700" checked={preview} onChange={(e) => setPreview(e.target.checked)} />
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
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className={btn.primary} disabled={!draft || saving}>
            Lưu thẻ
          </button>
          <span className="text-sm text-ink-soft">
            <span className="hidden sm:inline">Ctrl+Enter để lưu và thêm tiếp</span>
            {added > 0 ? <span className="sm:before:content-['_·_']">đã thêm {added}</span> : null}
          </span>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Hỗ trợ Markdown: **đậm**, *nghiêng*, `code`, khối ```java … ```, danh sách, bảng.
        </p>
      </form>
    </section>
  )
}
