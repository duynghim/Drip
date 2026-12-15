import Papa from 'papaparse'
import type { CardDraft } from './cardDraft'
import { parseTags } from './cardDraft'

export interface CsvTable {
  rows: string[][]
  delimiter: string
  /** Parse problems worth showing (e.g. unclosed quote). Rows are still returned when possible. */
  errors: string[]
}

/** Parses CSV/TSV text. The delimiter is detected (comma, tab, semicolon, pipe). */
export function parseCsv(text: string): CsvTable {
  const result = Papa.parse<string[]>(text.replace(/^﻿/, ''), {
    delimiter: '', // auto-detect
    skipEmptyLines: 'greedy',
  })
  return {
    rows: result.data.map((row) => row.map((cell) => cell ?? '')),
    delimiter: result.meta.delimiter,
    errors: result.errors.map((e) => (e.row === undefined ? e.message : `Row ${e.row + 1}: ${e.message}`)),
  }
}

export interface ColumnMapping {
  front: number
  back: number
  tags: number | null
  hasHeader: boolean
}

const FRONT_NAMES = ['front', 'question', 'q', 'term', 'mặt trước', 'câu hỏi', 'từ']
const BACK_NAMES = ['back', 'answer', 'a', 'definition', 'mặt sau', 'trả lời', 'đáp án', 'nghĩa']
const TAG_NAMES = ['tags', 'tag', 'thẻ tag', 'nhãn']

const norm = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('vi')

/** Guesses columns from a header row if there is one, otherwise front = 1st column, back = 2nd. */
export function guessMapping(rows: string[][]): ColumnMapping {
  const header = (rows[0] ?? []).map(norm)
  const find = (names: string[]) => header.findIndex((h) => names.includes(h))
  const front = find(FRONT_NAMES)
  const back = find(BACK_NAMES)
  if (front >= 0 && back >= 0 && front !== back) {
    const tags = find(TAG_NAMES)
    return { front, back, tags: tags >= 0 ? tags : null, hasHeader: true }
  }
  return { front: 0, back: 1, tags: null, hasHeader: false }
}

export function columnCount(rows: string[][]): number {
  return rows.reduce((max, row) => Math.max(max, row.length), 0)
}

/** Data rows (header skipped) mapped to drafts. Validation and dedupe happen in planImport(). */
export function rowsToDrafts(rows: string[][], mapping: ColumnMapping): CardDraft[] {
  const data = mapping.hasHeader ? rows.slice(1) : rows
  return data.map((row) => ({
    front: row[mapping.front] ?? '',
    back: row[mapping.back] ?? '',
    tags: mapping.tags === null ? [] : parseTags(row[mapping.tags] ?? ''),
  }))
}

/**
 * front,back CSV for Google Sheets / Anki. Starts with a BOM so Excel reads UTF-8 (Vietnamese) correctly.
 * Quotes and newlines inside cells are escaped by Papa.
 */
export function cardsToCsv(cards: readonly { front: string; back: string }[]): string {
  return '﻿' + Papa.unparse({ fields: ['front', 'back'], data: cards.map((c) => [c.front, c.back]) })
}
