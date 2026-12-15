import { useEffect, useMemo, useRef } from 'react'
import { buildHeatmap } from '../../domain/stats'

// Fixed class names so Tailwind sees them. Level 0 is an empty day.
const LEVEL_CLASS = ['bg-brand-100', 'bg-brand-200', 'bg-brand-400', 'bg-brand-600', 'bg-brand-800'] as const

export function Heatmap({ counts, todayKey, weeks = 20 }: { counts: ReadonlyMap<string, number>; todayKey: string; weeks?: number }) {
  const { cells } = useMemo(() => buildHeatmap(counts, todayKey, weeks), [counts, todayKey, weeks])
  const scroller = useRef<HTMLDivElement>(null)

  // Newest week is on the right: start scrolled there
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [cells])

  return (
    <div className="space-y-2">
      <div ref={scroller} className="overflow-x-auto" dir="ltr">
        <div className="flex w-max gap-1" role="img" aria-label="Biểu đồ số lượt ôn mỗi ngày">
          {cells.map((column, w) => (
            <div key={w} className="flex flex-col gap-1">
              {column.map((cell) => (
                <div
                  key={cell.day}
                  title={cell.future ? undefined : `${cell.day}: ${cell.count} lượt`}
                  className={`size-4 rounded-[5px] ${cell.future ? 'bg-transparent' : LEVEL_CLASS[cell.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-end gap-1.5 text-xs text-ink-soft" aria-hidden="true">
        Ít
        {LEVEL_CLASS.map((cls) => (
          <span key={cls} className={`size-3 rounded-[3px] ${cls}`} />
        ))}
        Nhiều
      </div>
    </div>
  )
}
