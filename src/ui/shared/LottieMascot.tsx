import { Lottie } from 'lottie-react'
import { motion } from 'motion/react'
import cheer from '../../assets/mascot-cheer.json'
import idle from '../../assets/mascot-idle.json'

/** Lottie mascot (generated with Lottie AI): the idle loop, or the jumping-with-sparkles loop when `cheer`. */
export default function LottieMascot({ size, cheer: isCheer }: { size: number; cheer: boolean }) {
  const box = size * 1.5 // the drop fills ~65% of the 512px canvas; oversize the canvas so the drop matches `size`
  return (
    <motion.div
      aria-hidden="true"
      className="shrink-0"
      style={{ width: size, height: size * 1.1, position: 'relative' }}
    >
      <Lottie src={isCheer ? cheer : idle} loop style={{ position: 'absolute', width: box, height: box, left: (size - box) / 2, top: (size * 1.1 - box) / 2 }} />
    </motion.div>
  )
}
