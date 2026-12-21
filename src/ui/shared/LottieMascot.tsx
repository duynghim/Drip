import { LottieLight as Lottie } from 'lottie-react'
import { motion } from 'motion/react'
import cheer from '../../assets/mascot-cheer.json'
import oops from '../../assets/mascot-oops.json'
import idle from '../../assets/mascot-idle.json'

/** Lottie mascot (generated with Lottie AI): the idle loop, the jumping-with-sparkles loop, or the teary oops loop. */
export default function LottieMascot({ size, kind }: { size: number; kind: 'idle' | 'cheer' | 'oops' }) {
  const box = size * 1.5 // the drop fills ~65% of the 512px canvas; oversize the canvas so the drop matches `size`
  return (
    <motion.div
      aria-hidden="true"
      className="shrink-0"
      style={{ width: size, height: size * 1.1, position: 'relative' }}
    >
      <Lottie autoplay loop src={kind === 'cheer' ? cheer : kind === 'oops' ? oops : idle} style={{ position: 'absolute', width: box, height: box, left: (size - box) / 2, top: size * 0.55 - box * (kind === 'idle' ? 0.46 : 0.54) }} />
    </motion.div>
  )
}
