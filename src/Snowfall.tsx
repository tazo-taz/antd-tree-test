import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'

const FLAKE_COUNT = 90
// the cat photo is 40x40, but the clickable area around it is much bigger so it is easy to hit
const FLAKE_SIZE = 40
const HIT_SIZE = 110
const CAT_FACES = ['🐱', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾']

// every other flake is a cat face emoji, the rest are gallery photos
type Flake = { id: number; src: string; face: string | null; left: number; duration: number; delay: number; drift: number; spin: number }

type Bubble = { id: number; x: number; y: number }

const makeFlakes = (images: string[]): Flake[] =>
  Array.from({ length: FLAKE_COUNT }, (_, id) => ({
    id,
    src: images[id % images.length],
    face: id % 2 === 1 || images.length === 0 ? CAT_FACES[Math.floor(Math.random() * CAT_FACES.length)] : null,
    left: Math.random() * 100,
    duration: 8 + Math.random() * 8,
    // negative delay so the screen is already full of cats on first render
    delay: -Math.random() * 16,
    drift: (Math.random() - 0.5) * 160,
    spin: (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 40),
  }))

let audio: AudioContext | null = null

// a short synthesized "meow": a pitch that rises then falls, through a vowel-like filter
const playMeow = () => {
  try {
    audio ??= new AudioContext()
    const ctx = audio
    void ctx.resume()
    const t = ctx.currentTime
    const pitch = 0.9 + Math.random() * 0.25
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(480 * pitch, t)
    osc.frequency.linearRampToValueAtTime(820 * pitch, t + 0.18)
    osc.frequency.linearRampToValueAtTime(560 * pitch, t + 0.6)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 4
    filter.frequency.setValueAtTime(900, t)
    filter.frequency.linearRampToValueAtTime(1800, t + 0.2)
    filter.frequency.linearRampToValueAtTime(700, t + 0.6)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.5, t + 0.06)
    gain.gain.setValueAtTime(0.5, t + 0.35)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65)
    osc.connect(filter).connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.7)
  } catch {
    // no audio support: the bubble still shows
  }
}

// cat photos falling like snow; clicking one meows
export default function Snowfall({ images }: { images: string[] }) {
  const [flakes] = useState(() => makeFlakes(images))
  const [bubbles, setBubbles] = useState<Bubble[]>([])
  const nextId = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const meow = (e: MouseEvent) => {
    playMeow()
    const id = nextId.current++
    setBubbles((b) => [...b, { id, x: e.clientX, y: e.clientY }])
    timers.current.push(window.setTimeout(() => setBubbles((b) => b.filter((x) => x.id !== id)), 1000))
  }

  return (
    <div className="snowfall" aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="falling-cat"
          onClick={meow}
          style={
            {
              left: `calc(${f.left}% - ${HIT_SIZE / 2}px)`,
              width: HIT_SIZE,
              height: HIT_SIZE,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
              '--spin': `${f.spin}deg`,
            } as CSSProperties
          }
        >
          {f.face ? (
            <span className="cat-face">{f.face}</span>
          ) : (
            <img src={f.src} alt="" width={FLAKE_SIZE} height={FLAKE_SIZE} draggable={false} />
          )}
        </span>
      ))}
      {bubbles.map((b) => (
        <span key={b.id} className="meow-bubble" style={{ left: b.x, top: b.y }}>
          Meow! 🐱
        </span>
      ))}
    </div>
  )
}
