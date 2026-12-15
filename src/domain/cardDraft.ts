/** Card content before it becomes a Firestore document (add form, CSV row). */
export interface CardDraft {
  front: string
  back: string
  tags: string[]
}

// Must match firestore.rules (isCard)
export const MAX_TEXT_LENGTH = 20_000
export const MAX_TAGS = 50

/** "java, oop  #core" -> ['java', 'oop', 'core']. Commas or spaces separate tags, like Anki. */
export function parseTags(input: string): string[] {
  const tags = input
    .split(/[\s,;]+/)
    .map((t) => t.replace(/^#+/, '').trim())
    .filter((t) => t.length > 0)
  return [...new Set(tags)].slice(0, MAX_TAGS)
}

/** Trims text and drops drafts the rules would reject. Returns null for an invalid draft. */
export function normalizeDraft(draft: CardDraft): CardDraft | null {
  const front = draft.front.trim()
  const back = draft.back.trim()
  if (!front || !back) return null
  if (front.length > MAX_TEXT_LENGTH || back.length > MAX_TEXT_LENGTH) return null
  return { front, back, tags: [...new Set(draft.tags)].slice(0, MAX_TAGS) }
}

/** Duplicate check key: same front text ignoring case and whitespace (Anki dedupes on the first field too). */
export function dedupeKey(front: string): string {
  return front.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi')
}

export interface ImportPlan<T extends CardDraft = CardDraft> {
  cards: T[]
  duplicates: number // already in the deck or repeated in the input
  invalid: number // empty side or too long
}

/**
 * Normalizes drafts and drops invalid ones and duplicates (against `existingFronts` and within the input).
 */
export function planImport<T extends CardDraft>(drafts: Iterable<T>, existingFronts: Iterable<string>): ImportPlan<T> {
  const seen = new Set<string>()
  for (const front of existingFronts) seen.add(dedupeKey(front))

  const cards: T[] = []
  let duplicates = 0
  let invalid = 0
  for (const draft of drafts) {
    const clean = normalizeDraft(draft)
    if (!clean) {
      invalid++
      continue
    }
    const key = dedupeKey(clean.front)
    if (seen.has(key)) {
      duplicates++
      continue
    }
    seen.add(key)
    cards.push({ ...draft, ...clean })
  }
  return { cards, duplicates, invalid }
}
