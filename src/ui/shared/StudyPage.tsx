import { DECK_COLOR_KEYS, DECK_COLORS } from './deckColors'

const ratings = [
  { label: 'Lại', cls: 'bg-again text-white' },
  { label: 'Khó', cls: 'bg-hard text-ink' },
  { label: 'Được', cls: 'bg-good text-white' },
  { label: 'Dễ', cls: 'bg-easy text-ink' },
]

export function StudyPage() {
  return (
    <main className="mx-auto max-w-md p-6 space-y-6">
      <h1 className="text-3xl font-bold text-brand-700">Drip 💧</h1>

      <div className="rounded-card bg-card p-8 shadow-lg shadow-brand-700/10">
        <p className="text-sm text-ink-soft">Mặt trước</p>
        <p className="mt-2 text-2xl font-semibold">Ước gì được ở đây mãi</p>
        <div className="mt-6 h-2 rounded-full bg-drop-soft">
          <div className="h-2 w-2/3 rounded-full bg-drop" />
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {ratings.map((r) => (
          <button key={r.label} className={`rounded-btn py-3 font-semibold ${r.cls}`}>
            {r.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        {DECK_COLOR_KEYS.map((k) => (
          <div key={k} className={`size-8 rounded-full ${DECK_COLORS[k].bg}`} />
        ))}
      </div>
    </main>
  )
}
