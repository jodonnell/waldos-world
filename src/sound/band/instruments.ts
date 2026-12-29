/* What the kids play on, made out of numbers: one note of each, as samples. */

const RATE = 44100
export type Instrument = "kazoo" | "recorder" | "toyPiano" | "pot" | "lid"

const TAU = Math.PI * 2
const near = (value: number, middle: number, width: number) =>
  Math.exp(-(((value - middle) / width) ** 2))

const SIZE = 4096
/** One round of a sound with these harmonics, with none too high to be recorded. */
const waveOf = (loudOf: (harmonic: number) => number, hertz: number) => {
  const wave = new Float64Array(SIZE)
  const most = Math.min(40, Math.floor(15000 / hertz))
  for (let h = 1; h <= most; h += 1) {
    const loud = loudOf(h)
    if (loud === 0) continue
    for (let i = 0; i < SIZE; i += 1) {
      wave[i] += loud * Math.sin((TAU * h * i) / SIZE)
    }
  }
  return wave
}
const at = (wave: Float64Array, phase: number) =>
  wave[Math.floor((phase % 1) * SIZE)]

/** What is hummed or blown: how loud each harmonic is as it starts, and later. */
type Blown = Readonly<{
  dark: (harmonic: number, hertz: number) => number
  bright: (harmonic: number, hertz: number) => number
  cents: readonly number[]
  rise: number
  /** How far under the note it starts, as a share of it. */
  scoop: number
  waver: number
  breath: number
}>
const BLOWN: Readonly<Record<"kazoo" | "recorder", Blown>> = {
  // All nose and buzz, but not so shrill that it hurts
  kazoo: {
    dark: (h, f) =>
      (1 / h ** 1.05) *
      (0.4 + near(h * f, 900, 450) + 0.45 * near(h * f, 2200, 700)) *
      Math.min(1, (4000 / (h * f)) ** 2),
    bright: (h, f) =>
      (1 / h ** 0.7) *
      (0.3 + near(h * f, 1200, 600) + 0.6 * near(h * f, 2600, 800)) *
      Math.min(1, (5000 / (h * f)) ** 2),
    cents: [-6, 7],
    rise: 0.03,
    scoop: 0.05,
    waver: 0.015,
    breath: 0.1,
  },
  recorder: {
    dark: (h) => [0, 1, 0.06, 0.2, 0.03, 0.05][h] ?? 0,
    bright: (h) => [0, 1, 0.06, 0.2, 0.03, 0.05][h] ?? 0,
    cents: [0],
    rise: 0.015,
    scoop: 0,
    waver: 0.0115,
    breath: 0.25,
  },
}
/** Longer than any note that they hold. */
const HELD_SECONDS = 1

const blow = (
  { dark, bright, cents, rise, scoop, waver, breath }: Blown,
  hertz: number,
  random: () => number,
) => {
  const low = waveOf((h) => dark(h, hertz), hertz)
  const high = waveOf((h) => bright(h, hertz), hertz)
  const voices = cents.map((each) => ({
    phase: random(),
    speed: (hertz * 2 ** (each / 1200)) / RATE,
  }))
  const pace = 4.8 + 0.8 * random()
  let air = 0
  return Float32Array.from({ length: HELD_SECONDS * RATE }, (_, i) => {
    const t = i / RATE
    const share = 0.3 + 0.35 * Math.exp(-t / 0.1)
    const bend =
      (1 + waver * Math.min(1, t / 0.5) * Math.sin(TAU * pace * t)) *
      (1 - scoop * Math.exp(-t / 0.035))
    let sum = 0
    for (const voice of voices) {
      voice.phase += voice.speed * bend
      sum += at(low, voice.phase) * (1 - share) + at(high, voice.phase) * share
    }
    air += 0.2 * (random() * 2 - 1 - air)
    return (sum + breath * air) * Math.min(1, t / rise)
  })
}

/** What is struck, and rings out of tune: [times its pitch, how loud, for how long] */
const STRUCK: Readonly<
  Record<"toyPiano" | "pot" | "lid", readonly (readonly number[])[]>
> = {
  toyPiano: [
    [1, 1, 0.28],
    [2.93, 0.55, 0.12],
    [5.6, 0.35, 0.05],
    [8.1, 0.2, 0.02],
  ],
  pot: [
    [1, 1, 0.12],
    [1.52, 0.8, 0.09],
    [2.31, 0.7, 0.07],
    [3.4, 0.5, 0.04],
    [5.1, 0.3, 0.03],
  ],
  lid: [
    [1, 0.6, 0.5],
    [1.41, 0.8, 0.45],
    [2.17, 0.7, 0.35],
    [2.83, 0.8, 0.3],
    [4.2, 0.6, 0.2],
    [6.3, 0.5, 0.12],
  ],
}
const strike = (rings: readonly (readonly number[])[], hertz: number) => {
  const longest = Math.max(...rings.map(([, , seconds]) => seconds))
  return Float32Array.from({ length: 3.5 * longest * RATE }, (_, i) => {
    const t = i / RATE
    const sum = rings.reduce(
      (all, [times, loud, seconds]) =>
        all + loud * Math.sin(TAU * hertz * times * t) * Math.exp(-t / seconds),
      0,
    )
    return sum * Math.min(1, t / 0.001)
  })
}

/** Whether it sounds for as long as it is blown, and not for as long as it rings. */
export const isHeld = (name: Instrument) => name in BLOWN

/** One note of it. */
export const noteOf = (
  context: BaseAudioContext,
  name: Instrument,
  pitch: number,
): AudioBuffer => {
  const hertz = 440 * 2 ** ((pitch - 69) / 12)
  const samples =
    name === "kazoo" || name === "recorder"
      ? blow(BLOWN[name], hertz, Math.random)
      : strike(STRUCK[name], hertz)
  const buffer = context.createBuffer(1, samples.length, RATE)
  buffer.copyToChannel(samples, 0)
  return buffer
}
