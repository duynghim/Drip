import { describe, expect, it, vi } from 'vitest'
import { at } from '../src/domain/testUtils'
import { buildMessage, runReminder, type ReminderDeps } from './core'

function makeDeps(over: Partial<ReminderDeps> = {}) {
  const claimed = new Set<string>()
  const deps: ReminderDeps = {
    getSettings: async () => ({ enabled: true, times: ['20:00'] }),
    claimSlot: async (key) => (claimed.has(key) ? false : (claimed.add(key), true)),
    releaseSlot: async (key) => void claimed.delete(key),
    countDue: async () => 12,
    countNewAvailable: async () => 5,
    getTokens: async () => ['t1', 't2'],
    send: vi.fn(async (tokens: string[]) => ({ successCount: tokens.length, invalidTokens: [] })),
    deleteTokens: vi.fn(async () => {}),
    ...over,
  }
  return { deps, claimed }
}

const evening = at(2026, 12, 15, 20, 10)

describe('runReminder', () => {
  it('sends once and refuses to send the same slot twice', async () => {
    const { deps } = makeDeps()
    expect(await runReminder(deps, evening)).toEqual({ status: 'sent', due: 12, fresh: 5, devices: 2, delivered: 2 })
    expect(await runReminder(deps, at(2026, 12, 15, 20, 25))).toEqual({ status: 'already-sent' })
    expect(deps.send).toHaveBeenCalledTimes(1)
  })

  it('does nothing when disabled, before the time, or when nothing is due', async () => {
    expect((await runReminder(makeDeps({ getSettings: async () => ({ enabled: false, times: ['20:00'] }) }).deps, evening)).status).toBe('disabled')
    expect((await runReminder(makeDeps().deps, at(2026, 12, 15, 19, 0))).status).toBe('no-slot')
    const idle = makeDeps({ countDue: async () => 0, countNewAvailable: async () => 0 })
    expect((await runReminder(idle.deps, evening)).status).toBe('nothing-due')
    expect(idle.deps.send).not.toHaveBeenCalled()
  })

  it('releases the slot when there are no devices or every send failed, so the next run retries', async () => {
    const none = makeDeps({ getTokens: async () => [] })
    expect((await runReminder(none.deps, evening)).status).toBe('no-devices')
    expect(none.claimed.size).toBe(0)

    const failing = makeDeps({ send: vi.fn(async () => ({ successCount: 0, invalidTokens: ['t1'] })) })
    expect((await runReminder(failing.deps, evening)).status).toBe('failed')
    expect(failing.claimed.size).toBe(0)
    expect(failing.deps.deleteTokens).toHaveBeenCalledWith(['t1']) // dead tokens are cleaned up either way
  })

  it('releases the slot and rethrows on unexpected errors', async () => {
    const boom = makeDeps({ countDue: async () => { throw new Error('quota') } })
    await expect(runReminder(boom.deps, evening)).rejects.toThrow('quota')
    expect(boom.claimed.size).toBe(0)
  })
})

describe('buildMessage', () => {
  it('mentions due and new cards, skipping a zero part', () => {
    expect(buildMessage(12, 5).body).toBe('Hôm nay còn 12 thẻ cần ôn và 5 thẻ mới.')
    expect(buildMessage(0, 5).body).toBe('Hôm nay còn 5 thẻ mới.')
    expect(buildMessage(3, 0).body).toBe('Hôm nay còn 3 thẻ cần ôn.')
  })
})
