import type { Game, GameEvent } from "@/src/sim/game"
import { isHidden, YELL_STEPS } from "@/src/sim/beast"
import { levelOf } from "@/src/sim/crew"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { isBenji, SCRIPT } from "@/src/sim/lines"
import { lettersSaid } from "@/src/sim/talk"
import { createBand } from "./band/band"
import { momentOf } from "./orchestra/mix"
import { createOrchestra } from "./orchestra/orchestra"
import { createVoice } from "./voice"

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
    tone("triangle", 110, 42, 0.13, 0.32),
  ],
  hit: [
    tone("noise", 1300, 260, 0.07, 0.42),
    tone("triangle", 190, 55, 0.11, 0.42),
    tone("square", 420, 160, 0.03, 0.07),
  ],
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
  inhale: [
    tone("noise", 260, 2600, 0.8, 0.4),
    tone("triangle", 60, 190, 0.8, 0.35),
  ],
  smack: [
    tone("triangle", 150, 34, 0.25, 0.6),
    tone("noise", 900, 200, 0.12, 0.4),
    tone("square", 380, 1300, 0.16, 0.08),
  ],
  slurp: [
    tone("noise", 500, 2600, 0.45, 0.35),
    tone("sawtooth", 130, 520, 0.45, 0.09),
  ],
  pop: [tone("triangle", 300, 900, 0.09, 0.3)],
  gulp: [
    tone("triangle", 260, 48, 0.4, 0.7),
    tone("sine", 90, 190, 0.5, 0.4),
    tone("noise", 420, 90, 0.35, 0.35),
  ],
  chomp: [
    tone("noise", 3600, 300, 0.12, 0.6),
    tone("triangle", 150, 30, 0.4, 0.75),
    tone("square", 1100, 500, 0.05, 0.12),
  ],
  gurgle: [
    tone("sine", 110, 240, 0.5, 0.4),
    tone("noise", 260, 800, 1.2, 0.35),
    tone("triangle", 190, 80, 0.9, 0.3),
  ],
  splash: [
    tone("noise", 1100, 4200, 0.3, 0.45),
    tone("triangle", 120, 260, 0.2, 0.3),
  ],
  creak: [
    tone("sawtooth", 90, 210, 0.5, 0.12),
    tone("sawtooth", 140, 62, 0.95, 0.12),
    tone("noise", 300, 900, 0.5, 0.18),
  ],
  bleugh: [
    tone("sawtooth", 230, 58, 1.1, 0.24),
    tone("noise", 700, 2400, 0.9, 0.6),
    tone("triangle", 140, 40, 1, 0.6),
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

/** From this level on, Oscar has a real studio. */
const STUDIO = 6
/** How low and how high he can go. */
const VOICE = { low: 130, high: 720 }
/** Where a mouth rings that says "ee" or "oo", and by how much more if it only blows. */
const EE = [380, 2300]
const OO = [340, 850]
const BREATH = 1.7

/** Waldo makes a sound for one letter in so many. */
const LETTERS_PER_MUMBLE = 3

export type Sound = Readonly<{
  /** Plays what happened in a step. Gives whether Waldo's own voice says what he says. */
  hear: (game: Game, isVoiceOn: boolean) => boolean
  /** Stops all of it where it is, or goes on. */
  hold: (isHeld: boolean) => void
}>

/** Plays what happened in a step, Waldo's voice, and the band. */
export const createSound = (): Sound => {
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
  const orchestra = createOrchestra(context, limit)
  const voice = createVoice(context, limit)

  // A browser stays silent until the player has clicked or pressed a key.
  let isHeld = false
  const wake = () => {
    if (!isHeld) void context.resume()
  }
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

  /** The same as Oscar does it with his mouth: "pew", "pkhh" and "bwoo". */
  const say = (
    { type, from, to, seconds, volume }: Tone,
    part: number,
    pitched: number,
  ) => {
    const now = context.currentTime
    const isBreath = type === "noise"
    const long = Math.max(isBreath ? 0.09 : 0.14, Math.min(1.2, seconds * 1.2))
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(volume * part * 2.2, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.001, now + long)
    gain.connect(out)
    const source = isBreath
      ? context.createBufferSource()
      : context.createOscillator()
    if (source instanceof AudioBufferSourceNode) source.buffer = noise
    else {
      source.type = "sawtooth"
      const { low, high } = VOICE
      const sung = (hertz: number) =>
        Math.max(low, Math.min(high, hertz)) * pitched
      source.frequency.setValueAtTime(sung(from), now)
      source.frequency.exponentialRampToValueAtTime(sung(to), now + long)
    }
    // His mouth opens or closes as it goes up or down.
    const shapes = from > to ? [EE, OO] : [OO, EE]
    shapes[0].forEach((hertz, index) => {
      const mouth = context.createBiquadFilter()
      mouth.type = "bandpass"
      mouth.Q.value = isBreath ? 2 : 5
      const wide = isBreath ? BREATH : 1
      mouth.frequency.setValueAtTime(hertz * wide, now)
      const end = shapes[1][index] * wide
      mouth.frequency.exponentialRampToValueAtTime(end, now + long * 0.8)
      source.connect(mouth).connect(gain)
    })
    source.start(now)
    source.stop(now + long)
  }

  /** A nasal little voice, at a pitch that goes with the letter. */
  const mumble = (letter: string, isLoud: boolean, higher = 1) => {
    const pitch = higher * 250 + (letter.toLowerCase().charCodeAt(0) % 13) * 14
    play({
      type: "sawtooth",
      from: isLoud ? pitch * 1.3 : pitch,
      to: pitch * 0.85,
      seconds: 0.09,
      volume: isLoud ? 0.11 : 0.07,
    })
  }

  const hear = (game: Game, isVoiceOn: boolean): boolean => {
    // Whoever plays with a pad may never press a key.
    if (context.state === "suspended" && navigator.userActivation.hasBeenActive)
      wake()
    if (!band.prepare()) orchestra.prepare()
    if (context.state !== "running") return voice.isSaying(game.talk.said)
    const real = Math.min(1, (levelOf(game.crew, "oscar") - 1) / (STUDIO - 1))
    for (const event of new Set(game.events)) {
      const pitched = 0.92 + Math.random() * 0.16
      const tones = TONES[event]
      if (event === "levelUp") {
        for (const each of tones) play(each)
        continue
      }
      for (const each of tones) {
        if (real > 0) play({ ...each, volume: each.volume * real }, pitched)
        if (real < 1) say(each, 1 - real, pitched)
      }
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
    const moment = orchestra.isReady() ? momentOf(game) : null
    if (moment) orchestra.play(moment, said !== null)
    else if (!isCalling && !isReal) band.play(said !== null, game.crew)
    if (isReal && isHidden(beast)) {
      for (const { at, beat } of HEART) {
        if (game.step % HEART_EVERY === at) play(beat)
      }
    }
    // He only mumbles what nobody has recorded.
    const isSaid = voice.say(isVoiceOn ? said : null, game.step)
    if (isSaid || !said) return isSaid
    const count = lettersSaid(said, game.step)
    if (count === lettersSaid(said, game.step - 1)) return false
    const letter = said.text[count - 1]
    if (count % LETTERS_PER_MUMBLE === 0 && /[a-z]/i.test(letter)) {
      mumble(
        letter,
        letter === letter.toUpperCase(),
        isBenji(said.text) ? 1.5 : 1,
      )
    }
    return false
  }

  return {
    hear,
    hold(next) {
      isHeld = next
      if (isHeld) void context.suspend()
      else wake()
    },
  }
}
