import type { Game, GameEvent } from "@/src/sim/game"
import { isHidden, YELL_STEPS } from "@/src/sim/beast"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { SCRIPT } from "@/src/sim/lines"
import { lettersSaid } from "@/src/sim/talk"
import { createBand } from "./band/band"

type Tone = Readonly<{
  type: OscillatorType | "noise"
  from: number
  to: number
  seconds: number
  volume: number
}>

const tone = (
  type: Tone["type"],
  from: number,
  to: number,
  seconds: number,
  volume: number,
): Tone => ({ type, from, to, seconds, volume })

const YELL_SECONDS = YELL_STEPS / STEPS_PER_SECOND

/** What is heard at once for each. A low one under it is what gives it weight. */
const TONES: Readonly<Record<GameEvent, readonly Tone[]>> = {
  jump: [tone("triangle", 260, 560, 0.13, 0.16)],
  dash: [tone("noise", 900, 2600, 0.16, 0.2)],
  shoot: [
    tone("noise", 2600, 500, 0.06, 0.24),
    tone("triangle", 210, 70, 0.08, 0.2),
  ],
  hit: [
    tone("noise", 1300, 260, 0.07, 0.42),
    tone("triangle", 190, 55, 0.11, 0.42),
    tone("square", 420, 160, 0.03, 0.07),
  ],
  burnUp: [tone("noise", 4200, 1500, 0.13, 0.12)],
  hurt: [
    tone("sawtooth", 420, 110, 0.28, 0.18),
    tone("triangle", 130, 40, 0.3, 0.45),
  ],
  die: [tone("triangle", 500, 60, 0.8, 0.25)],
  goonDown: [
    tone("noise", 1800, 120, 0.22, 0.5),
    tone("triangle", 230, 38, 0.3, 0.55),
    tone("square", 620, 90, 0.26, 0.09),
  ],
  reel: [
    tone("sawtooth", 720, 210, 0.42, 0.14),
    tone("triangle", 160, 36, 0.35, 0.55),
    tone("noise", 1500, 200, 0.2, 0.4),
  ],
  spit: [tone("noise", 300, 1200, 0.3, 0.22)],
  throw: [
    tone("noise", 700, 2200, 0.12, 0.2),
    tone("square", 300, 520, 0.08, 0.05),
  ],
  slam: [
    tone("triangle", 120, 30, 0.35, 0.65),
    tone("noise", 700, 80, 0.25, 0.45),
  ],
  crash: [
    tone("noise", 3200, 140, 0.45, 0.5),
    tone("triangle", 170, 32, 0.5, 0.6),
    tone("square", 900, 120, 0.35, 0.08),
  ],
  evolve: [
    tone("sawtooth", 180, 720, 0.4, 0.07),
    tone("square", 360, 1440, 0.4, 0.04),
    tone("triangle", 90, 360, 0.45, 0.25),
  ],
  zip: [
    tone("noise", 1200, 6000, 0.18, 0.35),
    tone("sawtooth", 300, 1500, 0.14, 0.07),
  ],
  charge: [
    tone("sawtooth", 70, 900, YELL_SECONDS, 0.09),
    tone("triangle", 60, 420, YELL_SECONDS, 0.3),
  ],
  beam: [
    tone("sawtooth", 520, 90, 1, 0.16),
    tone("noise", 2600, 500, 1, 0.55),
    tone("triangle", 95, 34, 1, 0.7),
  ],
  growl: [tone("sawtooth", 74, 48, 0.7, 0.2), tone("noise", 180, 90, 0.7, 0.5)],
  rustle: [
    tone("noise", 5200, 2400, 0.6, 0.3),
    tone("noise", 1800, 3400, 0.8, 0.16),
  ],
  roar: [
    tone("sawtooth", 210, 62, 0.75, 0.22),
    tone("noise", 900, 160, 0.75, 0.75),
    tone("triangle", 120, 44, 0.6, 0.5),
  ],
  sizzle: [tone("noise", 5000, 2500, 0.25, 0.16)],
  scribble: [tone("noise", 2200, 3400, 0.4, 0.2)],
  levelUp: [
    tone("square", 520, 1040, 0.22, 0.05),
    tone("triangle", 780, 1560, 0.3, 0.16),
  ],
  win: [
    tone("triangle", 330, 990, 0.7, 0.22),
    tone("triangle", 140, 34, 0.6, 0.55),
    tone("noise", 1600, 90, 0.5, 0.45),
  ],
}

/** All that is heard while the real tiger hides is a heart. */
const HEART = [
  { at: 0, beat: tone("triangle", 66, 38, 0.16, 0.7) },
  { at: 13, beat: tone("triangle", 54, 34, 0.2, 0.5) },
]
const HEART_EVERY = 56

/** Waldo makes a sound for one letter in so many. */
const LETTERS_PER_MUMBLE = 3

/** Plays what happened in a step, Waldo's mumbling, and the band. */
export const createSound = () => {
  const context = new AudioContext()
  const out = context.createGain()
  out.gain.value = 0.7
  // All at once would be too loud: this holds it down.
  const limit = context.createDynamicsCompressor()
  out.connect(limit).connect(context.destination)
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1

  const band = createBand(context, limit)

  // A browser stays silent until the player has clicked or pressed a key.
  const wake = () => void context.resume()
  window.addEventListener("keydown", wake)
  window.addEventListener("pointerdown", wake)

  const play = (
    { type, from, to, seconds, volume }: Tone,
    /** Heard again and again, it is a little higher or lower each time. */
    pitched = 1,
  ) => {
    const now = context.currentTime
    const gain = context.createGain()
    gain.gain.setValueAtTime(volume, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds)
    gain.connect(out)
    const slide = (pitch: AudioParam) => {
      pitch.setValueAtTime(from * pitched, now)
      pitch.exponentialRampToValueAtTime(to * pitched, now + seconds)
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
    band.prepare()
    if (context.state !== "running") return
    for (const event of new Set(game.events)) {
      const pitched = 0.92 + Math.random() * 0.16
      for (const each of TONES[event]) play(each, pitched)
    }
    const { said } = game.talk
    // Whatever Waldo changes, nobody has told the band.
    if (game.events.includes("scribble")) band.stumble()
    const isCalling =
      said?.text === SCRIPT.intro[0] &&
      lettersSaid(said, game.step) < said.text.length
    // Nobody dares to play while the real one is about.
    const { beast } = game
    const isReal = beast?.kind === "tiger" && beast.artist === "real"
    if (!isCalling && !isReal) band.play(said !== null, game.crew)
    if (isReal && isHidden(beast)) {
      for (const { at, beat } of HEART) {
        if (game.step % HEART_EVERY === at) play(beat)
      }
    }
    if (!said) return
    const count = lettersSaid(said, game.step)
    if (count === lettersSaid(said, game.step - 1)) return
    const letter = said.text[count - 1]
    if (count % LETTERS_PER_MUMBLE === 0 && /[a-z]/i.test(letter)) {
      mumble(letter, letter === letter.toUpperCase())
    }
  }
}
