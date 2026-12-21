import { describe, expect, it } from 'vitest'
import { cardsToCsv, deckNameFromFile, guessMapping, parseCsv, parseWithSeparator, rowsToDrafts } from './csv'

describe('parseCsv', () => {
  it('handles quotes, embedded newlines and a BOM', () => {
    const table = parseCsv('﻿front,back\n"Hỏi, có phẩy","Dòng 1\nDòng 2"\n\nq2,a2\n')
    expect(table.delimiter).toBe(',')
    expect(table.rows).toEqual([
      ['front', 'back'],
      ['Hỏi, có phẩy', 'Dòng 1\nDòng 2'],
      ['q2', 'a2'],
    ])
    expect(table.errors).toEqual([])
  })

  it('detects tab and semicolon delimiters (Google Sheets TSV, Excel in vi-VN)', () => {
    expect(parseCsv('a\tb\nc\td').delimiter).toBe('\t')
    expect(parseCsv('a;b\nc;d').delimiter).toBe(';')
  })
})

describe('guessMapping', () => {
  it('uses header names when present, in any order', () => {
    expect(guessMapping([['Tags', 'Back', 'Front']])).toEqual({ front: 2, back: 1, tags: 0, hasHeader: true })
    expect(guessMapping([['Câu hỏi', 'Trả lời']])).toEqual({ front: 0, back: 1, tags: null, hasHeader: true })
  })

  it('falls back to the first two columns without a header', () => {
    expect(guessMapping([['HashMap?', 'Bucket array']])).toEqual({ front: 0, back: 1, tags: null, hasHeader: false })
  })
})

describe('rowsToDrafts', () => {
  it('skips the header and reads tags', () => {
    const drafts = rowsToDrafts([['front', 'back', 'tags'], ['q', 'a', 'java oop'], ['q2']], {
      front: 0,
      back: 1,
      tags: 2,
      hasHeader: true,
    })
    expect(drafts).toEqual([
      { front: 'q', back: 'a', tags: ['java', 'oop'] },
      { front: 'q2', back: '', tags: [] },
    ])
  })
})

describe('cardsToCsv', () => {
  it('round-trips through parseCsv', () => {
    const cards = [
      { front: 'Có "ngoặc" và, phẩy', back: 'Dòng 1\nDòng 2' },
      { front: '=SUM(A1)', back: 'giữ nguyên' },
    ]
    const csv = cardsToCsv(cards)
    expect(csv.startsWith('﻿front,back')).toBe(true)
    expect(parseCsv(csv).rows).toEqual([['front', 'back'], ...cards.map((c) => [c.front, c.back])])
  })
})

describe('parseWithSeparator', () => {
  it('splits dash lines at the first " - " only', () => {
    const t = parseWithSeparator('cat - con mèo\n\nwell-known - nổi tiếng - phổ biến\nbroken line', 'dash')
    expect(t.rows).toEqual([['cat', 'con mèo'], ['well-known', 'nổi tiếng - phổ biến'], ['broken line']])
  })

  it('forces the chosen delimiter instead of detecting it', () => {
    expect(parseWithSeparator('a,b;c\nd,e;f', 'semicolon').rows).toEqual([['a,b', 'c'], ['d,e', 'f']])
    expect(parseWithSeparator('a\tb', 'tab').rows).toEqual([['a', 'b']])
  })
})

describe('parseWithSeparator auto', () => {
  it('picks dash lines when commas and quotes make the CSV reading ragged', () => {
    const text = 'Article: "She is ___ honest person." - an. Silent h, so "an".\nCompare: "good, better, best" - irregular, no -er.'
    const t = parseWithSeparator(text, 'auto')
    expect(t.delimiter).toBe(' - ')
    expect(t.rows[0]).toEqual(['Article: "She is ___ honest person."', 'an. Silent h, so "an".'])
  })
  it('keeps a clean CSV even when its text contains " - "', () => {
    const t = parseWithSeparator('a - b,c\nd - e,f', 'auto')
    expect(t.rows).toEqual([['a - b', 'c'], ['d - e', 'f']])
  })
})

describe('deckNameFromFile', () => {
  it('drops the extension and underscores', () => {
    expect(deckNameFromFile('vocab_unit_1.csv')).toBe('vocab unit 1')
    expect(deckNameFromFile('notes')).toBe('notes')
  })
})
