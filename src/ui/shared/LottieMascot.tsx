import { Lottie } from 'lottie-react'
import { motion } from 'motion/react'
import idle from '../../assets/mascot-idle.json'

/** Lottie idle mascot (generated with Lottie AI). `jump` adds a celebratory hop on top of the loop. */
export default function LottieMascot({ size, jump }: { size: number; jump: boolean }) {
  const box = size * 1.5 // the drop fills ~65% of the 512px canvas; oversize the canvas so the drop matches `size`
  return (
    <motion.div
      aria-hidden="true"
      className="shrink-0"
      style={{ width: size, height: size * 1.1, position: 'relative' }}
      animate={jump ? { y: [0, -20, 0], rotate: [0, -6, 6, 0] } : undefined}
      transition={jump ? { duration: 0.9, repeat: Infinity, ease: 'easeOut' } : undefined}
    >
      <Lottie src={idle} loop style={{ position: 'absolute', width: box, height: box, left: (size - box) / 2, top: (size * 1.1 - box) / 2 }} />
    </motion.div>
  )
}
