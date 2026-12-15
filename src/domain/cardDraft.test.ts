import { describe, expect, it } from 'vitest'
import { dedupeKey, MAX_TEXT_LENGTH, parseTags, planImport } from './cardDraft'

describe('parseTags', () => {
  it('splits on commas and spaces, strips # and duplicates', () => {
    expect(parseTags(' java, oop  #core java;')).toEqual(['java', 'oop', 'core'])
    expect(parseTags('')).toEqual([])
  })
})

describe('planImport', () => {
  it('drops cards already in the deck and repeats within the input, ignoring case and spaces', () => {
    const plan = planImport(
      [
        { front: 'HashMap là gì?', back: 'a', tags: [] },
        { front: '  hashmap   LÀ gì? ', back: 'b', tags: [] },
        { front: 'Stream API', back: 'c', tags: [] },
        { front: 'Đã có', back: 'd', tags: [] },
      ],
      ['đã có'],
    )
    expect(plan.cards.map((c) => c.front)).toEqual(['HashMap là gì?', 'Stream API'])
    expect(plan.duplicates).toBe(2)
    expect(plan.invalid).toBe(0)
  })

  it('rejects empty sides and text over the rules limit, and trims the rest', () => {
    const plan = planImport(
      [
        { front: ' ', back: 'x', tags: [] },
        { front: 'q', back: '', tags: [] },
        { front: 'x'.repeat(MAX_TEXT_LENGTH + 1), back: 'x', tags: [] },
        { front: ' q ', back: ' a \n', tags: ['t', 't'] },
      ],
      [],
    )
    expect(plan.invalid).toBe(3)
    expect(plan.cards).toEqual([{ front: 'q', back: 'a', tags: ['t'] }])
  })

  it('normalizes composed and decomposed Vietnamese the same way', () => {
    expect(dedupeKey('Tiếng Việt')).toBe(dedupeKey('Tiếng Việt'.normalize('NFD')))
  })
})
