import { useEffect, useMemo, useState } from 'react'
import { fetchDeckFronts, importCards } from '../../data/cards'
import { getScheduler } from '../../data/schedulerInstance'
import { planImport } from '../../domain/cardDraft'
import { columnCount, guessMapping, parseCsv, rowsToDrafts, type ColumnMapping, type CsvTable } from '../../domain/csv'
import type { Deck } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn, input, label } from '../shared/classes'
import { Dialog } from '../shared/Dialog'

export function ImportCsvDialog({ open, onClose, deck }: { open: boolean; onClose: () => void; deck: Deck }) {
  return (
    <Dialog open={open} onClose={onClose} title={`Nhập CSV vào "${deck.name}"`} wide>
      {open && <ImportCsv deck={deck} onDone={onClose} />}
    </Dialog>
  )
}

const DELIMITER_NAME: Record<string, string> = { ',': 'dấu phẩy', '\t': 'tab', ';': 'chấm phẩy', '|': 'gạch đứng' }
const PREVIEW_ROWS = 5

type Phase = { name: 'edit' } | { name: 'saving' } | { name: 'done'; count: number; synced: boolean } | { name: 'error' }

function ImportCsv({ deck, onDone }: { deck: Deck; onDone: () => void }) {
  const { uid } = useUser()
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [mapping, setMapping] = useState<ColumnMapping | null>(null)
  const [existing, setExisting] = useState<string[] | null>(null)
  const [phase, setPhase] = useState<Phase>({ name: 'edit' })

  // Fronts already in the deck, for duplicate detection (one read of the deck)
  useEffect(() => {
    let cancelled = false
    fetchDeckFronts(uid, deck.id)
      .then((fronts) => !cancelled && setExisting(fronts))
      .catch((e: unknown) => {
        console.error('[import] could not read existing cards', e)
        if (!cancelled) setExisting([])
      })
    return () => {
      cancelled = true
    }
  }, [uid, deck.id])

  const table: CsvTable | null = useMemo(() => (text.trim() ? parseCsv(text) : null), [text])
  const columns = table ? columnCount(table.rows) : 0
  const plan = useMemo(
    () => (table && mapping && existing ? planImport(rowsToDrafts(table.rows, mapping), existing) : null),
    [table, mapping, existing],
  )

  function load(newText: string) {
    setText(newText)
    setMapping(newText.trim() ? guessMapping(parseCsv(newText).rows) : null)
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    setFileName(file.name)
    load(await file.text()) // UTF-8; Google Sheets and Anki export UTF-8
  }

  async function runImport() {
    if (!plan || plan.cards.length === 0) return
    setPhase({ name: 'saving' })
    try {
      const scheduler = await getScheduler()
      const write = importCards(uid, scheduler, deck.id, plan.cards)
      setPhase({ name: 'done', count: write.value, synced: false })
      write.synced.then(
        () => setPhase({ name: 'done', count: write.value, synced: true }),
        () => setPhase({ name: 'error' }),
      )
    } catch (e) {
      console.error('[import] csv import failed', e)
      setPhase({ name: 'error' })
    }
  }

  if (phase.name === 'done' || phase.name === 'error') {
    return (
      <div className="space-y-4">
        {phase.name === 'done' ? (
          <p>
            Đã thêm <b>{phase.count}</b> thẻ vào deck.{' '}
            <span className="text-ink-soft">{phase.synced ? 'Đã đồng bộ lên cloud.' : 'Đang đồng bộ lên cloud…'}</span>
          </p>
        ) : (
          <p className="text-again">Có lỗi khi lưu, một phần thẻ có thể chưa được thêm. Xem console để biết chi tiết.</p>
        )}
        <div className="flex justify-end">
          <button className={btn.primary} onClick={onDone}>
            Xong
          </button>
        </div>
      </div>
    )
  }

  const headerNames = table && mapping?.hasHeader ? table.rows[0] : null
  const columnName = (i: number) => headerNames?.[i]?.trim() || `Cột ${i + 1}`
  const previewRows = table && mapping ? rowsToDrafts(table.rows, mapping).slice(0, PREVIEW_ROWS) : []

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className={label} htmlFor="csv-file">
          Chọn file .csv / .tsv, hoặc dán nội dung vào ô bên dưới
        </label>
        <input
          id="csv-file"
          type="file"
          accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
          onChange={(e) => void onFile(e.target.files?.[0])}
          className="block text-sm file:mr-3 file:rounded-btn file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700"
        />
        <textarea
          className={`${input} h-28 font-mono text-xs`}
          placeholder={'front,back\nHashMap là gì?,Bảng băm...'}
          value={text}
          onChange={(e) => {
            setFileName(null)
            load(e.target.value)
          }}
        />
        {fileName && <p className="text-sm text-ink-soft">File: {fileName}</p>}
      </div>

      {table && mapping && (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <ColumnSelect id="csv-front" text="Mặt trước" value={mapping.front} columns={columns} name={columnName}
              onChange={(v) => setMapping({ ...mapping, front: v ?? 0 })} />
            <ColumnSelect id="csv-back" text="Mặt sau" value={mapping.back} columns={columns} name={columnName}
              onChange={(v) => setMapping({ ...mapping, back: v ?? 0 })} />
            <ColumnSelect id="csv-tags" text="Tag" value={mapping.tags} columns={columns} name={columnName} optional
              onChange={(v) => setMapping({ ...mapping, tags: v })} />
            <label className="mb-2.5 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={mapping.hasHeader}
                onChange={(e) => setMapping({ ...mapping, hasHeader: e.target.checked })}
              />
              Dòng đầu là tiêu đề
            </label>
          </div>

          <p className="text-sm text-ink-soft">
            Phân cách: {DELIMITER_NAME[table.delimiter] ?? JSON.stringify(table.delimiter)} · {columns} cột
          </p>
          {table.errors.length > 0 && (
            <p className="text-sm text-hard">
              File có chỗ lỗi định dạng ({table.errors.length}), ví dụ: {table.errors[0]}
            </p>
          )}
          {columns < 2 && <p className="text-sm text-again">Cần ít nhất 2 cột (mặt trước, mặt sau).</p>}

          <div className="overflow-x-auto rounded-xl border border-brand-100">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="bg-surface text-ink-soft">
                <tr>
                  <th className="px-3 py-2 font-medium">Mặt trước</th>
                  <th className="px-3 py-2 font-medium">Mặt sau</th>
                  <th className="w-32 px-3 py-2 font-medium">Tag</th>
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, i) => (
                  <tr key={i} className="border-t border-brand-50 align-top">
                    <td className="whitespace-pre-wrap px-3 py-2 break-words">{row.front}</td>
                    <td className="whitespace-pre-wrap px-3 py-2 break-words text-ink-soft">{row.back}</td>
                    <td className="px-3 py-2 text-brand-600">{row.tags.join(' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-sm">
            {plan ? (
              <>
                Sẽ thêm <b>{plan.cards.length}</b> thẻ
                {plan.duplicates > 0 && <> · bỏ {plan.duplicates} thẻ trùng</>}
                {plan.invalid > 0 && <> · bỏ {plan.invalid} dòng thiếu mặt trước/sau hoặc quá dài</>}
              </>
            ) : (
              'Đang kiểm tra thẻ trùng…'
            )}
          </p>
        </>
      )}

      <div className="flex justify-end gap-2">
        <button className={btn.ghost} onClick={onDone}>
          Hủy
        </button>
        <button
          className={btn.primary}
          disabled={!plan || plan.cards.length === 0 || columns < 2 || phase.name === 'saving'}
          onClick={() => void runImport()}
        >
          {phase.name === 'saving' ? 'Đang nhập…' : `Nhập ${plan?.cards.length ?? 0} thẻ`}
        </button>
      </div>
    </div>
  )
}

function ColumnSelect(props: {
  id: string
  text: string
  value: number | null
  columns: number
  name: (i: number) => string
  optional?: boolean
  onChange: (value: number | null) => void
}) {
  return (
    <div className="w-44">
      <label className={label} htmlFor={props.id}>
        {props.text}
      </label>
      <select
        id={props.id}
        className={input}
        value={props.value ?? ''}
        onChange={(e) => props.onChange(e.target.value === '' ? null : Number(e.target.value))}
      >
        {props.optional && <option value="">Không có</option>}
        {Array.from({ length: props.columns }, (_, i) => (
          <option key={i} value={i}>
            {props.name(i)}
          </option>
        ))}
      </select>
    </div>
  )
}
