import type { KeyboardEvent, Ref } from 'react'
import { CardMarkdown } from '../shared/CardMarkdown'
import { input, label } from '../shared/classes'

export interface CardFieldValues {
  front: string
  back: string
  tags: string
}

interface Props {
  idPrefix: string
  values: CardFieldValues
  onChange: (values: CardFieldValues) => void
  /** Ctrl/Cmd+Enter */
  onSubmit: () => void
  /** Esc */
  onCancel?: () => void
  preview: boolean
  frontRef?: Ref<HTMLTextAreaElement>
  frontHint?: string | null
}

/** Front/back/tags inputs with an optional live markdown preview. Shared by the add form and the inline editor. */
export function CardFields({ idPrefix, values, onChange, onSubmit, onCancel, preview, frontRef, frontHint }: Props) {
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      onSubmit()
    } else if (e.key === 'Escape' && onCancel) {
      e.preventDefault()
      onCancel()
    }
  }

  const area = `${input} min-h-24 resize-y font-mono text-sm leading-relaxed`

  return (
    <div className="space-y-3" onKeyDown={onKeyDown}>
      <div>
        <label className={label} htmlFor={`${idPrefix}-front`}>
          Mặt trước
        </label>
        <textarea
          id={`${idPrefix}-front`}
          ref={frontRef}
          className={area}
          rows={3}
          value={values.front}
          onChange={(e) => onChange({ ...values, front: e.target.value })}
        />
        {frontHint && <p className="mt-1 text-sm text-hard">{frontHint}</p>}
        {preview && values.front.trim() && <PreviewBox text={values.front} />}
      </div>
      <div>
        <label className={label} htmlFor={`${idPrefix}-back`}>
          Mặt sau
        </label>
        <textarea
          id={`${idPrefix}-back`}
          className={area}
          rows={5}
          value={values.back}
          onChange={(e) => onChange({ ...values, back: e.target.value })}
        />
        {preview && values.back.trim() && <PreviewBox text={values.back} />}
      </div>
      <div>
        <label className={label} htmlFor={`${idPrefix}-tags`}>
          Tag <span className="font-normal">(cách nhau bằng dấu cách hoặc dấu phẩy)</span>
        </label>
        <input
          id={`${idPrefix}-tags`}
          className={input}
          value={values.tags}
          onChange={(e) => onChange({ ...values, tags: e.target.value })}
        />
      </div>
    </div>
  )
}

function PreviewBox({ text }: { text: string }) {
  return (
    <div className="mt-2 rounded-xl border border-dashed border-brand-200 bg-surface px-4 py-3">
      <CardMarkdown text={text} />
    </div>
  )
}
