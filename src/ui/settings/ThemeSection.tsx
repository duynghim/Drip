import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { getTheme, setTheme, type ThemeChoice } from '../shared/theme'

const OPTIONS: { value: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

export function ThemeSection() {
  const [choice, setChoice] = useState(getTheme)

  return (
    <section className="space-y-4 rounded-sheet bg-card/95 shadow-[var(--shadow-cloud)] p-5 ring-1 ring-line">
      <h2 className="text-lg font-semibold">Appearance</h2>
      <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-2 rounded-full bg-brand-50 p-1.5">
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
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full text-sm font-medium transition-colors motion-reduce:transition-none ${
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
