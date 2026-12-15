import { addDaysLabel } from './labels'

/** Bars for the number of cards due on each of the next days (index 0 = today, includes overdue). */
export function ForecastChart({ counts, todayKey }: { counts: number[]; todayKey: string }) {
  const max = Math.max(1, ...counts)
  const total = counts.reduce((a, b) => a + b, 0)

  return (
    <figure>
      <div className="flex h-36 items-end gap-0.5" role="img" aria-label={`Dự báo thẻ đến hạn ${counts.length} ngày tới, tổng ${total}`}>
        {counts.map((count, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end" title={`${addDaysLabel(todayKey, i)}: ${count} thẻ`}>
            <div
              className={`w-full rounded-t-sm ${i === 0 ? 'bg-brand-800' : 'bg-brand-400'}`}
              style={{ height: `${(count / max) * 100}%`, minHeight: count > 0 ? 2 : 0 }}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-soft">
        <span>Hôm nay</span>
        <span>{counts.length} ngày tới · cao nhất {max} thẻ</span>
      </figcaption>
    </figure>
  )
}
