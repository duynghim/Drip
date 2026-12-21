// Shared class names for buttons and inputs, so pages look the same without a component library.
export const btn = {
  primary: 'btn-3d btn-3d-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm',
  secondary: 'btn-3d btn-3d-secondary inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm',
  ghost: 'inline-flex min-h-12 items-center justify-center rounded-2xl px-4 text-sm font-extrabold uppercase tracking-wide text-ink-soft hover:bg-brand-50 active:bg-brand-100 disabled:opacity-50',
  danger: 'inline-flex min-h-12 items-center justify-center rounded-2xl px-4 text-sm font-extrabold uppercase tracking-wide text-again hover:bg-again/10 disabled:opacity-50',
  dangerSolid: 'btn-3d btn-3d-danger inline-flex min-h-12 items-center justify-center rounded-2xl px-5 text-sm',
}

// text-base (16px) also stops iOS from zooming into focused inputs
const field = 'min-h-12 rounded-2xl border border-line bg-card px-4 py-2.5 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200'

export const input = `w-full ${field}`
/** Same look as `input` but sized by its content, for selects next to a search box. */
export const inlineInput = field

/** Real switch look for <input type="checkbox" role="switch">. 48x28 track, thumb drawn with ::after. */
export const switchCls =
  'relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-ink-soft/40 transition-colors checked:bg-brand-700 disabled:opacity-50 after:absolute after:left-0.5 after:top-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform checked:after:translate-x-5 motion-reduce:transition-none motion-reduce:after:transition-none'

export const label = 'mb-1 block text-sm font-medium text-ink-soft'
