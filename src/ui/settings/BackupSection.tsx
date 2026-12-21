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
      setMessage(`Exported ${data.decks.length} decks, ${data.cards.length} cards, ${data.reviews.length} reviews.`)
    } catch (e) {
      console.error('[backup] export failed', e)
      setError('Backup export failed.')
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
      setError(e instanceof BackupError ? e.message : 'Could not read the file.')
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
      setError('Restore stopped halfway. Delete the restored decks, then try again.')
      setRestore({ phase: 'idle' })
    }
  }

  return (
    <section className="space-y-4 rounded-sheet bg-card/95 shadow-[var(--shadow-cloud)] p-5 ring-2 ring-line">
      <h2 className="text-lg font-semibold">Backup</h2>
      <p className="text-sm text-ink-soft">
        {last ? `Last: ${last.toLocaleDateString('en-GB')}` : 'Never backed up'}
      </p>
      <button type="button" className={btn.primary} disabled={busy} onClick={() => void exportAll()}>
        {busy ? 'Exporting…' : 'Export backup (JSON)'}
      </button>

      <div className="border-t border-brand-100 pt-4">
        <p className="mb-2 font-medium">Restore from file</p>
        {restore.phase === 'idle' && (
          // Custom button: the native file input prints its label and "no file chosen" in the device language
          <label className={`${btn.secondary} cursor-pointer focus-within:ring-2 focus-within:ring-brand-500`}>
            Choose file
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                void pickFile(e.target.files?.[0])
                e.target.value = '' // picking the same file again must fire onChange
              }}
            />
          </label>
        )}
        {restore.phase === 'ready' && (
          <div className="space-y-3">
            <p className="text-sm">
              {restore.data.decks.length} decks, {restore.data.cards.length} cards, {restore.data.reviews.length} reviews.
            </p>
            {restore.empty ? (
              <div className="flex gap-2">
                <button type="button" className={btn.primary} onClick={() => void runRestore(restore.data)}>
                  Restore
                </button>
                <button type="button" className={btn.ghost} onClick={() => setRestore({ phase: 'idle' })}>
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <p className="text-sm text-again">
                  Restore only works on an empty account.
                </p>
                <button type="button" className={btn.ghost} onClick={() => setRestore({ phase: 'idle' })}>
                  Close
                </button>
              </>
            )}
          </div>
        )}
        {restore.phase === 'running' && (
          <p className="text-sm text-ink-soft">
            Restoring… {restore.progress.done}/{restore.progress.total}
          </p>
        )}
        {restore.phase === 'done' && <p className="text-sm font-medium text-link">Restore complete.</p>}
      </div>

      {message && <p className="text-sm font-medium text-link">{message}</p>}
      {error && <p className="text-sm text-again">{error}</p>}
    </section>
  )
}
