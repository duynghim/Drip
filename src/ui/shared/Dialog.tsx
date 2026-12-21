import { useEffect, useRef, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  wide?: boolean
  /** Phones: nearly full-height sheet instead of a content-sized one. */
  tall?: boolean
}

/** Native <dialog> as a modal: focus trap, Esc and backdrop come for free. */
export function Dialog({ open, onClose, title, children, wide = false, tall = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Click on the backdrop (the dialog element itself, outside the panel) closes it
      onClick={(e) => e.target === e.currentTarget && onClose()}
      // Phones: bottom sheet pinned to the screen edge. Wider screens: centred dialog.
      className={`m-auto mb-0 w-full max-w-none rounded-b-none rounded-t-sheet border-2 border-b-0 border-line bg-card p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm sm:border-b-2 sm:border-b-line [animation:dialog-in_320ms_cubic-bezier(0.34,1.56,0.64,1)] sm:mb-auto sm:w-[calc(100%-2rem)] sm:rounded-card ${tall ? 'max-sm:h-[94dvh]' : ''} ${wide ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}
    >
      {open && (
        <div className={`${tall ? 'max-sm:flex max-sm:h-full max-sm:max-h-none max-sm:flex-col' : ''} max-h-[88dvh] overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]`}>
          <div aria-hidden="true" className="mx-auto mb-4 h-2 w-12 rounded-full bg-line sm:hidden" />
          <h2 className="mb-4 text-2xl font-extrabold">{title}</h2>
          {tall ? <div className="max-sm:flex max-sm:flex-1 max-sm:flex-col">{children}</div> : children}
        </div>
      )}
    </dialog>
  )
}
