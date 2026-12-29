/*
 * The piece that Waldo makes up, as it should be. A step is an eighth note, a bar has 8
 * of them, and a pitch is a MIDI number.
 */

/** When it starts, its pitch, for how many steps, and how loud it is, up to 1. */
export type Note = readonly [
  at: number,
  pitch: number,
  long: number,
  loud: number,
]
type Chord = Readonly<{ at: number; tones: readonly number[]; bass: number }>

const LETTERS: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}
const KINDS: Readonly<Record<string, readonly number[]>> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  6: [0, 4, 7, 9],
  7: [0, 4, 7, 10],
}
const toneOf = (name: string) => LETTERS[name[0]] + (name[1] === "#" ? 1 : 0)

/** Each part of "E5:2 r:1" with its place. A | is only for the eye. */
const read = (text: string, from: number) => {
  let at = from
  return text
    .split(/[\s|]+/)
    .filter(Boolean)
    .map((part) => {
      const [name, length] = part.split(":")
      const long = Number(length)
      at += long
      return { name, at: at - long, long }
    })
}
const tune = (text: string, from: number): Note[] =>
  read(text, from).flatMap(({ name, at, long }) => {
    const pitch = toneOf(name) + 12 * (Number(name.at(-1)) + 1)
    return name === "r" ? [] : [[at, pitch, long, 1] as const]
  })
const chords = (text: string, from: number): Chord[] =>
  read(text, from).map(({ name, at }) => {
    const [chord, under] = name.split("/")
    const kind = chord.slice(1)
    const root = LETTERS[chord[0]]
    const tones = KINDS[kind].map((each) => (root + each) % 12)
    return { at, tones, bass: under ? toneOf(under) : root }
  })

/** "Nyah nyah nyah nyah nyah" */
const NYAH = "E5:2 E5:1 C5:1 F5:2 E5:1 C5:1"
const VERSE = `${NYAH} | r:1 B4:1 D5:1 B4:1 G#4:2 E4:2 | ${NYAH} | r:1 A5:1 G5:1 E5:1 C#5:2 A4:2
  F5:1 E5:1 F5:1 A5:1 r:1 A5:3 | E5:1 D5:1 E5:1 A5:1 r:1 A5:3`
const VERSE_CHORDS = "Am:8 E7:8 Am:8 A7:8 | Dm:8 Am:8"

const SECTIONS = {
  intro: {
    long: 32,
    chords: "Am:8 F7:4 E7:4 | Am:8 F7:4 E7:4",
    tune: `${NYAH} | r:8 | ${NYAH} | r:4 E5:1 F5:1 F#5:1 G#5:1`,
  },
  verse: {
    long: 64,
    chords: `${VERSE_CHORDS} B7:8 E7:8`,
    tune: `${VERSE} | D#5:2 F#5:1 A5:1 B5:2 A5:1 F#5:1 | G#5:3 E5:1 r:1 E5:1 F5:1 D#5:1`,
  },
  reply: {
    long: 64,
    chords: `${VERSE_CHORDS} F7:4 E7:4 Am:8`,
    tune: `${VERSE} | C6:1 A5:1 F5:1 D#5:1 B5:1 G#5:1 E5:1 D5:1 | A4:2 r:2 A5:1 r:3`,
  },
  bridge: {
    long: 64,
    chords: "Dm:8 G7:8 C6:16 | B7:16 E7:16",
    tune: `A5:3 F5:1 D5:4 | B5:3 G5:1 F5:4 | E5:1 G5:1 A5:1 G5:1 E5:1 C5:3 | r:2 C5:1 D5:1 D#5:1 E5:1 G5:2
      A5:3 F#5:1 D#5:4 | F#5:1 A5:1 B5:1 C6:1 B5:1 A5:3 | G#5:1 A5:1 G#5:1 F5:1 E5:1 D5:1 B4:1 G#4:1
      E4:1 r:1 E5:1 r:1 E5:1 F5:1 F#5:1 G#5:1`,
  },
  shout: {
    long: 64,
    chords: "Am:8 Am/G:8 F7:8 E7:8 | F7:8 E7:8 Am:16",
    tune: `A5:1 r:1 A5:1 C6:1 r:1 A5:3 | G5:1 r:1 G5:1 A5:1 r:1 E5:3
      F5:1 r:1 A5:1 C6:1 r:1 D#6:3 | D6:1 B5:1 G#5:1 E5:1 r:4
      C6:1 C6:1 r:1 A5:1 C6:2 D#6:2 | D6:1 D6:1 r:1 B5:1 G#5:2 E5:2
      A5:1 r:1 E5:1 C5:1 A4:2 r:2 | A5:1 r:7`,
  },
} as const
export type Section = keyof typeof SECTIONS

const ORDER: readonly Section[] = [
  ...(["intro", "verse", "reply", "bridge", "reply", "shout"] as const),
]
const FORM = ORDER.reduce<{ name: Section; from: number; to: number }[]>(
  (form, name) => {
    const from = form.at(-1)?.to ?? 0
    return [...form, { name, from, to: from + SECTIONS[name].long }]
  },
  [],
)
/** After so many steps it goes round. */
export const ROUND = FORM[FORM.length - 1].to
/** Which part of the piece is played at a step of a round. */
export const sectionAt = (step: number): Section =>
  (FORM.find(({ to }) => step < to) ?? FORM[0]).name

/** The step of a round in which it is played for the first time. */
export const startOf = (section: Section): number =>
  FORM.find(({ name }) => name === section)!.from

const CHORDS = FORM.flatMap(({ name, from }) =>
  chords(SECTIONS[name].chords, from),
)
const TUNE = FORM.flatMap(({ name, from }) => tune(SECTIONS[name].tune, from))
const SHOUT = FORM[FORM.length - 1]
const BRIDGE = FORM[3]

const chordAt = (step: number) =>
  CHORDS.findLast(({ at }) => at <= step) ?? CHORDS[0]
const over = (low: number, tone: number) => low + ((tone - low + 120) % 12)
/** The notes of the chord at a step, from `low` up. */
const chordNotes = (step: number, low: number) =>
  chordAt(step)
    .tones.map((tone) => over(low, tone))
    .sort((a, b) => a - b)

const between = (notes: readonly Note[], from: number, to: number) =>
  notes.filter(([at]) => at >= from && at < to)
const moved = (notes: readonly Note[], by: number): Note[] =>
  notes.map(([at, pitch, long, loud]) => [at, pitch + by, long, loud])
const softer = (notes: readonly Note[], by: number): Note[] =>
  notes.map(([at, pitch, long, loud]) => [at, pitch, long, loud * by])

/** A voice under a tune: the first or the second note of the chord below each. */
const under = (notes: readonly Note[], which: number): Note[] =>
  notes.map(([at, pitch, long, loud]) => {
    const { tones } = chordAt(at)
    let [left, low] = [which, pitch]
    while (left > 0) {
      low -= 1
      if (tones.includes(low % 12) && pitch - low > 2) left -= 1
    }
    return [at, low, long, loud]
  })

/** A quick little note into each long one. */
const KAZOO = moved(TUNE, -12).flatMap(([at, pitch, long, loud]): Note[] =>
  long < 3
    ? [[at, pitch, long, loud]]
    : [
        [at, pitch - 1, 0.35, loud],
        [at + 0.35, pitch, long - 0.35, loud],
      ],
)
const HELD_BACK = moved(
  TUNE.filter(([at, , long]) => at >= 32 && (at >= 160 || long >= 2)),
  -12,
)

/** They answer while the tune holds a note. */
const ANSWERS = TUNE.flatMap(([at, , long]): Note[] => {
  if (long < 3) return []
  const [first, second] = chordNotes(at + 1, 76)
  return [
    [at + 1, first, 1, 1],
    [at + 2, second, 1, 1],
  ]
})
const RECORDER = [
  ...ANSWERS,
  ...between(TUNE, SHOUT.from, SHOUT.to),
  ...softer(under(between(TUNE, BRIDGE.to, SHOUT.to), 1), 0.6),
]

const steps = (every: number) =>
  Array.from({ length: ROUND / every }, (_, i) => i * every)

const TOY_PIANO = [
  ...steps(4).flatMap((at): Note[] => {
    const notes = chordNotes(at, 60)
    const isSecond = at % 8 > 0
    const chord = notes.slice(0, 3)
    return [
      [at, notes[isSecond ? 2 : 0] - 12, 2, 1],
      ...chord.map((pitch): Note => [at + 2, pitch, 2, 0.55]),
      ...(isSecond ? chord.map((pitch): Note => [at + 3, pitch, 1, 0.3]) : []),
    ]
  }),
  // It runs up into each part.
  ...FORM.slice(0, -1).flatMap(({ to }) =>
    Array.from({ length: 8 }, (_, i): Note => {
      const at = to - 8 + i
      const notes = chordNotes(at, i < 4 ? 72 : 84)
      return [at, notes[i % notes.length], 1, 0.8]
    }),
  ),
  ...softer(moved(between(TUNE, SHOUT.from, SHOUT.to), 12), 0.7),
]

/** Up the chord, and into the next one from just under it. */
const LOW_KAZOO = steps(2).map((at): Note => {
  const { tones, bass } = chordAt(at)
  const root = over(40, bass)
  const next = CHORDS.find((chord) => chord.at > at) ?? CHORDS[0]
  const walk = [
    root,
    over(root, tones[1]),
    over(root, tones[2]),
    over(40, next.bass) - 1,
  ]
  return [at, walk[(at % 8) / 2], 1.5, at % 4 === 0 ? 1 : 0.8]
})

/** A big one, a small one and a tiny one. */
const POT = { big: 41, small: 60, tiny: 79 } as const
const LOUD: Readonly<Record<string, number>> = { x: 1, o: 0.6, "-": 0.32 }
const beat = (rhythm: string, pitch: number, loud: number) =>
  steps(1).flatMap((at): Note[] => {
    const hit = LOUD[rhythm[at % rhythm.length]]
    return hit ? [[at, pitch, 1, hit * loud]] : []
  })
const POTS = [
  ...beat("x..-x.o.", POT.big, 1),
  ...beat("..x..-x-", POT.small, 0.75),
  ...beat("x.xox.xo", POT.tiny, 0.45),
  ...FORM.flatMap(({ to }) =>
    [0, 1, 2, 2.5, 3, 3.5].map((late, i): Note => {
      const pitch = i < 2 ? POT.small : i < 4 ? 67 : POT.tiny
      return [to - 4 + late, pitch, 1, 0.6 + i * 0.07]
    }),
  ),
]
const LID = steps(32).map((at): Note => [at, 74, 1, 0.9])

/** Who plays what, once they can. */
export const PARTS = {
  kazoo: KAZOO,
  pots: POTS,
  lid: LID,
  toyPiano: TOY_PIANO,
  recorder: RECORDER,
  secondKazoo: under(HELD_BACK, 1),
  lowKazoo: LOW_KAZOO,
  thirdKazoo: under(HELD_BACK, 2),
} as const satisfies Record<string, readonly Note[]>
export type Part = keyof typeof PARTS
