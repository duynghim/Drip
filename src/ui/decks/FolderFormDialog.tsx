import { useState, type FormEvent } from 'react'
import { createFolder, renameFolder } from '../../data/folders'
import type { Folder } from '../../domain/types'
import { useUser } from '../auth/useAuth'
import { btn, input, label } from '../shared/classes'
import { Dialog } from '../shared/Dialog'

interface Props {
  open: boolean
  onClose: () => void
  /** Rename this folder; omit to create a new one. */
  folder?: Folder
  onCreated?: (folderId: string) => void
}

export function FolderFormDialog({ open, onClose, folder, onCreated }: Props) {
  return (
    <Dialog open={open} onClose={onClose} title={folder ? 'Rename folder' : 'New folder'}>
      {open && <FolderForm folder={folder} onDone={onClose} onCreated={onCreated} />}
    </Dialog>
  )
}

function FolderForm({ folder, onDone, onCreated }: { folder?: Folder; onDone: () => void; onCreated?: (id: string) => void }) {
  const { uid } = useUser()
  const [name, setName] = useState(folder?.name ?? '')
  const trimmed = name.trim()
  const valid = trimmed.length > 0 && trimmed.length <= 100

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    if (folder) renameFolder(uid, folder.id, trimmed)
    else onCreated?.(createFolder(uid, trimmed).value)
    onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className={label} htmlFor="folder-name">
          Name
        </label>
        <input id="folder-name" className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus required />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btn.ghost} onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className={btn.primary} disabled={!valid}>
          {folder ? 'Save' : 'Create'}
        </button>
      </div>
    </form>
  )
}
