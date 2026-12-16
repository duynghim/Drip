import { deleteField, doc, getDocs, onSnapshot, orderBy, query, setDoc, updateDoc, where, writeBatch, type Unsubscribe } from 'firebase/firestore'
import type { Folder } from '../domain/types'
import { db } from './firebase'
import { decksCol, deckDoc, folderDoc, foldersCol } from './refs'
import { track, type PendingWrite } from './writes'

export function watchFolders(uid: string, onData: (folders: Folder[]) => void, onError: (e: Error) => void): Unsubscribe {
  const q = query(foldersCol(uid), orderBy('createdAt'))
  return onSnapshot(q, (snap) => onData(snap.docs.map((d) => d.data())), onError)
}

/** Returns the new folder id right away; the folder shows up in watchFolders before the server confirms. */
export function createFolder(uid: string, name: string, now = new Date()): PendingWrite<string> {
  const ref = doc(foldersCol(uid))
  const folder: Folder = { id: ref.id, name, createdAt: now }
  return track(ref.id, setDoc(ref, folder), 'createFolder')
}

export function renameFolder(uid: string, folderId: string, name: string): PendingWrite {
  return track(undefined, updateDoc(folderDoc(uid, folderId), { name }), 'renameFolder')
}

// Firestore caps a batch at 500 writes
const BATCH_LIMIT = 500

/**
 * Deletes the folder only. Its decks (and their cards) are kept and move back to the top level.
 * The decks are released first and the folder doc goes last, so a half-finished delete can be retried.
 */
export async function deleteFolder(uid: string, folderId: string): Promise<void> {
  const decks = await getDocs(query(decksCol(uid), where('folderId', '==', folderId)))
  const refs = decks.docs.map((d) => deckDoc(uid, d.id))
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db)
    for (const ref of refs.slice(i, i + BATCH_LIMIT)) batch.update(ref, { folderId: deleteField() })
    await batch.commit()
  }
  const batch = writeBatch(db)
  batch.delete(folderDoc(uid, folderId))
  await batch.commit()
}
