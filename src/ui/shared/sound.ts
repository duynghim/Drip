// Short synthesized sound effects (Web Audio, no asset files). Off switch lives in Settings.
const KEY = 'drip.sound'

export function soundEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSoundEnabled(on: boolean): void {
  try {
    if (on) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, 'off')
  } catch {
    // storage blocked: applies until reload only
  }
}

let ctx: AudioContext | null = null
function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx ??= new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

interface Note {
  f: number // Hz
  at: number // seconds from now
  dur: number
  type?: OscillatorType
  gain?: number
}

function play(notes: Note[]): void {
  if (!soundEnabled()) return
  const c = audio()
  if (!c) return
  const t0 = c.currentTime
  for (const n of notes) {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = n.type ?? 'sine'
    osc.frequency.setValueAtTime(n.f, t0 + n.at)
    const peak = n.gain ?? 0.16
    g.gain.setValueAtTime(0.0001, t0 + n.at)
    g.gain.exponentialRampToValueAtTime(peak, t0 + n.at + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.dur)
    osc.connect(g).connect(c.destination)
    osc.start(t0 + n.at)
    osc.stop(t0 + n.at + n.dur + 0.02)
  }
}

export const sfx = {
  flip: () => play([{ f: 520, at: 0, dur: 0.07, type: 'triangle', gain: 0.1 }]),
  /** Rising two-note chime; `level` 0..2 adds a third note for Easy. */
  right: (level = 0) =>
    play([
      { f: 660, at: 0, dur: 0.12, type: 'triangle' },
      { f: 880, at: 0.08, dur: 0.18, type: 'triangle' },
      ...(level > 0 ? [{ f: 1175, at: 0.17, dur: 0.24, type: 'triangle' as const }] : []),
    ]),
  wrong: () =>
    play([
      { f: 220, at: 0, dur: 0.16, type: 'sawtooth', gain: 0.08 },
      { f: 165, at: 0.1, dur: 0.26, type: 'sawtooth', gain: 0.08 },
    ]),
  fanfare: () =>
    play([523, 659, 784, 1047].map((f, i) => ({ f, at: i * 0.11, dur: 0.22, type: 'triangle' as const })).concat([{ f: 1319, at: 0.5, dur: 0.6, type: 'triangle' as const }])),
  tick: () => play([{ f: 1000, at: 0, dur: 0.03, type: 'square', gain: 0.03 }]),
}
