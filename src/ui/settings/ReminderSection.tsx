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
      <h2 className="text-lg font-bold">Nhắc ôn bài</h2>
      {settings.status === 'loading' && <p className="text-ink-soft">Đang tải…</p>}
      {settings.status === 'error' && <p className="text-again">Không tải được cài đặt. Thử tải lại trang.</p>}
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
    setMessage(null)
    if (enabled && isNative) {
      setBusy(true)
      try {
        const result = await enablePush(uid)
        if (result === 'denied') {
          setMessage('Chưa được cấp quyền thông báo. Mở Cài đặt Android, chọn Drip, rồi bật Thông báo.')
          return
        }
      } catch (error) {
        console.error('[push] enable failed', error)
        setMessage('Không bật được thông báo. Thử lại sau.')
        return
      } finally {
        setBusy(false)
      }
    }
    save({ ...settings, enabled })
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
        <span className="font-medium">Bật nhắc ôn mỗi ngày</span>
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
              Giờ nhắc {settings.times.length > 1 ? index + 1 : ''}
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
        <button type="button" className="min-h-12 text-sm font-semibold text-link" onClick={() => toggleSecond(true)}>
          + Thêm giờ nhắc thứ hai
        </button>
      ) : settings.enabled && (
        <button type="button" className="min-h-12 text-sm font-semibold text-ink-soft" onClick={() => toggleSecond(false)}>
          Bỏ giờ nhắc thứ hai
        </button>
      )}

      {message && <p className="text-sm text-again">{message}</p>}
      <p className="text-sm text-ink-soft">
        {isNative
          ? 'Chỉ nhắc khi còn thẻ cần ôn. Giờ nhắc áp dụng cho mọi thiết bị đã bật thông báo.'
          : 'Thông báo chỉ hiện trên app Android: bật công tắc ở app trên điện thoại. Giờ nhắc đặt ở đây áp dụng cho mọi thiết bị.'}
      </p>
    </>
  )
}
