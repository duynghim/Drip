import { useState } from 'react'
import { isAccountEmpty, readAllData, restoreData, type RestoreProgress } from '../../data/backup'
import { BackupError, parseBackup, serializeBackup, type BackupData } from '../../domain/backup'
import { useUser } from '../auth/useAuth'
import { lastBackupAt, markBackupDone } from '../shared/backupReminder'
import { btn } from '../shared/classes'
import { downloadText } from '../shared/download'

type Restore =
  | { phase: 'idle' }
  | { phase: 'ready'; data: BackupData; empty: boolean }
  | { phase: 'running'; progress: RestoreProgress }
  | { phase: 'done' }

export function BackupSection() {
  const { uid } = useUser()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [restore, setRestore] = useState<Restore>({ phase: 'idle' })
  const [last, setLast] = useState(lastBackupAt)

  async function exportAll() {
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const now = new Date()
      const data = await readAllData(uid)
      const stamp = now.toISOString().slice(0, 10)
      await downloadText(serializeBackup(data, now), `drip-backup-${stamp}.json`, 'application/json')
      markBackupDone(now)
      setLast(now)
      setMessage(`Đã xuất ${data.decks.length} deck, ${data.cards.length} thẻ, ${data.reviews.length} lượt ôn.`)
    } catch (e) {
      console.error('[backup] export failed', e)
      setError('Xuất sao lưu thất bại, thử lại sau.')
    } finally {
      setBusy(false)
    }
  }

  async function pickFile(file: File | undefined) {
    if (!file) return
    setError(null)
    setMessage(null)
    try {
      const data = parseBackup(await file.text())
      setRestore({ phase: 'ready', data, empty: await isAccountEmpty(uid) })
    } catch (e) {
      setError(e instanceof BackupError ? e.message : 'Không đọc được file.')
      if (!(e instanceof BackupError)) console.error('[backup] read failed', e)
    }
  }

  async function runRestore(data: BackupData) {
    setRestore({ phase: 'running', progress: { done: 0, total: 1 } })
    try {
      await restoreData(uid, data, (progress) => setRestore({ phase: 'running', progress }))
      setRestore({ phase: 'done' })
    } catch (e) {
      console.error('[backup] restore failed', e)
      setError('Khôi phục dừng giữa chừng (mất mạng hoặc bị từ chối). Dữ liệu đã ghi vẫn còn; thử lại sau khi xoá deck vừa khôi phục.')
      setRestore({ phase: 'idle' })
    }
  }

  return (
    <section className="space-y-4 rounded-sheet bg-card p-5 ring-1 ring-line">
      <h2 className="text-lg font-bold">Sao lưu</h2>
      <p className="text-sm text-ink-soft">
        {last ? `Lần sao lưu gần nhất: ${last.toLocaleDateString('vi-VN')}.` : 'Chưa sao lưu lần nào.'} Nên xuất file mỗi tháng và cất ở chỗ khác.
      </p>
      <button type="button" className={btn.primary} disabled={busy} onClick={() => void exportAll()}>
        {busy ? 'Đang xuất…' : 'Xuất sao lưu (JSON)'}
      </button>

      <div className="border-t border-brand-100 pt-4">
        <p className="mb-2 font-medium">Khôi phục từ file</p>
        {restore.phase === 'idle' && (
          <input
            type="file"
            accept="application/json,.json"
            className="block w-full text-sm file:mr-3 file:rounded-btn file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-link"
            onChange={(e) => void pickFile(e.target.files?.[0])}
          />
        )}
        {restore.phase === 'ready' && (
          <div className="space-y-3">
            <p className="text-sm">
              File có {restore.data.decks.length} deck, {restore.data.cards.length} thẻ, {restore.data.reviews.length} lượt ôn.
            </p>
            {restore.empty ? (
              <div className="flex gap-2">
                <button type="button" className={btn.primary} onClick={() => void runRestore(restore.data)}>
                  Khôi phục
                </button>
                <button type="button" className={btn.ghost} onClick={() => setRestore({ phase: 'idle' })}>
                  Huỷ
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm text-again">
                  Tài khoản này đã có dữ liệu. Để không ghi đè nhầm, chỉ khôi phục được vào tài khoản trống (đăng nhập tài khoản Google khác, hoặc xoá hết deck trước).
                </p>
                <button type="button" className={btn.ghost} onClick={() => setRestore({ phase: 'idle' })}>
                  Đóng
                </button>
              </>
            )}
          </div>
        )}
        {restore.phase === 'running' && (
          <p className="text-sm text-ink-soft">
            Đang khôi phục… {restore.progress.done}/{restore.progress.total}. Giữ app mở và có mạng.
          </p>
        )}
        {restore.phase === 'done' && <p className="text-sm font-medium text-link">Khôi phục xong.</p>}
      </div>

      {message && <p className="text-sm font-medium text-link">{message}</p>}
      {error && <p className="text-sm text-again">{error}</p>}
    </section>
  )
}
