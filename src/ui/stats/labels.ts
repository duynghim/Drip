import { shiftDayKey } from '../../domain/dates'

/** 'DD/MM' of the study day `offset` days after `dayKey`. */
export function addDaysLabel(dayKey: string, offset: number): string {
  const [, m, d] = shiftDayKey(dayKey, -offset).split('-')
  return `${d}/${m}`
}
