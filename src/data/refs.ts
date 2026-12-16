import { collection, doc } from 'firebase/firestore'
import { cardConverter, deckConverter, folderConverter, reviewLogConverter } from './converters'
import { db } from './firebase'

// Everything a user owns lives under users/{uid}. Keep collection names here only.
export const decksCol = (uid: string) => collection(db, 'users', uid, 'decks').withConverter(deckConverter)
export const foldersCol = (uid: string) => collection(db, 'users', uid, 'folders').withConverter(folderConverter)
export const cardsCol = (uid: string) => collection(db, 'users', uid, 'cards').withConverter(cardConverter)
export const reviewsCol = (uid: string) => collection(db, 'users', uid, 'reviews').withConverter(reviewLogConverter)
export const dailyCol = (uid: string) => collection(db, 'users', uid, 'daily')

// Raw (converter-less) refs for partial updates
export const deckDoc = (uid: string, deckId: string) => doc(db, 'users', uid, 'decks', deckId)
export const folderDoc = (uid: string, folderId: string) => doc(db, 'users', uid, 'folders', folderId)
export const cardDoc = (uid: string, cardId: string) => doc(db, 'users', uid, 'cards', cardId)

/** One counter doc per (study day, deck): users/{uid}/daily/{YYYY-MM-DD}_{deckId}. */
export const dailyDocId = (dayKey: string, deckId: string) => `${dayKey}_${deckId}`
export const dailyDoc = (uid: string, dayKey: string, deckId: string) =>
  doc(db, 'users', uid, 'daily', dailyDocId(dayKey, deckId))

export const settingsDoc = (uid: string) => doc(db, 'users', uid, 'meta', 'settings')
export const devicesCol = (uid: string) => collection(db, 'users', uid, 'devices')
export const deviceDoc = (uid: string, token: string) => doc(db, 'users', uid, 'devices', token)
