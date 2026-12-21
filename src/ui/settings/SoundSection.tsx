import { Volume2, VolumeX } from 'lucide-react'
import { useState } from 'react'
import { switchCls } from '../shared/classes'
import { setSoundEnabled, sfx, soundEnabled } from '../shared/sound'

export function SoundSection() {
  const [on, setOn] = useState(soundEnabled)
  return (
    <section className="flex items-center gap-3 rounded-sheet bg-card/95 p-5 shadow-[var(--shadow-cloud)] ring-1 ring-line">
      {on ? <Volume2 size={22} aria-hidden="true" className="text-link" /> : <VolumeX size={22} aria-hidden="true" className="text-ink-soft" />}
      <label htmlFor="sound-toggle" className="flex-1 text-lg font-semibold">
        Sound effects
      </label>
      <input
        id="sound-toggle"
        type="checkbox"
        role="switch"
        className={switchCls}
        checked={on}
        onChange={(e) => {
          setSoundEnabled(e.target.checked)
          setOn(e.target.checked)
          if (e.target.checked) sfx.right()
        }}
      />
    </section>
  )
}
