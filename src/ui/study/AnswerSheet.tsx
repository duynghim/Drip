import { motion } from 'motion/react'
import { Rating } from 'ts-fsrs'
import type { Grade } from '../../domain/types'
import { DripBuddy, type BuddyMood } from '../shared/DripBuddy'
import { Flame } from '../shared/Flame'

export interface Feedback {
  grade: Grade
  nextLabel: string
  combo: number
}

const COPY: Record<Grade, { title: string; mood: BuddyMood; good: boolean }> = {
  [Rating.Again]: { title: "Let's get it next time", mood: 'oops', good: false },
  [Rating.Hard]: { title: 'Tough one, it will be back', mood: 'busy', good: false },
  [Rating.Good]: { title: 'Nice work!', mood: 'happy', good: true },
  [Rating.Easy]: { title: 'Perfect!', mood: 'cheer', good: true },
}


/** Duolingo-style result sheet that slides up from the bottom after each answer. */
export function AnswerSheet({ feedback, onContinue }: { feedback: Feedback; onContinue: () => void }) {
  const c = COPY[feedback.grade]
  const tone = c.good ? 'var(--color-good)' : 'var(--color-again)'
  return (
    <motion.div
      role="status"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className="fixed inset-x-0 bottom-0 z-30 px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      style={{ background: `color-mix(in srgb, ${tone} 16%, var(--color-card))`, borderTop: `3px solid color-mix(in srgb, ${tone} 35%, transparent)` }}
    >
      <div className="mx-auto flex max-w-xl flex-col gap-3">
        <div className="flex items-center gap-3">
          <DripBuddy mood={c.mood} size={52} />
          <div className="min-w-0 flex-1">
            <p className="text-xl font-extrabold" style={{ color: tone }}>
              {c.title}
            </p>
            <p className="text-sm font-semibold text-ink-soft">Next review in {feedback.nextLabel}</p>
          </div>
          {feedback.combo >= 3 && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14, delay: 0.15 }} className="flex flex-col items-center">
              <Flame size={28} />
              <span className="text-xs font-extrabold text-coral">{feedback.combo} in a row</span>
            </motion.div>
          )}
        </div>
        <button type="button" onClick={onContinue} className={`btn-3d ${c.good ? 'btn-3d-good' : 'btn-3d-again'} mb-1.5 min-h-14 w-full rounded-2xl text-base`} autoFocus>
          Continue
        </button>
      </div>
    </motion.div>
  )
}
