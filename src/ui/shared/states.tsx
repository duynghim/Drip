import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { DripBuddy } from './DripBuddy'

/** Pulsing placeholder block. Respects reduced motion. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-card bg-brand-100/70 motion-reduce:animate-none ${className}`} />
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-24" />
      ))}
    </div>
  )
}

/** Load failure with a retry that works without devtools (a reload re-opens the listeners). */
export function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-card/95 shadow-[var(--shadow-cloud)] p-8 text-center">
      <DripBuddy mood="oops" size={72} />
      <p className="text-ink-soft">{message}</p>
      <button type="button" onClick={() => location.reload()} className="min-h-12 rounded-btn bg-brand-50 px-5 font-medium text-link">
        Reload
      </button>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children }: { icon?: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-card/95 shadow-[var(--shadow-cloud)] p-8 text-center">
      {Icon ? (
        <span className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-link">
          <Icon size={28} aria-hidden="true" />
        </span>
      ) : (
        <DripBuddy mood="sleepy" size={84} />
      )}
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <div className="text-ink-soft">{children}</div>}
    </div>
  )
}
