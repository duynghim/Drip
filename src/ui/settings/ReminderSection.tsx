import { useState } from 'react'
import { saveReminderSettings } from '../../data/settings'
import { MAX_REMINDER_TIMES, parseTime, type ReminderSettings } from '../../domain/reminder'
import { enablePush } from '../../native/push'
import { isNative } from '../../native/platform'
import { useUser } from '../auth/useAuth'
import { useReminderSettings } from '../data/hooks'
import { input, label, switchCls } from '../shared/classes'

export function ReminderSection() {
  const settings = useReminderSettings()

  return (
    <section className="space-y-4 rounded-sheet bg-card p-5 ring-1 ring-line">
      <h2 className="text-lg font-semibold">Reminders</h2>
      {settings.status === 'loading' && <p className="text-ink-soft">Loading…</p>}
      {settings.status === 'error' && <p className="text-again">Could not load settings.</p>}
      {settings.status === 'ready' && <ReminderForm settings={settings.data} />}
    </section>
  )
}

function ReminderForm({ settings }: { settings: ReminderSettings }) {
  const { uid } = useUser()
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const save = (next: ReminderSettings) => saveReminderSettings(uid, next)

  async function toggle(enabled: boolean) {
    setMessage('Working: started…')
    if (enabled && isNative) {
      setBusy(true)
      try {
        const result = await enablePush(uid, (name) => setMessage(`Working: ${name}…`))
        if (result === 'denied') {
          setMessage('Notifications are blocked. Allow them for Drip in Android settings.')
          return
        }
      } catch (error) {
        console.error('[push] enable failed', error)
        setMessage(`Could not enable notifications (${error instanceof Error ? error.message : 'unknown error'}).`)
        return
      } finally {
        setBusy(false)
      }
    }
    setMessage('Working: saving…')
    // The local write shows at once; a server rejection (e.g. rules not deployed) would silently flip the switch back
    save({ ...settings, enabled }).synced.then(
      () => setMessage(enabled ? 'Reminder on.' : null),
      (error: unknown) => setMessage(`Could not save the setting (${error instanceof Error ? error.message : 'unknown error'}).`),
    )
  }

  function setTime(index: number, value: string) {
    if (parseTime(value) === null) return // the time input is empty while the user is still typing
    const times = [...settings.times]
    times[index] = value
    save({ ...settings, times: [...new Set(times)].sort() })
  }

  function toggleSecond(on: boolean) {
    save({ ...settings, times: on ? [settings.times[0], settings.times[0] === '08:00' ? '20:00' : '08:00'].sort() : [settings.times[0]] })
  }

  return (
    <>
      <label className="flex min-h-12 items-center justify-between gap-4">
        <span className="font-medium">Daily reminder</span>
        <input
          type="checkbox"
          role="switch"
          className={switchCls}
          checked={settings.enabled}
          disabled={busy}
          onChange={(e) => void toggle(e.target.checked)}
        />
      </label>

      <fieldset disabled={!settings.enabled} className="grid gap-3 disabled:opacity-50 sm:grid-cols-2">
        {settings.times.map((time, index) => (
          <div key={index}>
            <label className={label} htmlFor={`reminder-time-${index}`}>
              Time {settings.times.length > 1 ? index + 1 : ''}
            </label>
            <input
              id={`reminder-time-${index}`}
              type="time"
              className={input}
              value={time}
              onChange={(e) => setTime(index, e.target.value)}
            />
          </div>
        ))}
      </fieldset>

      {settings.enabled && settings.times.length < MAX_REMINDER_TIMES ? (
        <button type="button" className="min-h-12 text-sm font-medium text-link" onClick={() => toggleSecond(true)}>
          + Add a second time
        </button>
      ) : settings.enabled && (
        <button type="button" className="min-h-12 text-sm font-medium text-ink-soft" onClick={() => toggleSecond(false)}>
          Remove second time
        </button>
      )}

      {message && <p className={`text-sm ${/^(Working|Reminder on)/.test(message) ? 'text-ink-soft' : 'text-again'}`}>{message}</p>}
    </>
  )
}
