/*
 * What the band has become by the end: for the last tigers of the forest they play Waldo's piece as
 * nobody thought that they could.
 */
import { isHeld, noteOf, type Instrument } from "./players"
import { mixOf, type Moment, type Stage } from "./mix"
import {
  BAR,
  CRASH,
  PARTS,
  ROUND,
  startOf,
  type Part,
  type SectionName,
} from "./song"

const SECONDS_PER_STEP = 0.3
/** Notes are made ready so long before they are heard. */
const AHEAD = 0.2
const VOLUME = 0.56
const UNDER_WALDO = 0.6
/** Nobody is as exact as a machine. */
const LOOSE_SECONDS = 0.014

type Seat = Readonly<{
  plays: Instrument
  volume: number
  /** From -1 on the left to 1 on the right. */
  pan: number
  /** How much of it goes to the hall. */
  hall: number
  /** How softly a note begins and ends, in seconds. */
  rise?: number
  fall?: number
}>
const SEATS: Readonly<Record<Part, Seat>> = {
  tunePiano: { plays: "piano", volume: 0.42, pan: -0.1, hall: 0.35 },
  tuneViolins: {
    plays: "violins",
    volume: 0.23,
    pan: -0.35,
    hall: 0.55,
    rise: 0.09,
    fall: 0.14,
  },
  tuneHorns: {
    plays: "horns",
    volume: 0.24,
    pan: 0.3,
    hall: 0.6,
    rise: 0.06,
    fall: 0.12,
  },
  tuneCelesta: { plays: "celesta", volume: 0.2, pan: 0.25, hall: 0.5 },
  tuneChoir: {
    plays: "choir",
    volume: 0.32,
    pan: 0,
    hall: 0.7,
    rise: 0.12,
    fall: 0.18,
  },
  highViolins: {
    plays: "violins",
    volume: 0.12,
    pan: -0.5,
    hall: 0.65,
    rise: 0.12,
    fall: 0.16,
  },
  piano: { plays: "piano", volume: 0.2, pan: 0.1, hall: 0.3 },
  strings: {
    plays: "violins",
    volume: 0.11,
    pan: 0.2,
    hall: 0.6,
    rise: 0.35,
    fall: 0.35,
  },
  cello: {
    plays: "cello",
    volume: 0.21,
    pan: 0.4,
    hall: 0.45,
    rise: 0.1,
    fall: 0.18,
  },
  bass: {
    plays: "cello",
    volume: 0.2,
    pan: 0.15,
    hall: 0.3,
    rise: 0.1,
    fall: 0.2,
  },
  flute: {
    plays: "flute",
    volume: 0.14,
    pan: -0.2,
    hall: 0.6,
    rise: 0.06,
    fall: 0.1,
  },
  choir: {
    plays: "choir",
    volume: 0.13,
    pan: -0.1,
    hall: 0.75,
    rise: 0.4,
    fall: 0.4,
  },
  harp: { plays: "harp", volume: 0.17, pan: -0.55, hall: 0.5 },
  celesta: { plays: "celesta", volume: 0.12, pan: 0.5, hall: 0.6 },
  timpani: { plays: "timpani", volume: 0.42, pan: 0.05, hall: 0.4 },
  cymbals: { plays: "swell", volume: 0.09, pan: 0.2, hall: 0.4 },
}
const NAMES = Object.keys(PARTS) as Part[]

/** One is made for so many half tones, and goes faster or slower for those between. */
const APART = 3
const nearest = (pitch: number) => Math.round(pitch / APART) * APART
const sampleOf = (part: Part, pitch: number) => {
  const { plays } = SEATS[part]
  if (part !== "cymbals") return [plays, nearest(pitch)] as const
  return [pitch === CRASH ? "crash" : "swell", pitch] as const
}
/** All that they will ever need. */
const NEEDED = new Map(
  NAMES.flatMap((part) =>
    PARTS[part].map(([, pitch]) => {
      const sample = sampleOf(part, pitch)
      return [sample.join(" "), sample] as const
    }),
  ),
)

/** What each has to play in each step of a round. */
const SHEETS = NAMES.map((part) => {
  const sheet: (typeof PARTS)[Part][number][][] = Array.from(
    { length: ROUND },
    () => [],
  )
  for (const note of PARTS[part]) sheet[Math.floor(note[0])].push(note)
  return { part, sheet }
})

/** Where they go as more join in: the last ones come just before the best of it. */
const ENTERS: Readonly<Record<Stage, SectionName>> = {
  alone: "theme",
  together: "theme",
  all: "lift",
}

/** A concert hall, large and warm. */
const hallOf = (context: BaseAudioContext) => {
  const length = Math.round(3.2 * context.sampleRate)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (const channel of [0, 1]) {
    const samples = buffer.getChannelData(channel)
    let soft = 0
    for (let i = 0; i < length; i += 1) {
      const part = i / length
      // What comes back later has lost its high tones.
      soft += (0.5 - 0.42 * part) * (Math.random() * 2 - 1 - soft)
      samples[i] = soft * Math.exp(-6.5 * part) * Math.min(1, i / 900)
    }
  }
  const hall = context.createConvolver()
  hall.buffer = buffer
  return hall
}

export const createOrchestra = (context: BaseAudioContext, out: AudioNode) => {
  const all = context.createGain()
  all.gain.value = VOLUME
  all.connect(out)
  const hall = hallOf(context)
  hall.connect(all)

  const seats = Object.fromEntries(
    NAMES.map((part) => {
      const { volume, pan: side, hall: much } = SEATS[part]
      const own = context.createGain()
      own.gain.value = 0
      const level = context.createGain()
      level.gain.value = volume
      const pan = context.createStereoPanner()
      pan.pan.value = side
      const send = context.createGain()
      send.gain.value = much
      own.connect(level).connect(pan).connect(all)
      level.connect(send).connect(hall)
      return [part, own]
    }),
  ) as Record<Part, GainNode>

  const made = new Map<string, AudioBuffer>()
  const waiting = [...NEEDED.values()]
  let isMaking = false

  const sound = (
    part: Part,
    [, pitch, long, loud]: (typeof PARTS)[Part][number],
    at: number,
  ) => {
    const { rise = 0, fall = 0.25 } = SEATS[part]
    const [plays, base] = sampleOf(part, pitch)
    const buffer = made.get(`${plays} ${base}`)
    if (!buffer) return
    const source = context.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = 2 ** ((pitch - base) / 12)
    const gain = context.createGain()
    const end = at + long * SECONDS_PER_STEP
    if (isHeld(plays)) {
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(loud, at + rise)
    } else gain.gain.setValueAtTime(loud, at)
    // One note goes over into the next.
    gain.gain.setTargetAtTime(0, Math.max(end, at + rise), fall)
    source.connect(gain).connect(seats[part])
    source.start(at)
    source.stop(end + rise + fall * 6)
  }

  let step = 0
  let due = 0
  let volume = VOLUME
  let stage: Stage | null = null
  let mixed = ""
  let isSilent = true

  /** Lets some of them come in, and others fade out. */
  const mix = (moment: Moment, at: number) => {
    const key = `${moment.stage} ${moment.lead} ${moment.wild.toFixed(1)}`
    if (key === mixed) return
    mixed = key
    const now = mixOf(moment)
    for (const part of NAMES) {
      const slowly = moment.lead === null ? 0.12 : 0.45
      seats[part].gain.setTargetAtTime(now[part] ?? 0, at, slowly)
    }
  }

  return {
    /** Makes one more note that will be needed. Call it again and again. */
    prepare() {
      if (isMaking) return
      const next = waiting.pop()
      if (!next) return
      isMaking = true
      const [name, pitch] = next
      const keep = (buffer: AudioBuffer) => made.set(`${name} ${pitch}`, buffer)
      noteOf(name, pitch)
        .then(keep)
        // Without it one note is missing, which is no reason to stop.
        .catch(() => {})
        .finally(() => {
          isMaking = false
        })
    },
    isReady: () => waiting.length === 0 && !isMaking,
    /** Call it again and again. `now` is only given to record it. */
    play(moment: Moment, hasWaldo: boolean, now = context.currentTime) {
      const wanted = hasWaldo ? VOLUME * UNDER_WALDO : VOLUME
      if (wanted !== volume) {
        volume = wanted
        all.gain.setTargetAtTime(volume, now, 0.2)
      }
      if (due < now) due = now + 0.05
      while (due < now + AHEAD) {
        // They go on with the bar in which somebody stopped them.
        const isOver = moment.lead !== null && isSilent
        if (isOver) step -= step % BAR
        isSilent = moment.lead === null
        if (moment.stage !== stage && step % BAR === 0) {
          stage = moment.stage
          step = startOf(ENTERS[stage])
        }
        mix(moment, due)
        if (!isSilent) {
          const place = step % ROUND
          for (const { part, sheet } of SHEETS) {
            for (const note of sheet[place]) {
              const late = (note[0] - place) * SECONDS_PER_STEP
              const loose = Math.random() * LOOSE_SECONDS
              sound(part, note, due + late + loose)
            }
          }
          step += 1
        }
        due += SECONDS_PER_STEP
      }
    },
  }
}
