import { useEffect, useMemo, useRef } from 'react'
import { buildHeatmap } from '../../domain/stats'

// Fixed class names so Tailwind sees them. Level 0 is an empty day.
const LEVEL_CLASS = ['bg-brand-50', 'bg-brand-200', 'bg-brand-400', 'bg-brand-600', 'bg-brand-800'] as const

export function Heatmap({ counts, todayKey, weeks = 20 }: { counts: ReadonlyMap<string, number>; todayKey: string; weeks?: number }) {
  const { cells } = useMemo(() => buildHeatmap(counts, todayKey, weeks), [counts, todayKey, weeks])
  const scroller = useRef<HTMLDivElement>(null)

  // Newest week is on the right: start scrolled there
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [cells])

  return (
    <div ref={scroller} className="overflow-x-auto" dir="ltr">
      <div className="flex w-max gap-1" role="img" aria-label="Biểu đồ số lượt ôn mỗi ngày">
        {cells.map((column, w) => (
          <div key={w} className="flex flex-col gap-1">
            {column.map((cell) => (
              <div
                key={cell.day}
                title={cell.future ? undefined : `${cell.day}: ${cell.count} lượt`}
                className={`size-3.5 rounded-[4px] ${cell.future ? 'bg-transparent' : LEVEL_CLASS[cell.level]}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
