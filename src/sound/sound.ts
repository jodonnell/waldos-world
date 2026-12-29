import type { Game, GameEvent } from "@/src/sim/game"
import { lettersSaid } from "@/src/sim/talk"

type Tone = Readonly<{
  type: OscillatorType | "noise"
  from: number
  to: number
  seconds: number
  volume: number
}>

const TONES: Readonly<Record<GameEvent, Tone>> = {
  jump: { type: "triangle", from: 260, to: 560, seconds: 0.13, volume: 0.16 },
  dash: { type: "noise", from: 900, to: 2600, seconds: 0.16, volume: 0.2 },
  shoot: { type: "square", from: 720, to: 260, seconds: 0.06, volume: 0.05 },
  hit: { type: "square", from: 190, to: 120, seconds: 0.05, volume: 0.08 },
  burnUp: { type: "noise", from: 3000, to: 900, seconds: 0.07, volume: 0.07 },
  hurt: { type: "sawtooth", from: 420, to: 110, seconds: 0.28, volume: 0.18 },
  die: { type: "triangle", from: 500, to: 60, seconds: 0.8, volume: 0.25 },
  goonDown: { type: "square", from: 500, to: 80, seconds: 0.2, volume: 0.1 },
  spit: { type: "noise", from: 300, to: 1200, seconds: 0.3, volume: 0.22 },
  sizzle: { type: "noise", from: 5000, to: 2500, seconds: 0.25, volume: 0.12 },
  scribble: { type: "noise", from: 2200, to: 3400, seconds: 0.4, volume: 0.2 },
  win: { type: "triangle", from: 330, to: 990, seconds: 0.7, volume: 0.22 },
}

/** Waldo makes a sound for one letter in so many. */
const LETTERS_PER_MUMBLE = 3

/** Plays what happened in a step, and Waldo's mumbling. */
export const createSound = () => {
  const context = new AudioContext()
  const out = context.createGain()
  out.gain.value = 0.7
  out.connect(context.destination)
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1

  // A browser stays silent until the player has clicked or pressed a key.
  const wake = () => void context.resume()
  window.addEventListener("keydown", wake)
  window.addEventListener("pointerdown", wake)

  const play = ({ type, from, to, seconds, volume }: Tone) => {
    const now = context.currentTime
    const gain = context.createGain()
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds)
    gain.connect(out)
    const slide = (pitch: AudioParam) => {
      pitch.setValueAtTime(from, now)
      pitch.exponentialRampToValueAtTime(to, now + seconds)
    }
    if (type === "noise") {
      const source = context.createBufferSource()
      const filter = context.createBiquadFilter()
      source.buffer = noise
      filter.type = "bandpass"
      slide(filter.frequency)
      source.connect(filter).connect(gain)
      source.start(now, Math.random() * 0.5)
      source.stop(now + seconds)
    } else {
      const source = context.createOscillator()
      source.type = type
      slide(source.frequency)
      source.connect(gain)
      source.start(now)
      source.stop(now + seconds)
    }
  }

  /** A nasal little voice, at a pitch that goes with the letter. */
  const mumble = (letter: string, isLoud: boolean) => {
    const pitch = 250 + (letter.toLowerCase().charCodeAt(0) % 13) * 14
    play({
      type: "sawtooth",
      from: isLoud ? pitch * 1.3 : pitch,
      to: pitch * 0.85,
      seconds: 0.09,
      volume: isLoud ? 0.11 : 0.07,
    })
  }

  return (game: Game) => {
    if (context.state !== "running") return
    for (const event of new Set(game.events)) play(TONES[event])
    const { said } = game.talk
    if (!said) return
    const count = lettersSaid(said, game.step)
    if (count === lettersSaid(said, game.step - 1)) return
    const letter = said.text[count - 1]
    if (count % LETTERS_PER_MUMBLE === 0 && /[a-z]/i.test(letter)) {
      mumble(letter, letter === letter.toUpperCase())
    }
  }
}
