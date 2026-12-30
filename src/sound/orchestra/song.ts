/*
 * Waldo's piece once the kids can really play: the same "nyah nyah", but slow, and with chords that
 * it deserves. A step is an eighth note, and a bar has 8 of them.
 */
import { tune, type Note } from "../band/score"

export const BAR = 8

type Chord = Readonly<{
  at: number
  long: number
  tones: readonly number[]
  bass: number
}>
/** Which notes are in each, the lowest first. */
const CHORDS = {
  Am: [9, 0, 4],
  Am7: [9, 0, 4, 7],
  C: [0, 4, 7],
  "C/E": [4, 7, 0],
  Dm7: [2, 5, 9, 0],
  E7: [4, 8, 11, 2],
  Esus: [4, 9, 11],
  Em7: [4, 7, 11, 2],
  F: [5, 9, 0],
  Fmaj7: [5, 9, 0, 4],
  G: [7, 11, 2],
  "G/B": [11, 2, 7],
  Gsus: [7, 0, 2],
} as const
type Name = keyof typeof CHORDS
type Harmony = readonly (readonly [name: Name, long: number])[]

/** How the tune is sung, how the cello answers it, and what a flute adds. */
type Section = Readonly<{
  chords: Harmony
  tune: string
  cello: string
  flute: string
}>
const THEME = `E5:4 E5:2 C5:2 | F5:4 E5:2 C5:2 | G5:6 E5:2 | D5:4 B4:2 C5:2
  E5:4 E5:2 C5:2 | A5:4 G5:2 E5:2`
const THEME_CELLO = `C4:4 B3:2 A3:2 | A3:4 C4:4 | G3:4 C4:4 | B3:6 D4:2
  C4:4 E4:4 | F4:4 C4:4`
const SECTIONS = {
  /** Only what everybody knows. */
  theme: {
    chords: [
      ...([
        ["Am", 8],
        ["Fmaj7", 8],
        ["C/E", 8],
        ["G", 8],
      ] as const),
      ...([
        ["Am7", 8],
        ["Fmaj7", 8],
        ["Dm7", 8],
        ["Gsus", 4],
        ["G", 4],
      ] as const),
    ],
    tune: `${THEME} | F5:3 E5:1 D5:4 | C5:4 D5:4`,
    cello: `${THEME_CELLO} | D4:4 A3:4 | G3:8`,
    flute: "r:24 | r:4 G5:2 A5:1 B5:1 | r:24 | r:4 G5:1 A5:1 B5:1 D6:1",
  },
  /** Higher and higher. */
  lift: {
    chords: [
      ...([
        ["F", 8],
        ["G", 8],
        ["Em7", 8],
        ["Am", 8],
      ] as const),
      ...([
        ["F", 8],
        ["G", 8],
        ["C", 8],
        ["E7", 8],
      ] as const),
    ],
    tune: `A5:4 C6:4 | B5:6 G5:2 | G5:4 B5:4 | A5:6 E5:2
      A5:4 C6:4 | D6:6 B5:2 | E6:8 | D6:4 B5:2 G#5:2`,
    cello: `F3:4 A3:4 | G3:4 D4:4 | E4:4 B3:4 | C4:6 B3:2
      A3:4 F3:4 | G3:4 B3:4 | C4:4 G3:4 | G#3:4 B3:4`,
    flute: `r:8 | r:4 D6:2 B5:2 | r:8 | r:4 C6:2 E6:2
      r:8 | r:4 G6:2 D6:2 | r:4 G6:4 | r:8`,
  },
  /** All that they have. */
  glory: {
    chords: [
      ...([
        ["Am", 8],
        ["F", 8],
        ["C/E", 8],
        ["G/B", 8],
      ] as const),
      ...([
        ["Am", 8],
        ["F", 8],
        ["Dm7", 4],
        ["G", 4],
        ["C", 8],
      ] as const),
    ],
    tune: `${THEME} | F5:2 E5:2 D5:4 | C5:8`,
    cello: `${THEME_CELLO} | D4:4 B3:4 | C4:8`,
    flute: `E6:4 C6:4 | A5:4 C6:4 | E6:4 G6:4 | D6:4 B5:4
      C6:4 E6:4 | F6:4 C6:4 | A5:4 B5:4 | C6:8`,
  },
  /** Somebody remembers it, alone. */
  hush: {
    chords: [
      ...([
        ["Fmaj7", 8],
        ["C/E", 8],
        ["Dm7", 8],
        ["Am7", 8],
      ] as const),
      ...([
        ["Fmaj7", 8],
        ["C/E", 8],
        ["Dm7", 8],
        ["Esus", 4],
        ["E7", 4],
      ] as const),
    ],
    tune: `A5:4 G5:2 E5:2 | G5:8 | F5:4 E5:2 C5:2 | E5:8
      A5:4 G5:2 E5:2 | C6:4 G5:4 | F5:4 A5:4 | A5:4 G#5:4`,
    cello:
      "C4:8 | G3:8 | F3:4 A3:4 | C4:8 | A3:8 | G3:8 | A3:4 F3:4 | A3:4 G#3:4",
    flute: "r:8 | r:4 C6:2 E6:2 | r:8 | r:4 G5:2 C6:2 | r:32",
  },
} as const satisfies Record<string, Section>
export type SectionName = keyof typeof SECTIONS

const ORDER: readonly SectionName[] = ["theme", "lift", "glory", "hush"]
const LONG = 8 * BAR
/** After so many steps it goes round. */
export const ROUND = ORDER.length * LONG
export const startOf = (name: SectionName) => ORDER.indexOf(name) * LONG

const HARMONY = ORDER.flatMap((name) => {
  let at = startOf(name)
  return SECTIONS[name].chords.map(([chord, long]): Chord => {
    at += long
    const tones: readonly number[] = CHORDS[chord]
    return { at: at - long, long, tones, bass: tones[0] }
  })
})
export const chordAt = (step: number): Chord =>
  HARMONY.findLast(({ at }) => at <= step) ?? HARMONY[0]

const over = (low: number, tone: number) => low + ((tone - low + 120) % 12)
/** The notes of a chord from `low` on, one above the other. */
const ladder = ({ tones }: Chord, low: number, count: number) => {
  const first = tones.map((tone) => over(low, tone)).toSorted((a, b) => a - b)
  return Array.from(
    { length: count },
    (_, i) => first[i % first.length] + 12 * Math.floor(i / first.length),
  )
}
const written = (what: "tune" | "cello" | "flute") =>
  ORDER.flatMap((name) => tune(SECTIONS[name][what], startOf(name)))
const moved = (notes: readonly Note[], by: number): Note[] =>
  notes.map(([at, pitch, long, loud]) => [at, pitch + by, long, loud])
const isIn = (name: SectionName) => (at: number) =>
  at >= startOf(name) && at < startOf(name) + LONG
const within = (notes: readonly Note[], ...names: SectionName[]) =>
  notes.filter(([at]) => names.some((name) => isIn(name)(at)))

const TUNE = written("tune")

/** Each voice goes to the nearest note of the next chord, as singers do. */
const voices = (from: readonly number[]): Note[] => {
  let now = from
  return HARMONY.flatMap(({ at, long, tones }) => {
    const free = new Set(tones)
    now = now.map((pitch, index) => {
      const choices = [...free].flatMap((tone) => {
        const above = over(pitch, tone)
        return [above, above - 12]
      })
      // It doesn't drift away from where it began.
      const far = (each: number) =>
        Math.abs(each - pitch) + Math.abs(each - from[index]) / 3
      const best = choices.reduce((a, b) => (far(b) < far(a) ? b : a))
      free.delete(best % 12)
      return best
    })
    return now.map((pitch): Note => [at, pitch, long, 1])
  })
}

/** Up and down the chord, and the first note of each is the loudest. */
const RIPPLE = [0, 2, 3, 4, 5, 4, 3, 2]
const PIANO = HARMONY.flatMap((chord) => {
  const { at, long, bass } = chord
  const rungs = ladder(chord, 48, 6)
  return Array.from({ length: long }, (_, i): Note => {
    const pitch = i === 0 ? over(36, bass) : rungs[RIPPLE[i]]
    // It rings on, as with the pedal down.
    return [at + i, pitch, Math.min(6, long - i + 1), i === 0 ? 1 : 0.62]
  })
})
const BASS = HARMONY.map(({ at, long, bass }): Note => [
  at,
  over(36, bass),
  long,
  1,
])
/** In the second half of a section's last bar it runs up into the next one. */
const HARP = ORDER.flatMap((name) => {
  const from = startOf(name)
  const run = Array.from({ length: 12 }, (_, i): Note => {
    const at = from + LONG - 4 + i / 3
    return [at, ladder(chordAt(at), 55, 12)[i], 4, 0.5 + i / 24]
  })
  const rolls = HARMONY.filter(({ at }) => isIn(name)(at)).flatMap((chord) =>
    ladder(chord, 60, 4).map((pitch, i): Note => [
      chord.at + i * 0.16,
      pitch,
      4,
      0.7,
    ]),
  )
  return [...rolls, ...run]
})
/** Little lights between the beats. */
const SPARKLE = HARMONY.flatMap((chord) => {
  const rungs = ladder(chord, 79, 3)
  return [1, 3, 6, 7]
    .filter((late) => late < chord.long)
    .map((late, i): Note => [chord.at + late, rungs[i % 3], 2, 0.4])
})

const TIMPANI = [
  ...HARMONY.flatMap(({ at, bass }): Note[] => {
    const pitch = over(36, bass)
    if (isIn("hush")(at)) return []
    if (isIn("theme")(at)) return [[at, pitch, 4, 0.7]]
    const beats = isIn("glory")(at) ? [0, 3, 4, 6] : [0, 4]
    return beats
      .filter((late) => late < chordAt(at).long)
      .map((late) => [at + late, pitch, 2, late === 0 ? 1 : 0.6])
  }),
  // A roll into the best of it.
  ...Array.from({ length: 16 }, (_, i): Note => {
    const at = startOf("glory") - 4 + i / 4
    return [at, 40, 1, 0.2 + i / 25]
  }),
]
/** They swell for half a bar before a section begins, and crash as the best of it does. */
const SWELL = 60
export const CRASH = 72
const CYMBALS: Note[] = [
  ...(["lift", "glory", "theme"] as const).map((name): Note => {
    const at = (startOf(name) - 4 + ROUND) % ROUND
    return [at, SWELL, 4, name === "glory" ? 1 : 0.5]
  }),
  [startOf("glory"), CRASH, 8, 1],
  [startOf("glory") + LONG / 2, CRASH, 8, 0.6],
]

/** Who plays what. Those that begin with "tune" can each carry it alone. */
export const PARTS = {
  tunePiano: TUNE,
  tuneViolins: TUNE,
  tuneHorns: moved(TUNE, -12),
  tuneCelesta: moved(TUNE, 12),
  tuneChoir: TUNE,
  /** An octave above all others, where it is to be the best. */
  highViolins: moved(within(TUNE, "glory"), 12),
  piano: PIANO,
  strings: voices([57, 60, 64]),
  cello: written("cello"),
  bass: BASS,
  flute: written("flute"),
  choir: within(voices([64, 69, 72]), "lift", "glory"),
  harp: HARP,
  celesta: SPARKLE,
  timpani: TIMPANI,
  cymbals: CYMBALS,
} as const satisfies Record<string, readonly Note[]>
export type Part = keyof typeof PARTS
