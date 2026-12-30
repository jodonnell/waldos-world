import { INK, line, ring, type Point, type Stroke } from "./doodle/strokes"
import type { Member } from "@/src/sim/crew"

type Card = Readonly<{
  /** What it does, and what it has learned that from. */
  does: string
  from: string
  hair: string
  /** How its hair stands or hangs, around a head that is 20 across, at 0, 0. */
  cut: readonly Point[]
}>

const SPIKES: readonly Point[] = [
  [-19, -4],
  [-25, -20],
  [-14, -16],
  [-10, -30],
  [-1, -18],
  [8, -31],
  [12, -16],
  [25, -21],
  [19, -4],
  [8, -12],
  [-8, -12],
]
const BOB: readonly Point[] = [
  [-20, 14],
  [-25, -4],
  [-16, -22],
  [0, -26],
  [16, -22],
  [25, -4],
  [20, 14],
  [15, -7],
  [-15, -7],
]
const FLAT: readonly Point[] = [
  [-20, -5],
  [-20, -23],
  [20, -23],
  [20, -5],
  [10, -11],
  [-10, -11],
]
const CURL: readonly Point[] = [
  [-18, -8],
  [-12, -21],
  [0, -22],
  [6, -34],
  [14, -26],
  [7, -21],
  [18, -8],
  [0, -13],
]
const FRINGE: readonly Point[] = [
  [-20, 4],
  [-22, -14],
  [-6, -25],
  [14, -22],
  [21, -8],
  [6, -9],
  [-8, 2],
  [-13, -5],
]
const BUNS: readonly Point[] = [
  [-18, -8],
  [-29, -16],
  [-22, -29],
  [-10, -21],
  [10, -21],
  [22, -29],
  [29, -16],
  [18, -8],
  [0, -13],
]

export const CARDS: Readonly<Record<Member, Card>> = {
  nash: {
    does: "kazoo",
    from: "you beat a bad guy",
    hair: "#f2c14e",
    cut: CURL,
  },
  dot: {
    does: "pots",
    from: "all that shooting",
    hair: "#d3342b",
    cut: SPIKES,
  },
  winnie: {
    does: "toy piano",
    from: "3 hits in a row",
    hair: "#7a4a2c",
    cut: BOB,
  },
  gus: {
    does: "recorder",
    from: "you got further",
    hair: "#5a5a68",
    cut: FRINGE,
  },
  mo: {
    does: "second kazoo",
    from: "all that jumping",
    hair: "#2f8a45",
    cut: FLAT,
  },
  flo: {
    does: "third kazoo",
    from: "all that dashing",
    hair: "#2f8a45",
    cut: BUNS,
  },
  tiny: {
    does: "low kazoo",
    from: "you hit a big one",
    hair: "#2a2a34",
    cut: FLAT,
  },
  dash: { does: "anime", from: "that was CLOSE", hair: "#ff7a2c", cut: SPIKES },
  morgan: {
    does: "abstract art",
    from: "all that missing",
    hair: "#14110f",
    cut: FRINGE,
  },
  juno: { does: "real art", from: "you held still", hair: "#a8642c", cut: BOB },
  benji: {
    does: "weird art",
    from: "you got down low",
    hair: "#b48af5",
    cut: CURL,
  },
  oscar: {
    does: "mouth noises",
    from: "he heard something",
    hair: "#4a90c9",
    cut: SPIKES,
  },
}

const SMILE: readonly Point[] = [
  [-9, 8],
  [-4, 13],
  [4, 13],
  [9, 8],
  [-9, 8],
]
const YELL: readonly Point[] = [
  [-8, 15],
  [-5, 7],
  [5, 7],
  [8, 15],
  [-8, 15],
]
const BROWS: readonly (readonly Point[])[] = [
  [
    [-13, -8],
    [-3, -3],
  ],
  [
    [13, -8],
    [3, -3],
  ],
]

/** The face of one of them, as wide as 50. */
export const faceOf = (who: Member, isMad = false): Stroke[] => {
  const { hair, cut } = CARDS[who]
  const small = (stroke: Stroke): Stroke => ({ ...stroke, wobble: 0.5 })
  return [
    ring([0, 0], 20, 20, INK, 2.6, "#fbe6cf"),
    line([...cut, cut[0]], INK, 2.4, hair),
    ring([-7, 1], 2, 2.6, INK, 2.4, INK),
    ring([7, 1], 2, 2.6, INK, 2.4, INK),
    line(isMad ? YELL : SMILE, INK, 2.4, "#8f2340"),
    ...(isMad ? BROWS.map((brow) => line(brow, INK, 3)) : []),
  ].map(small)
}
