import type { Crew } from "@/src/sim/crew"
import { isHeld, noteOf, type Instrument } from "./instruments"
import { createKids, type Played } from "./kids"
import { PARTS, type Part } from "./score"

const SECONDS_PER_STEP = 0.1875
/** Every second step is late by this share of one. */
const SWING = 0.3
/** Notes are made ready so long before they are heard. */
const AHEAD = 0.2

type Seat = Readonly<{
  plays: Instrument
  volume: number
  /** From -1 on the left to 1 on the right. */
  pan: number
  /** How much of it goes to the room. */
  room: number
}>
const SEATS: Readonly<Record<Part, Seat>> = {
  kazoo: { plays: "kazoo", volume: 0.3, pan: 0, room: 0.15 },
  pots: { plays: "pot", volume: 0.36, pan: 0.3, room: 0.13 },
  lid: { plays: "lid", volume: 0.1, pan: -0.4, room: 0.2 },
  toyPiano: { plays: "toyPiano", volume: 0.29, pan: -0.3, room: 0.2 },
  recorder: { plays: "recorder", volume: 0.16, pan: 0.45, room: 0.3 },
  secondKazoo: { plays: "kazoo", volume: 0.135, pan: -0.5, room: 0.2 },
  lowKazoo: { plays: "kazoo", volume: 0.29, pan: 0, room: 0.05 },
  thirdKazoo: { plays: "kazoo", volume: 0.15, pan: 0.5, room: 0.2 },
}

/** How loud all of them are, also while Waldo talks. */
const VOLUME = 0.28
const UNDER_WALDO = 0.6

/** A living room. */
const roomOf = (context: BaseAudioContext) => {
  const length = Math.round(1.1 * context.sampleRate)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (const channel of [0, 1]) {
    const samples = buffer.getChannelData(channel)
    let soft = 0
    for (let i = 0; i < length; i += 1) {
      soft += 0.3 * (Math.random() * 2 - 1 - soft)
      samples[i] = soft * Math.exp((-6 * i) / length)
    }
  }
  const room = context.createConvolver()
  room.buffer = buffer
  return room
}

/** Plays Waldo's piece, with all that goes wrong. */
export const createBand = (context: BaseAudioContext, out: AudioNode) => {
  const kids = createKids(Math.random)
  const all = context.createGain()
  all.gain.value = VOLUME
  const warm = context.createBiquadFilter()
  warm.type = "highshelf"
  warm.frequency.value = 3000
  warm.gain.value = -3.6
  all.connect(warm).connect(out)
  const room = roomOf(context)
  room.connect(all)

  const seats = Object.fromEntries(
    Object.entries(SEATS).map(([part, seat]) => {
      const own = context.createGain()
      own.gain.value = seat.volume
      const pan = context.createStereoPanner()
      pan.pan.value = seat.pan
      const send = context.createGain()
      send.gain.value = seat.room
      own.connect(pan).connect(all)
      own.connect(send).connect(room)
      return [part, own]
    }),
  ) as Record<Part, GainNode>

  const made = new Map<string, AudioBuffer>()
  const bufferOf = (name: Instrument, pitch: number) => {
    const key = `${name} ${pitch}`
    const buffer = made.get(key) ?? noteOf(context, name, pitch)
    made.set(key, buffer)
    return buffer
  }

  /** What they will need sooner or later, those who start first at the end. */
  const needed = (Object.keys(PARTS) as Part[]).reverse().flatMap((part) => {
    const pitches = new Set(PARTS[part].map(([, pitch]) => pitch))
    return [...pitches].map((pitch) => [SEATS[part].plays, pitch] as const)
  })

  const sound = ({ part, note: [, pitch, long, loud] }: Played, at: number) => {
    const { plays } = SEATS[part]
    const nearest = Math.round(pitch)
    const source = context.createBufferSource()
    source.buffer = bufferOf(plays, nearest)
    source.playbackRate.value = 2 ** ((pitch - nearest) / 12)
    const gain = context.createGain()
    gain.gain.setValueAtTime(loud, at)
    let ends: number | undefined
    if (isHeld(plays)) {
      const end = at + long * SECONDS_PER_STEP * 0.96
      gain.gain.setValueAtTime(loud, end)
      gain.gain.setTargetAtTime(0, end, 0.035)
      ends = end + 0.2
    }
    source.connect(gain).connect(seats[part])
    source.start(at)
    if (ends !== undefined) source.stop(ends)
  }

  /** The step that is made ready next, and when it is due. */
  let step = 0
  let due = 0
  let isTalking = false

  return {
    /**
     * Makes one more note that will be needed, as all at once would take too long. Tells
     * whether there was one left.
     */
    prepare() {
      const next = needed.pop()
      if (next) bufferOf(...next)
      return next !== undefined
    },
    /** Call it again and again. While nobody does, they wait. */
    play(hasWaldo: boolean, crew: Crew) {
      const now = context.currentTime
      if (hasWaldo !== isTalking) {
        isTalking = hasWaldo
        const volume = isTalking ? VOLUME * UNDER_WALDO : VOLUME
        all.gain.setTargetAtTime(volume, now, 0.15)
      }
      if (due < now) due = now + 0.05
      while (due < now + AHEAD) {
        for (const played of kids.play(step, crew)) {
          const late = played.note[0] - step + (step % 2 === 1 ? SWING : 0)
          sound(played, Math.max(now, due + late * SECONDS_PER_STEP))
        }
        step += 1
        due += SECONDS_PER_STEP
      }
    },
    /** Waldo has changed something, and nobody told them. */
    stumble: () => kids.stumble(step),
  }
}
