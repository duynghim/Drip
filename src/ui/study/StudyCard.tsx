import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo, type Variants } from 'motion/react'
import { RotateCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Rating } from 'ts-fsrs'
import { formatInterval } from '../../domain/intervals'
import type { Scheduler } from '../../domain/scheduler'
import { GRADES } from '../../domain/scheduler'
import type { Card, Grade } from '../../domain/types'
import { CardMarkdown } from '../shared/CardMarkdown'
import { tap } from '../shared/haptics'

const SWIPE_DISTANCE = 110 // px the card must travel before a release counts as an answer
const SWIPE_VELOCITY = 600 // px/s: a quick flick also counts

// Outlined, not filled: four solid colour blocks under the card were too heavy to look at every few seconds.
// Text uses the *-ink shades so it stays >= 4.5:1 in both themes.
const BUTTONS: Record<Grade, { label: string; cls: string }> = {
  [Rating.Again]: { label: 'Lại', cls: 'bg-card text-again-ink ring-2 ring-inset ring-again active:bg-again/10' },
  [Rating.Hard]: { label: 'Khó', cls: 'bg-card text-hard-ink ring-2 ring-inset ring-hard active:bg-hard/10' },
  [Rating.Good]: { label: 'Được', cls: 'bg-card text-good-ink ring-2 ring-inset ring-good active:bg-good/10' },
  [Rating.Easy]: { label: 'Dễ', cls: 'bg-card text-easy-ink ring-2 ring-inset ring-easy active:bg-easy/10' },
}

/** Which way the card leaves the screen for each answer. `custom` of AnimatePresence carries the grade. */
const variants: Variants = {
  enter: { opacity: 0, scale: 0.94, y: 16 },
  center: { opacity: 1, scale: 1, y: 0, x: 0 },
  exit: (grade: Grade | null) => {
    if (grade === Rating.Again) return { x: -520, opacity: 0, transition: { duration: 0.22 } }
    if (grade === Rating.Good) return { x: 520, opacity: 0, transition: { duration: 0.22 } }
    return { y: -80, opacity: 0, scale: 0.96, transition: { duration: 0.2 } }
  },
}
const reducedVariants: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0.1 } },
}

interface Props {
  accent: { bg: string; text: string } // deck colour classes
  card: Card
  scheduler: Scheduler
  onAnswer: (grade: Grade, durationMs: number) => void
}

/**
 * One card: tap to flip, then answer with the buttons or by swiping (right = Good, left = Again).
 * Only the current card and an empty "next card" shape are mounted, so 3D transforms stay cheap.
 * Remount it (key) for every new card so flip state and the timer reset.
 */
export function StudyCard({ accent, card, scheduler, onAnswer }: Props) {
  const reduceMotion = useReducedMotion() ?? false
  const [flipped, setFlipped] = useState(false)
  const [shownAt] = useState(Date.now)
  const answered = useRef(false) // guards double answers (swipe + key press in the same frame)

  // Labels for the four buttons ("10 ph", "3 ngày"), computed once per card
  const [labels] = useState(() => {
    const now = new Date()
    const due = scheduler.previewDue(card.fsrs, now)
    return Object.fromEntries(GRADES.map((g) => [g, formatInterval(due[g].getTime() - now.getTime())])) as Record<Grade, string>
  })

  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 0, 220], reduceMotion ? [0, 0, 0] : [-10, 0, 10])
  const againGlow = useTransform(x, [-140, -20, 0], [0.9, 0.15, 0])
  const goodGlow = useTransform(x, [0, 20, 140], [0, 0.15, 0.9])

  function answer(grade: Grade) {
    if (!flipped || answered.current) return
    answered.current = true
    tap()
    onAnswer(grade, Date.now() - shownAt)
  }

  const flip = () => {
    if (flipped) return
    tap()
    setFlipped(true)
  }

  const flippedRef = useRef(false)
  useEffect(() => {
    flippedRef.current = flipped
  }, [flipped])

  // Keyboard: Space/Enter flips, then 1-4 answer and Space/Enter means Good (same as Anki)
  const handlers = useRef({ flip, answer })
  useEffect(() => {
    handlers.current = { flip, answer }
  })
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (flippedRef.current) handlers.current.answer(Rating.Good)
        else handlers.current.flip()
      } else if (e.key >= '1' && e.key <= '4') {
        handlers.current.answer(Number(e.key) as Grade)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  function onDragEnd(_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) answer(Rating.Good)
    else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) answer(Rating.Again)
    else void animate(x, 0, { type: 'spring', stiffness: 400, damping: 30 })
  }

  return (
    <>
      <div className="relative mx-4 min-h-0 flex-1 [perspective:1400px]">
        {/* Empty shape of the next card peeking from behind: costs nothing to render */}
        <div aria-hidden="true" className="absolute inset-x-4 inset-y-2 translate-y-2.5 scale-[0.96] rounded-sheet bg-card/60" />

        <motion.div
          className="absolute inset-0"
          style={{ x, rotate }}
          variants={reduceMotion ? reducedVariants : variants}
          initial="enter"
          animate="center"
          exit="exit"
          drag={flipped ? 'x' : false}
          dragElastic={0.7}
          dragMomentum={false}
          dragSnapToOrigin={false}
          onDragEnd={onDragEnd}
          onTap={flip}
        >
          <motion.div
            className="relative size-full [transform-style:preserve-3d]"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 24 }}
          >
            <Face accent={accent} label="Câu hỏi" hidden={flipped} testId="card-front">
              <div className="my-auto text-center">
                <CardMarkdown text={card.front} className="text-2xl font-semibold leading-snug" />
              </div>
              {!flipped && (
                <p className="flex items-center justify-center gap-1.5 pt-4 text-center text-sm text-ink-soft">
                  <RotateCw size={14} aria-hidden="true" /> Chạm để lật thẻ
                </p>
              )}
            </Face>
            <Face back accent={accent} label="Đáp án" hidden={!flipped} testId="card-back">
              <p className="mb-3 line-clamp-2 text-sm text-ink-soft">{card.front.replace(/[#*`>_-]/g, '')}</p>
              <div className={`mb-5 h-1 w-10 rounded-full ${accent.bg}`} />
              <CardMarkdown text={card.back} className="text-lg" />
            </Face>
          </motion.div>

          {/* Swipe feedback: red on the left edge, blue on the right edge */}
          <motion.div aria-hidden="true" style={{ opacity: againGlow }} className="pointer-events-none absolute inset-0 rounded-sheet ring-8 ring-inset ring-again/70" />
          <motion.div aria-hidden="true" style={{ opacity: goodGlow }} className="pointer-events-none absolute inset-0 rounded-sheet ring-8 ring-inset ring-good/70" />
        </motion.div>
      </div>

      <div className="px-4 pt-5">
        <AnimatePresence mode="wait" initial={false}>
          {flipped ? (
            <motion.div
              key="grades"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-4 gap-2.5"
            >
              {GRADES.map((grade, i) => (
                <button
                  key={grade}
                  type="button"
                  onClick={() => answer(grade)}
                  aria-label={`${BUTTONS[grade].label}, ${labels[grade]}`}
                  className={`flex min-h-[72px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-2 active:scale-95 motion-reduce:active:scale-100 ${BUTTONS[grade].cls}`}
                >
                  <span className="text-base font-bold">{BUTTONS[grade].label}</span>
                  <span className="text-xs font-medium">{labels[grade]}</span>
                  <span className="sr-only">phím {i + 1}</span>
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.button
              key="show"
              type="button"
              onClick={flip}
              className="min-h-[72px] w-full rounded-2xl bg-brand-700 text-lg font-bold text-white shadow-lg shadow-brand-700/25 active:bg-brand-800"
            >
              Hiện đáp án
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

function Face({
  children,
  accent,
  label,
  back = false,
  hidden,
  testId,
}: {
  children: React.ReactNode
  accent: { bg: string; text: string }
  label: string
  back?: boolean
  hidden: boolean
  testId: string
}) {
  return (
    <div
      data-testid={testId}
      aria-hidden={hidden}
      className={`absolute inset-0 flex flex-col overflow-hidden rounded-sheet bg-card shadow-xl shadow-brand-900/10 ring-1 ring-line [backface-visibility:hidden] ${
        back ? '[transform:rotateY(180deg)]' : ''
      }`}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
        <p className={`mb-5 w-fit rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-white ${accent.bg}`}>{label}</p>
        {children}
      </div>
    </div>
  )
}
