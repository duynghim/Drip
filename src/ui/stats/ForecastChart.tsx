import { motion } from 'motion/react'
import { addDaysLabel } from './labels'

/** Bars for the number of cards due on each of the next days (index 0 = today, includes overdue). */
export function ForecastChart({ counts, todayKey }: { counts: number[]; todayKey: string }) {
  const max = Math.max(1, ...counts)
  const total = counts.reduce((a, b) => a + b, 0)

  return (
    <figure>
      <div className="flex h-36 items-end gap-0.5" role="img" aria-label={`Cards due over the next ${counts.length} days, ${total} in total`}>
        {counts.map((count, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end" title={`${addDaysLabel(todayKey, i)}: ${count} cards`}>
            <motion.div
              className={`w-full origin-bottom rounded-t-md ${i === 0 ? 'bg-coral' : 'bg-brand-500'}`}
              style={{ height: `${(count / max) * 100}%`, minHeight: count > 0 ? 3 : 0 }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 14, delay: i * 0.02 }}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-soft">
        <span>Today</span>
        <span>Next {counts.length} days · peak {max}</span>
      </figcaption>
    </figure>
  )
}
