import { Rating } from 'ts-fsrs'
import { describe, expect, it } from 'vitest'
import { addAnswer, emptyStats, removeAnswer, successRate } from './sessionStats'

describe('sessionStats', () => {
  it('adds and removes answers symmetrically', () => {
    const added = addAnswer(addAnswer(emptyStats(), Rating.Good, 3000), Rating.Again, 5000)
    expect(added.answered).toBe(2)
    expect(added.totalMs).toBe(8000)
    expect(successRate(added)).toBe(0.5)
    expect(removeAnswer(added, Rating.Again, 5000)).toEqual(addAnswer(emptyStats(), Rating.Good, 3000))
  })

  it('never goes negative and has a defined rate for an empty session', () => {
    expect(removeAnswer(emptyStats(), Rating.Easy, 100)).toEqual(emptyStats())
    expect(successRate(emptyStats())).toBe(0)
  })
})
