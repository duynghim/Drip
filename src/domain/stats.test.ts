import { Rating, State } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { buildHeatmap, computeRetention } from './stats'

describe('buildHeatmap', () => {
  // 2026-12-15 is a Tuesday
  const counts = new Map([
    ['2026-12-15', 40],
    ['2026-12-14', 10],
    ['2026-12-01', 25],
  ])

  it('lays out Monday-first columns ending with the current week', () => {
    const { cells, max } = buildHeatmap(counts, '2026-12-15', 3)
    expect(cells).toHaveLength(3)
    expect(cells.every((c) => c.length === 7)).toBe(true)
    expect(max).toBe(40)
    // columns[0] is the oldest week: starts Monday 2026-11-30
    expect(cells[0][0].day).toBe('2026-11-30')
    expect(cells[2][0].day).toBe('2026-12-14') // Monday of this week
    expect(cells[2][1]).toMatchObject({ day: '2026-12-15', count: 40, level: 4, future: false })
    expect(cells[2][2]).toMatchObject({ day: '2026-12-16', count: 0, future: true })
  })

  it('scales levels to the busiest day', () => {
    const { cells } = buildHeatmap(counts, '2026-12-15', 3)
    const byDay = new Map(cells.flat().map((c) => [c.day, c.level]))
    expect(byDay.get('2026-12-14')).toBe(1) // 10 / 40 = 0.25
    expect(byDay.get('2026-12-01')).toBe(3) // 25 / 40 = 0.625
    expect(byDay.get('2026-12-02')).toBe(0)
  })

  it('handles an empty history', () => {
    const { cells, max } = buildHeatmap(new Map(), '2026-12-15', 2)
    expect(max).toBe(0)
    expect(cells.flat().every((c) => c.level === 0)).toBe(true)
  })
})

describe('computeRetention', () => {
  it('only counts answers on Review-state cards', () => {
    const logs = [
      { rating: Rating.Good, state: State.Review },
      { rating: Rating.Again, state: State.Review },
      { rating: Rating.Easy, state: State.Review },
      { rating: Rating.Good, state: State.Review },
      { rating: Rating.Again, state: State.Learning }, // ignored
      { rating: Rating.Good, state: State.New }, // ignored
    ]
    expect(computeRetention(logs)).toEqual({ trueRetention: 0.75, reviewAnswers: 4, totalAnswers: 6 })
  })

  it('returns null without data', () => {
    expect(computeRetention([]).trueRetention).toBeNull()
    expect(computeRetention([{ rating: 3, state: State.Learning }]).trueRetention).toBeNull()
  })
})
