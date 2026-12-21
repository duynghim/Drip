import { ChevronRight, FolderPlus, Import, Layers, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { Dialog } from '../shared/Dialog'

export type CreateChoice = 'deck' | 'import' | 'folder'

const OPTIONS: { value: CreateChoice; icon: LucideIcon; title: string; hint: string; tint: string }[] = [
  { value: 'deck', icon: Layers, title: 'New deck', hint: 'Start from scratch and add cards', tint: 'bg-brand-700' },
  { value: 'import', icon: Import, title: 'Import deck', hint: 'From a CSV file or pasted text', tint: 'bg-mastered' },
  { value: 'folder', icon: FolderPlus, title: 'New folder', hint: 'Group decks together', tint: 'bg-deck-3' },
]

/** "+ New" on the Decks page (the native dialog fires close asynchronously, so the parent must ignore it once a choice moved on): one entry point, the three ways to add something. */
export function CreateMenu({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (choice: CreateChoice) => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Create">
      <ul className="space-y-3">
        {OPTIONS.map(({ value, icon: Icon, title, hint, tint }, i) => (
          <motion.li key={value} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 26, delay: 0.05 + i * 0.06 }}>
            <button
              type="button"
              onClick={() => onPick(value)}
              className="flex min-h-20 w-full items-center gap-4 rounded-3xl bg-card p-4 text-left shadow-[var(--shadow-cloud)] ring-2 ring-line transition active:translate-y-1 active:shadow-none"
            >
              <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-2xl text-white ${tint}`}>
                <Icon size={24} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-extrabold">{title}</span>
                <span className="block text-sm font-semibold text-ink-soft">{hint}</span>
              </span>
              <ChevronRight size={22} className="shrink-0 text-ink-soft" aria-hidden="true" />
            </button>
          </motion.li>
        ))}
      </ul>
    </Dialog>
  )
}
