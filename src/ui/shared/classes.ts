// Shared class names for buttons and inputs, so pages look the same without a component library.
export const btn = {
  primary:
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800 disabled:opacity-50 disabled:hover:bg-brand-700',
  secondary: 'inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-brand-50 px-5 font-semibold text-link hover:bg-brand-100 disabled:opacity-50',
  ghost: 'inline-flex min-h-12 items-center justify-center rounded-btn px-4 font-medium text-ink-soft hover:bg-brand-50 disabled:opacity-50',
  danger: 'inline-flex min-h-12 items-center justify-center rounded-btn px-4 font-medium text-again hover:bg-again/10 disabled:opacity-50',
  dangerSolid: 'inline-flex min-h-12 items-center justify-center rounded-btn bg-again px-5 font-semibold text-white hover:bg-again/90 disabled:opacity-50',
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
