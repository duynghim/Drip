import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { onToast } from './toast'

const VISIBLE_MS = 4000

export function Toaster() {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null)

  useEffect(() => onToast((text) => setMessage({ id: Date.now(), text })), [])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [message])

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence>
        {message && (
          <motion.p
            key={message.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="pointer-events-auto max-w-md rounded-2xl bg-brand-950 px-4 py-3 text-sm font-bold text-white shadow-[0_4px_0_#06182B]"
          >
            {message.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
