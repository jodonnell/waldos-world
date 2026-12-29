/*
 * The band while all four kids draw at once. It still plays Waldo's piece, but whoever is
 * winning drags it their way. Dash wants the song of an anime, and has plugged the kazoos
 * into an amplifier. Morgan wants free jazz. Juno has them play it slowly and without a
 * single mistake, which is worse. With Benji all of it slides and hiccups. And if all four
 * want it at once, they snatch it from each other.
 */
import { STYLES, type Style } from "@/src/sim/chimera"
import type { Crew } from "@/src/sim/crew"
import type { Cue } from "@/src/sim/duel"
import { isHeld, noteOf, type Instrument } from "./instruments"
import { createKids } from "./kids"
import { ROUND, startOf, type Part, type Section } from "./score"

type Way = Readonly<{
  /** How fast it is, and by how many half tones it is higher. */
  pace: number
  key: number
  /** What they play again and again. */
  section: Section
  /** How late every second eighth is. */
  swing: number
  /** How much goes through the amplifier, and how large the room is. */
  amp: number
  room: number
}>
const WAYS: Readonly<Record<Style, Way>> = {
  anime: {
    pace: 1.42,
    key: 3,
    section: "shout",
    swing: 0,
    amp: 0.8,
    room: 0.5,
  },
  abstract: {
    pace: 1.05,
    key: 0,
    section: "bridge",
    swing: 0.3,
    amp: 0,
    room: 0.8,
  },
  real: { pace: 0.62, key: -5, section: "verse", swing: 0, amp: 0, room: 4 },
  weird: {
    pace: 0.92,
    key: -2,
    section: "reply",
    swing: 0.45,
    amp: 0,
    room: 1.2,
  },
}
/** So many eighths of its part are played again and again. */
const LONG = 64
/** Who has it next while they fight over it. */
const SNATCHES: readonly Style[] = [
  ...(["anime", "weird", "abstract", "anime"] as const),
  ...(["real", "weird", "anime", "abstract"] as const),
]
/** Each time around, all of it is higher, but no higher than this. */
const HIGHEST = 9

const EIGHTH = 0.1875
/** Notes are made ready so long before they are heard. */
const AHEAD = 0.2
const VOLUME = 0.3
const UNDER_WALDO = 0.6
const BLUES = [0, 3, 5, 6, 7, 10]
const WRONG = [-11, -6, -1, 1, 6, 11, 13]
/** What Dot hits: the big pot, the lid of a jar, and so on. */
const DEEP = 41
const SNAP = 60
const TICK = 79
const FILL = [60, 67, 79, 60, 72, 79, 84, 88]

type Seat = readonly [
  plays: Instrument,
  volume: number,
  pan: number,
  room: number,
]
const SEATS: Readonly<Record<Part, Seat>> = {
  kazoo: ["kazoo", 0.3, 0, 0.15],
  pots: ["pot", 0.36, 0.3, 0.13],
  lid: ["lid", 0.1, -0.4, 0.2],
  toyPiano: ["toyPiano", 0.29, -0.3, 0.2],
  recorder: ["recorder", 0.16, 0.45, 0.3],
  secondKazoo: ["kazoo", 0.135, -0.5, 0.2],
  lowKazoo: ["kazoo", 0.29, 0, 0.05],
  thirdKazoo: ["kazoo", 0.15, 0.5, 0.2],
}
/** One is made for so many half tones, and goes faster or slower for those between. */
const APART = 3
const LOWEST = 27
const TOP = 99

/** By then they can play it. */
const GOOD = Object.fromEntries(
  ["nash", "dot", "winnie", "gus", "mo", "flo", "tiny"].map((who) => [
    who,
    1e5,
  ]),
) as unknown as Crew

/** One note, with when it is heard. */
type Sound = Readonly<{
  part: Part
  at: number
  pitch: number
  /** In eighths. */
  long: number
  loud: number
  /** Where it slides to. */
  to?: number
  /** By how many half tones it goes up and down. */
  wobble?: number
}>
/** What an eighth is made of. */
type Eighth = Readonly<{
  at: number
  /** In seconds. */
  long: number
  /** How many have been played since somebody took over. */
  place: number
  wild: number
  /** By how much all of it is higher. */
  rise: number
}>

const hit = (part: Part, at: number, pitch: number, loud: number): Sound => ({
  part,
  at,
  pitch,
  loud,
  long: 1,
})
const crash = (at: number) => [
  hit("lid", at, 74, 2.6),
  hit("lid", at + 0.02, 69, 2),
  hit("pots", at, DEEP, 1.4),
]
const fill = (at: number, long: number, count: number) =>
  Array.from({ length: count }, (_, index) =>
    hit(
      "pots",
      at + (index * long) / 4,
      FILL[index % FILL.length],
      0.5 + (index / count) * 0.7,
    ),
  )

/** What each of them makes out of the notes of an eighth. */
const createStyles = (random: () => number) => {
  const oneOf = <Each>(all: readonly Each[]) =>
    all[Math.floor(random() * all.length)]

  const change: Readonly<
    Record<Style, (notes: readonly Sound[], eighth: Eighth) => Sound[]>
  > = {
    // Everything at once, with a gallop under it.
    anime(notes, { at, long, place, wild, rise }) {
      const beat = place % 8
      const isRun = random() < 0.2 + wild * 0.5
      const top = 81 + WAYS.anime.key + rise + oneOf(BLUES)
      return [
        ...notes.flatMap((note): Sound[] => {
          if (note.part !== "kazoo") return [note]
          const wobble = note.long >= 2 ? 0.35 : undefined
          const { pitch } = note
          return [
            { ...note, loud: note.loud * 1.3, wobble },
            { ...note, part: "secondKazoo", pitch: pitch - 5, loud: 0.9 },
            { ...note, part: "toyPiano", pitch: pitch + 12, loud: 0.5 },
          ]
        }),
        hit("pots", at, beat % 2 ? SNAP : DEEP, 0.9),
        hit("pots", at + long / 2, TICK, 0.45),
        ...(beat === 0 ? [hit("lid", at, 74, 1.3)] : []),
        ...(isRun ? [0, 1, 2, 3] : []).map((index) => ({
          ...hit("recorder", at + (index * long) / 4, top - index * 2, 0.8),
          long: 0.25,
        })),
      ]
    },
    // Any note but the right one, and nobody agrees where the beat is.
    abstract(notes, { at, long, wild }) {
      const sounds = notes.flatMap((note): Sound[] => {
        if (random() < 0.35 + wild * 0.2) return []
        const isStrange = random() < 0.3 + wild * 0.5
        const isOff = isStrange && note.part !== "pots"
        return [
          {
            ...note,
            at: note.at + (isStrange ? random() * long : 0),
            pitch: note.pitch + (isOff ? oneOf(WRONG) : 0),
            loud: note.loud * (0.4 + random()),
            long: note.long * (0.3 + random() * 0.9),
          },
        ]
      })
      if (random() < 0.25 + wild * 0.35) {
        const low = 60 + Math.floor(random() * 20)
        const when = at + (long / 2) * Math.floor(random() * 2)
        for (const by of [0, 1, 2, 6]) {
          sounds.push(hit("toyPiano", when, low + by, 0.9))
        }
      }
      if (random() < 0.12 + wild * 0.2) {
        sounds.push({
          ...hit("recorder", at, 88 + random() * 8, 1),
          to: 72 + random() * 6,
          long: 1 + random() * 2,
        })
      }
      if (random() < 0.15 + wild * 0.3) {
        const count = 3 + Math.floor(random() * 5)
        sounds.push(...fill(at + random() * long, long, count))
      }
      return sounds
    },
    // Only the piano and one voice far away, and every note is right.
    real(notes, { at, place, wild, rise }) {
      const beat = place % 8
      const sounds = notes.flatMap((note): Sound[] => {
        const { part, pitch, loud } = note
        if (part === "toyPiano") return [{ ...note, loud: loud * 0.8 }]
        if (part === "kazoo") {
          return [{ ...note, part: "recorder", pitch: pitch + 12, loud: 0.75 }]
        }
        if (part !== "lowKazoo" || beat !== 0) return []
        return [{ ...note, long: 7, loud: 0.6 }]
      })
      // A heart.
      if (beat < 2) sounds.push(hit("pots", at, 34, beat ? 0.7 : 1.1))
      if (wild > 0.4 && beat === 4) {
        const pitch = 81 + WAYS.real.key + rise
        const high = hit("thirdKazoo", at, pitch, 0.35 * wild)
        sounds.push({ ...high, to: pitch + 1.5, long: 4 })
      }
      return sounds
    },
    // It slides into everything, burps on the beat, and hiccups.
    weird(notes, { at, long, place, wild, rise }) {
      const key = WAYS.weird.key + rise
      const sounds = notes.flatMap((note): Sound[] => {
        const { part, pitch } = note
        if (part === "lid") return []
        if (!isHeld(SEATS[part][0])) {
          const isHigh = random() < wild * 0.3
          return [{ ...note, pitch: pitch + (isHigh ? 12 : 0) }]
        }
        const from = (random() < 0.5 ? -4 : 5) * (0.5 + wild)
        return [
          {
            ...note,
            pitch: pitch + from,
            to: pitch + (random() - 0.5) * wild * 3,
            long: note.long * 1.15,
          },
        ]
      })
      if ([0, 3, 6].includes(place % 8)) {
        const burp = hit("lowKazoo", at, 40 + key, 1.4)
        sounds.push({ ...burp, to: 28 + key, long: 1.4 })
      }
      if (random() < 0.15 + wild * 0.3) {
        const hiccup = hit("thirdKazoo", at + long / 2, 70, 1.2)
        sounds.push({ ...hiccup, to: 94, long: 0.4 })
      }
      if (random() < 0.1 + wild * 0.2) {
        const wail = hit("secondKazoo", at, 64 + random() * 12, 1)
        sounds.push({ ...wail, long: 3, wobble: 4 })
      }
      return sounds
    },
  }
  return change
}

/** The drums stay the same with all of them, or it would only be noise. */
const beatOf = ({ at, long, place }: Eighth) => [
  ...(place % 4 === 0 ? [hit("pots", at, DEEP, 1.3)] : []),
  ...(place % 4 === 2 ? [hit("pots", at, SNAP, 1.2)] : []),
  hit("pots", at + long / 2, TICK, 0.5),
]

/** A hall, of which each gets as much as they like. */
const hallOf = (context: BaseAudioContext, random: () => number) => {
  const length = Math.round(2.2 * context.sampleRate)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (const channel of [0, 1]) {
    const samples = buffer.getChannelData(channel)
    let soft = 0
    for (let i = 0; i < length; i += 1) {
      soft += 0.3 * (random() * 2 - 1 - soft)
      samples[i] = soft * Math.exp((-6 * i) / length)
    }
  }
  const hall = context.createConvolver()
  hall.buffer = buffer
  return hall
}

const createSeats = (
  context: BaseAudioContext,
  out: AudioNode,
  random: () => number,
) => {
  const all = context.createGain()
  all.gain.value = VOLUME
  const clean = context.createGain()
  clean.connect(all)

  const amp = context.createGain()
  amp.gain.value = 0
  const drive = context.createWaveShaper()
  drive.curve = Float32Array.from({ length: 1025 }, (_, index) =>
    Math.tanh((index / 512 - 1) * 9),
  )
  drive.oversample = "2x"
  const box = context.createBiquadFilter()
  box.type = "lowpass"
  box.frequency.value = 3400
  const driven = context.createGain()
  driven.gain.value = 0.2
  amp.connect(drive).connect(box).connect(driven).connect(all)

  const hall = hallOf(context, random)
  const wet = context.createGain()
  hall.connect(wet).connect(all)
  all.connect(out)

  const seats = Object.fromEntries(
    Object.entries(SEATS).map(([part, [plays, volume, side, room]]) => {
      const own = context.createGain()
      own.gain.value = volume
      const pan = context.createStereoPanner()
      pan.pan.value = side
      const send = context.createGain()
      send.gain.value = room
      own.connect(pan).connect(clean)
      own.connect(send).connect(hall)
      if (plays === "kazoo") own.connect(amp)
      return [part, own]
    }),
  ) as Record<Part, GainNode>
  return { all, clean, amp, wet, seats }
}

export const createWildBand = (
  context: BaseAudioContext,
  out: AudioNode,
  random: () => number = Math.random,
) => {
  const { all, clean, amp, wet, seats } = createSeats(context, out, random)
  const kids = createKids(random)
  const styles = createStyles(random)

  const made = new Map<string, AudioBuffer>()
  const bufferOf = (name: Instrument, pitch: number) => {
    const key = `${name} ${pitch}`
    const buffer = made.get(key) ?? noteOf(context, name, pitch)
    made.set(key, buffer)
    return buffer
  }
  const needed: [Instrument, number][] = [
    ["lid", 75],
    ["lid", 69],
  ]
  for (let pitch = LOWEST; pitch <= TOP; pitch += APART) {
    for (const name of ["recorder", "toyPiano", "pot", "kazoo"] as const) {
      needed.push([name, pitch])
    }
  }

  const sound = (
    { part, at, pitch, long, loud, to, wobble }: Sound,
    eighth: number,
    now: number,
  ) => {
    const [plays] = SEATS[part]
    const start = Math.max(now, at)
    const end = start + long * eighth * 0.95
    const nearest = Math.round(pitch / APART) * APART
    const rateOf = (each: number) => 2 ** ((each - nearest) / 12)
    const source = context.createBufferSource()
    source.buffer = bufferOf(plays, nearest)
    const { playbackRate } = source
    playbackRate.setValueAtTime(rateOf(pitch), start)
    if (to !== undefined) {
      const there = Math.max(end, start + 0.05)
      playbackRate.exponentialRampToValueAtTime(rateOf(to), there)
    }
    if (wobble) {
      for (let i = 1; i < 8; i += 1) {
        const each = rateOf(pitch + (i % 2 === 1 ? wobble : -wobble))
        const when = start + ((end - start) * i) / 8
        playbackRate.linearRampToValueAtTime(each, when)
      }
    }
    const gain = context.createGain()
    gain.gain.setValueAtTime(loud, start)
    source.start(start)
    if (isHeld(plays)) {
      gain.gain.setValueAtTime(loud, end)
      gain.gain.setTargetAtTime(0, end, 0.03)
      source.stop(end + 0.2)
    }
    source.connect(gain).connect(seats[part])
  }

  /** Who has the song, how often it was snatched, and how far they are in it. */
  let style: Style = STYLES[0]
  let lead: Cue["lead"] = null
  let snatched = 0
  let rise = 0
  let place = 0
  let played = 0
  /** With Morgan each bar goes at another speed. */
  let lurch = 1
  let due = 0

  /** The song stops dead, or somebody has grabbed it. */
  const follow = (next: Cue["lead"], at: number, volume: number) => {
    if (next === lead) return
    if (next === null) all.gain.setTargetAtTime(0, at, 0.05)
    else {
      if (lead === null) all.gain.setTargetAtTime(volume, at, 0.01)
      for (const each of crash(at)) sound(each, EIGHTH, at)
      place = 0
      snatched = 0
      rise = 0
    }
    lead = next
  }
  const snatch = (at: number, wild: number) => {
    if (place % (wild > 0.75 ? 4 : 8) !== 0) return
    style = SNATCHES[snatched % SNATCHES.length]
    snatched += 1
    if (snatched % 4 !== 0) return
    rise = Math.min(HIGHEST, rise + 1)
    for (const each of crash(at)) sound(each, EIGHTH, at)
  }
  const paceOf = (isFought: boolean, wild: number) => {
    if (isFought) {
      const pace = 1.2 + wild * 0.35 + rise * 0.02
      return pace * (style === "real" ? 0.75 : 1)
    }
    const { pace } = WAYS[style]
    return pace * (1 + wild * 0.12) * (style === "abstract" ? lurch : 1)
  }
  /** What the score says for this eighth, in their key. */
  const read = (at: number, long: number): Sound[] => {
    const { section, key } = WAYS[style]
    // Rounds later, so that all of them have joined in long ago.
    const from = ROUND * 4 + startOf(section) + (place % LONG)
    return kids.play(from, GOOD).map(({ part, note }) => ({
      part,
      at: at + (note[0] - from) * long,
      pitch: note[1] + (part === "pots" || part === "lid" ? 0 : key + rise),
      long: note[2],
      loud: note[3],
    }))
  }

  const playEighth = (at: number, wild: number) => {
    const isFought = lead === "all"
    if (lead === "all") snatch(at, wild)
    else if (lead) style = lead
    if (place % 8 === 0) lurch = 0.8 + random() * 0.5
    const way = WAYS[style]
    const long = EIGHTH / paceOf(isFought, wild)

    const much = 0.35 + 0.65 * wild * (style === "anime" ? 1 : 0.5)
    amp.gain.setTargetAtTime(isFought ? much : way.amp, at, 0.02)
    clean.gain.setTargetAtTime(way.amp > 0 && !isFought ? 0.7 : 1, at, 0.02)
    wet.gain.setTargetAtTime(0.5 * (isFought ? 0.7 : way.room), at, 0.05)

    const late = played % 2 === 1 ? way.swing * long : 0
    const eighth: Eighth = { at: at + late, long, place, wild, rise }
    const sounds = styles[style](read(eighth.at, long), eighth)
    if (isFought) sounds.push(...beatOf(eighth))
    if (isFought && place % 32 === 28) sounds.push(...fill(at, long, 16))
    for (const each of sounds) sound(each, long, at)
    place += 1
    played += 1
    return long
  }

  let volume = VOLUME
  return {
    /** Makes one more note that will be needed, as all at once would take too long. */
    prepare() {
      const next = needed.pop()
      if (next) bufferOf(...next)
    },
    /** Call it again and again. `now` is only given to record it. */
    play(cue: Cue, hasWaldo: boolean, now = context.currentTime) {
      const wanted = hasWaldo ? VOLUME * UNDER_WALDO : VOLUME
      if (wanted !== volume) {
        volume = wanted
        if (lead) all.gain.setTargetAtTime(volume, now, 0.15)
      }
      if (due < now) due = now + 0.04
      while (due < now + AHEAD) {
        follow(cue.lead, due, volume)
        due += lead === null ? EIGHTH : playEighth(due, cue.wild)
      }
    },
  }
}
