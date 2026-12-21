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
export function parseCsv(text: string, delimiter = ''): CsvTable {
  const result = Papa.parse<string[]>(text.replace(/^﻿/, ''), {
    delimiter, // '' = auto-detect
    skipEmptyLines: 'greedy',
  })
  return {
    rows: result.data.map((row) => row.map((cell) => cell ?? '')),
    delimiter: result.meta.delimiter,
    errors: result.errors.map((e) => (e.row === undefined ? e.message : `Row ${e.row + 1}: ${e.message}`)),
  }
}

/** How pasted text is split into columns. 'dash' = one card per line, "front - back", split at the first " - ". */
export type Separator = 'auto' | 'tab' | 'comma' | 'semicolon' | 'dash'

export const SEPARATORS: readonly { id: Separator; name: string }[] = [
  { id: 'auto', name: 'Auto' },
  { id: 'tab', name: 'Tab' },
  { id: 'comma', name: 'Comma' },
  { id: 'semicolon', name: 'Semicolon' },
  { id: 'dash', name: 'Dash ( - )' },
]

const DELIMITERS: Record<Exclude<Separator, 'auto' | 'dash'>, string> = { tab: '\t', comma: ',', semicolon: ';' }

/** Splits each non-empty line at the first " - ". Lines without it become a single column (invalid card). */
function parseDashLines(text: string): CsvTable {
  const rows = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const at = line.indexOf(' - ')
      return at < 0 ? [line.trim()] : [line.slice(0, at).trim(), line.slice(at + 3).trim()]
    })
  return { rows, delimiter: ' - ', errors: [] }
}

export function parseWithSeparator(text: string, separator: Separator): CsvTable {
  if (separator === 'dash') return parseDashLines(text)
  if (separator === 'auto') return parseAuto(text)
  return parseCsv(text, DELIMITERS[separator])
}

/**
 * Auto: CSV/TSV detection first; "front - back" lines win when every line has a " - " and the CSV reading
 * is not clean (parse errors, or rows with different column counts, e.g. commas inside the text).
 */
function parseAuto(text: string): CsvTable {
  const csv = parseCsv(text)
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim())
  if (lines.length === 0 || !lines.every((line) => line.includes(' - '))) return csv
  const widths = new Set(csv.rows.map((row) => row.length))
  const cleanCsv = csv.errors.length === 0 && widths.size === 1 && columnCount(csv.rows) >= 2
  return cleanCsv ? csv : parseDashLines(text)
}

/** File name without its extension, as a default deck name. */
export function deckNameFromFile(fileName: string): string {
  return fileName.replace(/\.[^./\\]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 100)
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
