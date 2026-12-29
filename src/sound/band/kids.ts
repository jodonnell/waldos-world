/*
 * The kids whom Waldo has hired to play his piece. He makes it up as he goes, so each
 * comes in at some time, and how well they play goes by what level they are.
 */
import { levelOf, type Crew, type Member } from "@/src/sim/crew"
import {
  PARTS,
  ROUND,
  sectionAt,
  type Note,
  type Part,
  type Section,
} from "./score"

type Kid = Readonly<{
  who: Member
  /** The step in which they come in. */
  joins: number
  /** By how much of a step they are late at worst, or early if it is under 0. */
  drags: number
  /** Whether they can be out of tune. */
  bends?: boolean
  /** How often the note jumps up at worst. */
  squeaks?: number
}>

export const KIDS: Readonly<Record<Part, Kid>> = {
  kazoo: { who: "nash", joins: 0, drags: 0.12, bends: true },
  pots: { who: "dot", joins: 0, drags: -0.16 },
  lid: { who: "dot", joins: 0, drags: 0.2 },
  toyPiano: { who: "winnie", joins: 160, drags: 0.05 },
  recorder: { who: "gus", joins: 288, drags: 0.2, bends: true, squeaks: 0.12 },
  secondKazoo: { who: "mo", joins: 448, drags: 0.15, bends: true },
  lowKazoo: { who: "tiny", joins: 608, drags: 0.18, bends: true },
  thirdKazoo: { who: "flo", joins: 768, drags: -0.1, bends: true },
}
const NAMES = Object.keys(KIDS) as Part[]

/** How bad they are at most at what is new to them, however good they are by then. */
const NEW = 0.22
/** How often, at worst, they lose their place in a bar, miss a note, or hit another. */
const LOSES = 0.13
const MISSES = 0.13
const WRONG = 0.12
/** Quick notes go wrong more often. */
const QUICK = 1.5
/** How far off even the best of them is, in steps and half tones, and how much more the worst. */
const SLOPPY = 0.05
const SLOPPIER = 0.3
const SQUEAK = 19
const BAR = 8
/** From this level on they know it all. */
const KNOWS = 7
/** How well somebody of a level plays, up to 1. */
const skillOf = (level: number) =>
  Math.min(1, 0.12 + 0.88 * ((level - 1) / (KNOWS - 1)) ** 0.8)

/** A note that is really heard. It may be late, off, or another one. */
export type Played = Readonly<{ part: Part; note: Note }>

/** What each has to play in each step of a round. */
const SHEETS = Object.fromEntries(
  NAMES.map((part) => {
    const sheet: Note[][] = Array.from({ length: ROUND }, () => [])
    for (const note of PARTS[part]) sheet[Math.floor(note[0])].push(note)
    return [part, sheet]
  }),
) as unknown as Readonly<Record<Part, readonly (readonly Note[])[]>>

const createKid = (part: Part, random: () => number) => {
  const { joins, drags, bends = false, squeaks = 0 } = KIDS[part]
  /** How often they have had each part of the piece, and which one they are in. */
  const had = new Map<Section, number>()
  let current: Section | null = null
  let lostUntil = 0
  const isUnlucky = (chance: number) => random() < chance

  /** What is heard of one note. */
  const attempt = (
    [at, pitch, long, loud]: Note,
    bad: number,
  ): readonly Note[] => {
    const quick = long <= 1 ? QUICK : 1
    if (isUnlucky(MISSES * bad * quick)) return []
    const spread = SLOPPY + SLOPPIER * bad
    const start = at + drags * bad + spread * (random() - 0.4)
    const off = bends ? spread * (random() * 2 - 1) : 0
    const heard = loud * (1 + 0.25 * bad * (random() - 1.5))
    if (isUnlucky(WRONG * bad * quick)) {
      const by = (isUnlucky(0.5) ? -1 : 1) * (isUnlucky(0.6) ? 1 : 2)
      const wrong = pitch + by + off
      if (long < 2) return [[start, wrong, long, heard]]
      // They hear it, and find the right one after all.
      const found = long * 0.4
      return [
        [start, wrong, found, heard],
        [start + found, pitch + off, long - found, heard],
      ]
    }
    if (isUnlucky(squeaks * bad)) {
      return [[start, pitch + SQUEAK, long * 0.7, heard * 0.8]]
    }
    return [[start, pitch + off, long * (1 - 0.3 * bad * random()), heard]]
  }

  return {
    /** The notes of a step, which are counted on and on, round after round. */
    play(step: number, level: number): readonly Note[] {
      if (step < joins) return []
      const place = step % ROUND
      const section = sectionAt(place)
      if (section !== current || place === 0) {
        current = section
        had.set(section, (had.get(section) ?? 0) + 1)
      }
      const skill = skillOf(level)
      const isNew = had.get(section) === 1
      const extra = isNew ? NEW * (skill < 1 ? 1 : 0.35) : 0
      const bad = Math.min(1, 1 - skill + extra)
      if (step % BAR === 0 && isUnlucky(LOSES * bad)) {
        lostUntil = Math.max(lostUntil, step + 3 + Math.floor(random() * 5))
      }
      if (step < lostUntil) return []
      return SHEETS[part][place].flatMap((note) => {
        const [at, ...rest] = note
        return attempt([at - place + step, ...rest], bad)
      })
    },
    /** Something has changed: they stop, and find their way back in one by one. */
    stumble(step: number) {
      if (step < joins) return
      const nextBar = (Math.floor(step / BAR) + 1) * BAR
      lostUntil = nextBar + Math.floor(random() * BAR)
    },
  }
}

export const createKids = (random: () => number) => {
  const kids = NAMES.map((part) => ({ part, kid: createKid(part, random) }))
  return {
    play: (step: number, crew: Crew): readonly Played[] =>
      kids.flatMap(({ part, kid }) =>
        kid
          .play(step, levelOf(crew, KIDS[part].who))
          .map((note) => ({ part, note })),
      ),
    stumble: (step: number) => {
      for (const { kid } of kids) kid.stumble(step)
    },
  }
}
