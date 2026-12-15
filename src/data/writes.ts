/**
 * A pending local write. With the persistent cache, Firestore applies writes locally at once and onSnapshot
 * listeners see them immediately; `synced` only resolves when the server acknowledges, which never happens
 * while offline. So the UI should not await `synced` before moving on. Await it only where server
 * confirmation matters (e.g. a "saved" indicator).
 */
export interface PendingWrite<T = void> {
  value: T
  synced: Promise<void>
}

/** Attach a logger so a rejected write (usually a rules violation) never becomes an unhandled rejection. */
export function track<T>(value: T, commit: Promise<void>, label: string): PendingWrite<T> {
  commit.catch((error: unknown) => console.error(`[firestore] ${label} failed`, error))
  return { value, synced: commit }
}
