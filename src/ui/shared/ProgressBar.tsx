import { motion } from 'motion/react'

/** Glossy tube-style bar. Fill uses scaleX (compositor) with a springy overshoot. */
export function ProgressBar({ value, fillClass = 'bg-mastered', height = 16, label, delay = 0 }: { value: number; fillClass?: string; height?: number; label?: string; delay?: number }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div
      className="relative overflow-hidden rounded-full bg-line"
      style={{ height }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(v * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={`glossy relative h-full origin-left rounded-full ${fillClass}`}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: v }}
        transition={{ type: 'spring', stiffness: 140, damping: 12, mass: 0.8, delay }}
      />
    </div>
  )
}
