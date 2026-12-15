// Shared class names for buttons and inputs, so pages look the same without a component library.
export const btn = {
  primary:
    'rounded-btn bg-brand-700 px-4 py-2.5 font-semibold text-white hover:bg-brand-800 disabled:opacity-50 disabled:hover:bg-brand-700',
  secondary: 'rounded-btn bg-brand-50 px-4 py-2.5 font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-50',
  ghost: 'rounded-btn px-3 py-2 font-medium text-ink-soft hover:bg-brand-50 disabled:opacity-50',
  danger: 'rounded-btn px-3 py-2 font-medium text-again hover:bg-again/10 disabled:opacity-50',
  dangerSolid: 'rounded-btn bg-again px-4 py-2.5 font-semibold text-white hover:bg-again/90 disabled:opacity-50',
}

const field = 'rounded-xl border border-brand-100 bg-card px-3 py-2 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

export const input = `w-full ${field}`
/** Same look as `input` but sized by its content, for selects next to a search box. */
export const inlineInput = field

export const label = 'mb-1 block text-sm font-medium text-ink-soft'
