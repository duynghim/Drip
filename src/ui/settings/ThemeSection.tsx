import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { getTheme, setTheme, type ThemeChoice } from '../shared/theme'

const OPTIONS: { value: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { value: 'system', label: 'Tự động', icon: Monitor },
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
]

export function ThemeSection() {
  const [choice, setChoice] = useState(getTheme)

  return (
    <section className="space-y-4 rounded-sheet bg-card p-5 ring-1 ring-line">
      <h2 className="text-lg font-bold">Giao diện</h2>
      <div role="radiogroup" aria-label="Giao diện" className="grid grid-cols-3 gap-2 rounded-2xl bg-brand-50 p-1.5">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={choice === value}
            onClick={() => {
              setTheme(value)
              setChoice(value)
            }}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-semibold ${
              choice === value ? 'bg-card text-link shadow-sm' : 'text-ink-soft'
            }`}
          >
            <Icon size={18} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
    </section>
  )
}
