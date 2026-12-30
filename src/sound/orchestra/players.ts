/*
 * The instruments that Waldo's dad has paid for: each note is made once, out of simple waves, while
 * nobody waits for it.
 */

const RATE = 32000
const TAU = Math.PI * 2

export type Instrument =
  | ("violins" | "cello" | "horns" | "choir" | "flute")
  | ("piano" | "harp" | "celesta" | "timpani" | "swell" | "crash")

type Making = Readonly<{
  context: OfflineAudioContext
  hertz: number
  seconds: number
  noise: () => AudioBufferSourceNode
}>
type Maker = Readonly<{
  seconds: number
  make: (making: Making) => AudioNode
}>

const gainOf = (context: BaseAudioContext, value: number) => {
  const gain = context.createGain()
  gain.gain.value = value
  return gain
}
const filterOf = (
  context: BaseAudioContext,
  type: BiquadFilterType,
  hertz: number,
  { q = 0.7, by = 0 } = {},
) => {
  const filter = context.createBiquadFilter()
  filter.type = type
  filter.frequency.value = Math.min(hertz, RATE / 2 - 100)
  filter.Q.value = q
  filter.gain.value = by
  return filter
}

/** Many who play or sing the same note, each a little differently. */
const crowd = (
  { context, hertz, seconds }: Making,
  {
    count,
    apart,
    waver,
    type = "sawtooth",
  }: Readonly<{
    count: number
    /** In cents: how far they are from each other, and how far each goes up and down. */
    apart: number
    waver: number
    type?: OscillatorType
  }>,
) => {
  const all = gainOf(context, 1 / Math.sqrt(count))
  for (let i = 0; i < count; i += 1) {
    const voice = context.createOscillator()
    voice.type = type
    voice.frequency.value = hertz
    const spread = count > 1 ? (i / (count - 1)) * 2 - 1 : 0
    voice.detune.value = spread * apart
    const vibrato = context.createOscillator()
    vibrato.frequency.value = 4.7 + ((i * 0.37) % 1) * 1.2
    // Nobody begins with it.
    const much = gainOf(context, 0)
    much.gain.linearRampToValueAtTime(waver * 0.3, 0.25)
    much.gain.linearRampToValueAtTime(waver, 0.9)
    vibrato.connect(much).connect(voice.detune)
    // They don't start at the same point of the wave.
    const late = context.createDelay(0.1)
    late.delayTime.value = ((i * 0.618) % 1) * 0.03
    voice.connect(late).connect(all)
    voice.start()
    vibrato.start(0)
    voice.stop(seconds)
    vibrato.stop(seconds)
  }
  return all
}

/** What is struck: [times its pitch, how loud, for how many seconds it rings] */
type Ring = readonly [times: number, loud: number, seconds: number]
const struck = (
  { context, hertz, seconds, noise }: Making,
  rings: readonly Ring[],
  { apart = 0, knock = 0 } = {},
) => {
  const all = gainOf(context, 1)
  for (const [times, loud, long] of rings) {
    if (hertz * times > RATE * 0.45) continue
    for (const side of apart ? [-1, 1] : [0]) {
      const ring = context.createOscillator()
      ring.frequency.value = hertz * times
      ring.detune.value = side * apart
      const fade = gainOf(context, 0)
      const part = loud / (apart ? 2 : 1)
      fade.gain.setValueAtTime(0, 0)
      fade.gain.linearRampToValueAtTime(part, 0.004)
      fade.gain.setTargetAtTime(0, 0.004, long)
      ring.connect(fade).connect(all)
      ring.start()
      ring.stop(seconds)
    }
  }
  if (knock > 0) {
    const source = noise()
    const soft = filterOf(context, "lowpass", Math.min(2400, hertz * 5))
    const fade = gainOf(context, knock)
    fade.gain.setTargetAtTime(0, 0, 0.012)
    source.connect(soft).connect(fade).connect(all)
    source.start()
  }
  return all
}

/** The higher a string, the sooner it is silent, and its highest tones go first. */
const stringRings = (
  hertz: number,
  { count, dull, long, stiff }: Readonly<Record<string, number>>,
): Ring[] =>
  Array.from({ length: count }, (_, index) => {
    const n = index + 1
    const times = n * Math.sqrt(1 + stiff * n * n)
    const loud = 1 / n ** dull
    return [times, loud, (long * (220 / hertz) ** 0.45) / (1 + 0.32 * index)]
  })

const MAKERS: Readonly<Record<Instrument, Maker>> = {
  violins: {
    seconds: 3.3,
    make: (making) => {
      const { context, hertz } = making
      const warm = filterOf(context, "lowpass", Math.min(5200, 900 + hertz * 4))
      crowd(making, { count: 7, apart: 11, waver: 13 }).connect(warm)
      const body = filterOf(context, "peaking", 480, { q: 0.9, by: 3 })
      const soft = filterOf(context, "highshelf", 2600, { by: -3 })
      warm.connect(body).connect(soft)
      return soft
    },
  },
  cello: {
    seconds: 3.3,
    make: (making) => {
      const { context, hertz } = making
      const warm = filterOf(context, "lowpass", Math.min(2600, 500 + hertz * 5))
      const body = filterOf(context, "peaking", 240, { q: 1.1, by: 4 })
      crowd(making, { count: 3, apart: 6, waver: 15 })
        .connect(warm)
        .connect(body)
      return body
    },
  },
  horns: {
    seconds: 3.3,
    make: (making) => {
      const { context, hertz } = making
      const bell = filterOf(context, "lowpass", hertz * 1.5, { q: 0.9 })
      // They open up as somebody blows.
      bell.frequency.setValueAtTime(hertz * 1.5, 0)
      bell.frequency.linearRampToValueAtTime(hertz * 4.5, 0.22)
      bell.frequency.setTargetAtTime(hertz * 3.2, 0.3, 0.6)
      crowd(making, { count: 4, apart: 6, waver: 4 }).connect(bell)
      return bell
    },
  },
  choir: {
    seconds: 3.3,
    make: (making) => {
      const { context } = making
      const singers = crowd(making, { count: 8, apart: 9, waver: 16 })
      const all = gainOf(context, 1)
      // "Aah."
      for (const [hertz, q, loud] of [
        [620, 4, 1],
        [1050, 6, 0.6],
        [2700, 9, 0.16],
      ]) {
        const mouth = filterOf(context, "bandpass", hertz, { q })
        singers.connect(mouth).connect(gainOf(context, loud)).connect(all)
      }
      const chest = filterOf(context, "lowpass", 480)
      singers.connect(chest).connect(gainOf(context, 0.35)).connect(all)
      return all
    },
  },
  flute: {
    seconds: 3.3,
    make: (making) => {
      const { context, hertz, noise } = making
      const all = gainOf(context, 1)
      for (const [times, loud] of [
        [1, 1],
        [2, 0.22],
        [3, 0.09],
      ]) {
        const each = { ...making, hertz: hertz * times }
        const shape = { count: 1, apart: 0, waver: 16, type: "sine" } as const
        crowd(each, shape).connect(gainOf(context, loud)).connect(all)
      }
      const breath = noise()
      const air = filterOf(context, "bandpass", hertz * 1.5, { q: 1.2 })
      breath.connect(air).connect(gainOf(context, 0.05)).connect(all)
      breath.start()
      return all
    },
  },
  piano: {
    seconds: 3.4,
    make: (making) => {
      const shape = { count: 14, dull: 1.45, long: 1.25, stiff: 0.00035 }
      const rings = stringRings(making.hertz, shape)
      return struck(making, rings, { apart: 0.9, knock: 0.12 })
    },
  },
  harp: {
    seconds: 2.4,
    make: (making) => {
      const shape = { count: 8, dull: 1.8, long: 0.75, stiff: 0.0001 }
      const rings = stringRings(making.hertz, shape)
      return struck(making, rings, { knock: 0.04 })
    },
  },
  celesta: {
    seconds: 2.4,
    make: (making) =>
      struck(making, [
        [1, 1, 0.7],
        [2, 0.1, 0.5],
        [4, 0.16, 0.22],
        [6.3, 0.05, 0.07],
      ]),
  },
  timpani: {
    seconds: 2.4,
    make: (making) =>
      struck(
        making,
        [
          [1, 1, 0.6],
          [1.5, 0.5, 0.4],
          [1.98, 0.3, 0.3],
          [2.44, 0.18, 0.2],
        ],
        { knock: 0.5 },
      ),
  },
  swell: {
    seconds: 1.6,
    make: ({ context, noise }) => {
      const source = noise()
      const high = filterOf(context, "highpass", 4200)
      const rise = gainOf(context, 0)
      rise.gain.setValueAtTime(0.001, 0)
      rise.gain.exponentialRampToValueAtTime(1, 1.22)
      rise.gain.setTargetAtTime(0, 1.22, 0.1)
      source.connect(high).connect(rise)
      source.start()
      return rise
    },
  },
  crash: {
    seconds: 3.2,
    make: ({ context, noise }) => {
      const source = noise()
      const high = filterOf(context, "highpass", 3200)
      const fade = gainOf(context, 1)
      fade.gain.setTargetAtTime(0, 0.005, 0.7)
      source.connect(high).connect(fade)
      source.start()
      return fade
    },
  },
}

/** Whether it sounds for as long as it is played, and not for as long as it rings. */
export const isHeld = (name: Instrument) =>
  ["violins", "cello", "horns", "choir", "flute"].includes(name)

const PEAK = 0.8

/** One note of it. It is made beside the game, which doesn't stop for it. */
export const noteOf = async (
  name: Instrument,
  pitch: number,
): Promise<AudioBuffer> => {
  const { seconds, make } = MAKERS[name]
  const context = new OfflineAudioContext(1, seconds * RATE, RATE)
  const noise = () => {
    const buffer = context.createBuffer(1, seconds * RATE, RATE)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = Math.random() * 2 - 1
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    return source
  }
  const hertz = 440 * 2 ** ((pitch - 69) / 12)
  make({ context, hertz, seconds, noise }).connect(context.destination)
  const buffer = await context.startRendering()
  // All are as loud as each other, and end softly.
  const samples = buffer.getChannelData(0)
  let most = 0
  for (const sample of samples) most = Math.max(most, Math.abs(sample))
  const fade = 0.15 * RATE
  for (let i = 0; i < samples.length; i += 1) {
    const end = Math.min(1, (samples.length - i) / fade)
    samples[i] *= (PEAK / most) * Math.sin((end * TAU) / 4)
  }
  return buffer
}
