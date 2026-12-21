import { motion } from 'motion/react'
import { lazy, Suspense } from 'react'

const LottieMascot = lazy(() => import('./LottieMascot'))

export type BuddyMood = 'happy' | 'busy' | 'sleepy' | 'oops' | 'cheer'

const MOUTH: Record<BuddyMood, string> = {
  happy: 'M31 70 Q40 80 49 70 Q40 74 31 70 Z', // wide smile
  busy: 'M33 72 Q40 77 47 72', // small smile
  sleepy: 'M35 73 L45 73', // flat
  cheer: 'M30 68 Q40 86 50 68 Z', // big open grin
  oops: 'M33 76 Q40 69 47 76', // frown
}

/**
 * The Drip drop with a face. Blinks every few seconds and bobs a little; both are transforms only,
 * and MotionConfig(reducedMotion="user") turns them off for people who asked for less motion.
 */
export function DripBuddy({ mood = 'busy', size = 88 }: { mood?: BuddyMood; size?: number }) {
  // Lottie mascot for the upbeat moods; the hand-drawn SVG covers sad/sleepy faces and is the loading fallback
  if (mood !== 'sleepy') {
    return (
      <Suspense fallback={<SvgBuddy mood={mood} size={size} />}>
        <LottieMascot size={size} kind={mood === 'cheer' ? 'cheer' : mood === 'oops' ? 'oops' : 'idle'} />
      </Suspense>
    )
  }
  return <SvgBuddy mood={mood} size={size} />
}

function SvgBuddy({ mood, size }: { mood: BuddyMood; size: number }) {
  const closedEyes = mood === 'sleepy'
  const happyEyes = mood === 'cheer'
  return (
    <motion.div
      aria-hidden="true"
      className="shrink-0"
      style={{ width: size, height: size * 1.1 }}
      animate={mood === 'cheer' ? { y: [0, -16, 0], rotate: [0, -6, 6, 0] } : mood === 'oops' ? { x: [0, -4, 4, -3, 0] } : { y: [0, -5, 0] }}
      transition={mood === 'cheer' ? { duration: 0.9, repeat: Infinity, ease: 'easeOut' } : mood === 'oops' ? { duration: 0.5 } : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox="0 0 80 88" width="100%" height="100%">
        <path d="M40 3C40 3 8 38 8 58a32 30 0 0 0 64 0C72 38 40 3 40 3Z" fill="#3EA3F0" />
        <path d="M22 52c0-8 5-16 10-22" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" fill="none" />
        <ellipse cx="22" cy="68" rx="6" ry="4" fill="#FF5A66" fillOpacity=".55" />
        <ellipse cx="58" cy="68" rx="6" ry="4" fill="#FF5A66" fillOpacity=".55" />
        {happyEyes ? (
          <g stroke="#17293A" strokeWidth="3.2" strokeLinecap="round" fill="none">
            <path d="M25 62 Q30 54 35 62" />
            <path d="M45 62 Q50 54 55 62" />
          </g>
        ) : closedEyes ? (
          <g stroke="#17293A" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M25 60 Q30 64 35 60" />
            <path d="M45 60 Q50 64 55 60" />
          </g>
        ) : (
          <motion.g
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
            transition={{ duration: 4, repeat: Infinity, times: [0, 0.9, 0.93, 0.96, 1] }}
          >
            <circle cx="30" cy="60" r="4.5" fill="#17293A" />
            <circle cx="50" cy="60" r="4.5" fill="#17293A" />
            <circle cx="31.5" cy="58.5" r="1.4" fill="#fff" />
            <circle cx="51.5" cy="58.5" r="1.4" fill="#fff" />
          </motion.g>
        )}
        <path d={MOUTH[mood]} stroke="#17293A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill={mood === 'happy' || mood === 'cheer' ? '#17293A' : 'none'} />
        {mood === 'sleepy' && (
          <text x="58" y="22" fontSize="14" fontWeight="700" fill="#17293A" fillOpacity=".5">
            z
          </text>
        )}
      </svg>
    </motion.div>
  )
}
