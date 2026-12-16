import {
  Timestamp,
  type DocumentData,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import type { Card, Deck, Folder, FsrsCard, FsrsRevlog, ReviewLog } from '../domain/types'

// Firestore stores Timestamp, the domain uses Date. This file is the only place that converts.
// It must not import ./firebase so it stays testable without env config.

function toDate(value: unknown, field: string): Date {
  if (value instanceof Timestamp) return value.toDate()
  throw new Error(`Expected Timestamp at "${field}", got ${typeof value}`)
}

/** Shallow Date -> Timestamp for the ts-fsrs objects; we do not hand-pick their fields so upgrades keep working. */
function datesToTimestamps(obj: object): DocumentData {
  const out: DocumentData = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue // Firestore rejects undefined
    out[key] = value instanceof Date ? Timestamp.fromDate(value) : value
  }
  return out
}

function timestampsToDates(data: DocumentData): DocumentData {
  const out: DocumentData = {}
  for (const [key, value] of Object.entries(data)) out[key] = value instanceof Timestamp ? value.toDate() : value
  return out
}

export const fsrsCardToDoc = (fsrs: FsrsCard): DocumentData => datesToTimestamps(fsrs)
export const fsrsCardFromDoc = (data: DocumentData): FsrsCard => timestampsToDates(data) as FsrsCard
const fsrsRevlogToDoc = (revlog: FsrsRevlog): DocumentData => datesToTimestamps(revlog)
const fsrsRevlogFromDoc = (data: DocumentData): FsrsRevlog => timestampsToDates(data) as FsrsRevlog

// ---- Deck ----

export function deckToDoc(deck: Omit<Deck, 'id'>): DocumentData {
  return {
    name: deck.name,
    color: deck.color,
    ...(deck.icon ? { icon: deck.icon } : {}),
    ...(deck.folderId ? { folderId: deck.folderId } : {}),
    newPerDay: deck.newPerDay,
    ...(deck.archived ? { archived: true } : {}),
    createdAt: Timestamp.fromDate(deck.createdAt),
  }
}

export function deckFromDoc(id: string, d: DocumentData): Deck {
  return { id, name: d.name, color: d.color, ...(typeof d.icon === 'string' ? { icon: d.icon } : {}), ...(typeof d.folderId === 'string' ? { folderId: d.folderId } : {}), newPerDay: d.newPerDay, ...(d.archived === true ? { archived: true } : {}), createdAt: toDate(d.createdAt, 'createdAt') }
}

// ---- Folder ----

export function folderToDoc(folder: Omit<Folder, 'id'>): DocumentData {
  return { name: folder.name, createdAt: Timestamp.fromDate(folder.createdAt) }
}

export function folderFromDoc(id: string, d: DocumentData): Folder {
  return { id, name: d.name, createdAt: toDate(d.createdAt, 'createdAt') }
}

// ---- Card ----

export function cardToDoc(card: Omit<Card, 'id'>): DocumentData {
  return {
    deckId: card.deckId,
    front: card.front,
    back: card.back,
    tags: card.tags,
    createdAt: Timestamp.fromDate(card.createdAt),
    updatedAt: Timestamp.fromDate(card.updatedAt),
    fsrs: fsrsCardToDoc(card.fsrs),
  }
}

export function cardFromDoc(id: string, d: DocumentData): Card {
  return {
    id,
    deckId: d.deckId,
    front: d.front,
    back: d.back,
    tags: d.tags ?? [],
    createdAt: toDate(d.createdAt, 'createdAt'),
    updatedAt: toDate(d.updatedAt, 'updatedAt'),
    fsrs: fsrsCardFromDoc(d.fsrs),
  }
}

// ---- ReviewLog ----

export function reviewLogToDoc(log: Omit<ReviewLog, 'id'>): DocumentData {
  return {
    cardId: log.cardId,
    deckId: log.deckId,
    reviewedAt: Timestamp.fromDate(log.reviewedAt),
    durationMs: log.durationMs,
    fsrs: fsrsRevlogToDoc(log.fsrs),
  }
}

export function reviewLogFromDoc(id: string, d: DocumentData): ReviewLog {
  return {
    id,
    cardId: d.cardId,
    deckId: d.deckId,
    reviewedAt: toDate(d.reviewedAt, 'reviewedAt'),
    durationMs: d.durationMs,
    fsrs: fsrsRevlogFromDoc(d.fsrs),
  }
}

// ---- Converters for typed refs/queries ----
// Only used for reads and full-document set(). Partial updates go through raw refs with explicit fields.

function converter<T extends { id: string }>(
  toDoc: (model: Omit<T, 'id'>) => DocumentData,
  fromDoc: (id: string, data: DocumentData) => T,
): FirestoreDataConverter<T, DocumentData> {
  return {
    toFirestore: (model) => toDoc(model as T),
    fromFirestore: (snapshot: QueryDocumentSnapshot) => fromDoc(snapshot.id, snapshot.data()),
  }
}

export const deckConverter = converter<Deck>(deckToDoc, deckFromDoc)
export const folderConverter = converter<Folder>(folderToDoc, folderFromDoc)
export const cardConverter = converter<Card>(cardToDoc, cardFromDoc)
export const reviewLogConverter = converter<ReviewLog>(reviewLogToDoc, reviewLogFromDoc)
