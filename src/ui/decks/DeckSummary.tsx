import { DripBuddy } from '../shared/DripBuddy'
import { CircleDashed, Clock, GraduationCap, type LucideIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { buildQueue } from '../../domain/queue'
import type { Deck } from '../../domain/types'
import { useDailyCounts, useStudyCards } from '../data/hooks'
import { useNow } from '../study/useNow'

export interface StatusCounts {
  notStudied: number
  learning: number
  mastered: number
}

/** Top card of the deck page: cards due today, the status split and the study button. */
export function DeckSummary({ deck, counts }: { deck: Deck; counts: StatusCounts | null }) {
  const cards = useStudyCards(deck)
  const daily = useDailyCounts(deck.id)
  const now = useNow(30_000)

  const today = useMemo(() => {
    if (cards.status !== 'ready' || daily.status !== 'ready') return null
    return buildQueue({ cards: cards.data, newPerDay: deck.newPerDay, newDoneToday: daily.data.newDone, now }).cards.length
  }, [cards, daily, deck.newPerDay, now])

  return (
    <section className="rounded-[2rem] bg-card px-5 pt-6 pb-6 text-center shadow-[var(--shadow-cloud)] ring-2 ring-line">
      <div className="flex items-center justify-center gap-4">
        <DripBuddy mood={today === 0 ? 'cheer' : 'busy'} size={72} />
        <div className="text-left">
          <p className="text-6xl font-extrabold leading-none tracking-tight text-link" data-testid="deck-today">
            {today ?? '–'}
          </p>
          <p className="mt-1 text-sm font-extrabold uppercase tracking-wide text-ink-soft">cards for today</p>
        </div>
      </div>

      <dl className="mt-7 grid grid-cols-3 divide-x divide-line">
        <Stat icon={CircleDashed} tone="text-ink-soft" value={counts?.notStudied} label="Not studied" />
        <Stat icon={Clock} tone="text-brand-600" value={counts?.learning} label="Learning" />
        <Stat icon={GraduationCap} tone="text-mastered" value={counts?.mastered} label="Mastered" />
      </dl>

      {today === 0 ? (
        <span className="mt-7 flex min-h-16 w-full items-center justify-center rounded-2xl bg-mastered/15 text-sm font-extrabold uppercase tracking-wide text-good-ink ring-2 ring-mastered/40">
          Done for today
        </span>
      ) : (
        <Link
          to={`/study/${deck.id}`}
          className="btn-3d btn-3d-primary mt-7 flex min-h-16 w-full items-center justify-center rounded-2xl text-base"
        >
          Study cards
        </Link>
      )}
    </section>
  )
}

function Stat({ icon: Icon, tone, value, label }: { icon: LucideIcon; tone: string; value: number | undefined; label: string }) {
  return (
    // dt before dd in the DOM for screen readers, number shown on top
    <div className="flex flex-col-reverse items-center gap-1 px-1">
      <dt className="text-xs font-extrabold uppercase tracking-wide text-ink-soft">{label}</dt>
      <dd className="flex items-center gap-2 text-2xl font-extrabold">
        <Icon size={24} className={tone} aria-hidden="true" />
        {value ?? '–'}
      </dd>
    </div>
  )
}
