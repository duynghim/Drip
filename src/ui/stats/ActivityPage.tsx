import { ArrowLeft, ChevronLeft, ChevronRight, CircleCheck, Trophy, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { answersByDay, computeStreak, longestStreak, type DailyEntry } from '../../domain/streak'
import { useDailyRange } from '../data/hooks'
import { useStudyDay } from '../data/useStudyDay'
import { ErrorState, ListSkeleton } from '../shared/states'
import { Flame as FlameArt } from '../shared/Flame'

const EMPTY: DailyEntry[] = []
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
// Ten years of daily counters: one small doc per deck per active day, fine for one user
const HISTORY_DAYS = 3650

const ICON_BTN = 'flex size-12 shrink-0 items-center justify-center rounded-full text-ink hover:bg-brand-50 active:bg-brand-100 disabled:opacity-30'

/** Route /activity: streaks and a month calendar of active study days. Opened from the streak chip on Home. */
export function ActivityPage() {
  const range = useDailyRange(HISTORY_DAYS)
  const todayKey = useStudyDay()
  const entries = range.status === 'ready' ? range.data : EMPTY
  const byDay = useMemo(() => answersByDay(entries), [entries])
  const streak = computeStreak(byDay, todayKey)
  const longest = Math.max(longestStreak(byDay), streak)

  const [ty, tm] = todayKey.split('-').map(Number)
  const thisMonth = ty * 12 + (tm - 1)
  const firstMonth = useMemo(() => {
    let min = thisMonth
    for (const day of byDay.keys()) {
      const [y, m] = day.split('-').map(Number)
      min = Math.min(min, y * 12 + (m - 1))
    }
    return min
  }, [byDay, thisMonth])
  const [month, setMonth] = useState(thisMonth)

  return (
    <div className="mx-auto max-w-2xl pb-28 md:p-0">
      <header className="sticky top-0 z-10 flex items-center gap-1 bg-surface px-2 pt-[env(safe-area-inset-top)] md:static">
        <Link to="/" className={ICON_BTN} aria-label="Back">
          <ArrowLeft size={26} aria-hidden="true" />
        </Link>
        <h1 className="flex-1 pr-12 text-center text-lg font-extrabold">Activity</h1>
      </header>

      <div className="space-y-4 px-4 pt-4 md:px-0">
        {range.status === 'loading' && <ListSkeleton rows={2} />}
        {range.status === 'error' && <ErrorState message="Could not load activity." />}
        {range.status === 'ready' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Tile art={<FlameArt size={34} lit={streak > 0} />} value={streak} label="Day streak" />
              <Tile icon={Trophy} tone="text-[#E0A100]" value={longest} label="Longest streak" />
              <div className="col-span-2 flex min-h-16 items-center justify-center gap-2 rounded-sheet bg-card shadow-[var(--shadow-cloud)] px-4 ring-2 ring-line">
                <CircleCheck size={24} className="text-coral" aria-hidden="true" />
                <span className="text-xl font-semibold">{byDay.size}</span>
                <span className="text-ink-soft">{byDay.size === 1 ? 'Active day' : 'Active days'}</span>
              </div>
            </div>

            <Calendar month={month} todayKey={todayKey} byDay={byDay} canPrev={month > firstMonth} canNext={month < thisMonth} onMove={(d) => setMonth((m) => m + d)} />
          </>
        )}
      </div>
    </div>
  )
}

function Tile({ icon: Icon, tone, art, value, label }: { icon?: LucideIcon; tone?: string; art?: React.ReactNode; value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-sheet bg-card shadow-[var(--shadow-cloud)] px-3 py-5 ring-2 ring-line">
      <p className="flex items-center gap-2 text-4xl font-extrabold">
        {art ?? (Icon && <Icon size={30} className={tone} aria-hidden="true" />)}
        {value}
      </p>
      <p className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">{label}</p>
    </div>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')

function Calendar({
  month,
  todayKey,
  byDay,
  canPrev,
  canNext,
  onMove,
}: {
  month: number // year * 12 + monthIndex
  todayKey: string
  byDay: ReadonlyMap<string, number>
  canPrev: boolean
  canNext: boolean
  onMove: (delta: number) => void
}) {
  const year = Math.floor(month / 12)
  const m = month % 12
  const first = new Date(year, m, 1)
  const daysInMonth = new Date(year, m + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7 // Monday first
  const title = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  return (
    <section className="rounded-sheet bg-card shadow-[var(--shadow-cloud)] p-4 ring-2 ring-line">
      <div className="mb-3 flex items-center">
        <button type="button" className={ICON_BTN} aria-label="Previous month" disabled={!canPrev} onClick={() => onMove(-1)}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
        <h2 className="flex-1 text-center text-lg font-semibold" aria-live="polite">
          {title}
        </h2>
        <button type="button" className={ICON_BTN} aria-label="Next month" disabled={!canNext} onClick={() => onMove(1)}>
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center">
        {WEEKDAYS.map((d) => (
          <span key={d} className="pb-1 text-sm text-ink-soft">
            {d}
          </span>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <span key={`blank-${i}`} />
          const key = `${year}-${pad(m + 1)}-${pad(day)}`
          const count = byDay.get(key) ?? 0
          const isToday = key === todayKey
          const active = count > 0
          return (
            <span key={key} className="flex justify-center">
              <span
                title={active ? `${count} reviews` : undefined}
                aria-label={active ? `${key}: ${count} reviews` : key}
                className={`flex size-10 items-center justify-center rounded-full text-base ${
                  active ? 'bg-coral font-extrabold text-white shadow-[0_3px_0_#C23030]' : isToday ? 'font-extrabold ring-2 ring-brand-400 text-link' : 'font-semibold'
                }`}
              >
                {day}
              </span>
            </span>
          )
        })}
      </div>
    </section>
  )
}
