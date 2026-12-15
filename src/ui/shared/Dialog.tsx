import { useEffect, useRef, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  wide?: boolean
}

/** Native <dialog> as a modal: focus trap, Esc and backdrop come for free. */
export function Dialog({ open, onClose, title, children, wide = false }: DialogProps) {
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
      className={`m-auto w-[calc(100%-2rem)] rounded-card bg-card p-0 text-ink shadow-2xl backdrop:bg-ink/40 ${wide ? 'max-w-3xl' : 'max-w-md'}`}
    >
      {open && (
        <div className="max-h-[85dvh] overflow-y-auto p-6">
          <h2 className="mb-4 text-xl font-bold">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
