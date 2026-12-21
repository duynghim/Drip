import { motion } from 'motion/react'

/** Animated streak flame: flickers continuously; `lit` false renders the grey, still version. */
export function Flame({ size = 64, lit = true }: { size?: number; lit?: boolean }) {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 64 80"
      width={size}
      height={size * 1.25}
      style={{ transformOrigin: '50% 100%' }}
      animate={lit ? { scaleY: [1, 1.07, 0.97, 1.05, 1], scaleX: [1, 0.96, 1.03, 0.98, 1], rotate: [0, -2, 1.5, -1, 0] } : undefined}
      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path d="M32 2C34 18 52 28 52 50a20 20 0 0 1-40 0c0-10 5-16 10-22 1 6 4 9 7 10C26 24 28 12 32 2Z" fill={lit ? '#FF6B35' : '#B4BCC8'} />
      <path d="M32 30c2 8 12 14 12 26a12 12 0 0 1-24 0c0-6 3-10 7-14 0 4 2 6 4 7-1-6 0-12 1-19Z" fill={lit ? '#FFB020' : '#CBD2DC'} />
      <path d="M32 50c1 4 6 7 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 1 2 2 3 2 0-3 0-5 0-7Z" fill={lit ? '#FFE27A' : '#E3E7EE'} />
    </motion.svg>
  )
}
