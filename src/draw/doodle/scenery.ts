import { GROUND_Y } from "@/src/sim/terrain"
import type { Drawing } from "../drawings"
import { treeSketch } from "../paint/woods"
import { cloud, sun } from "./figures"
import { crayon, INK, line, type Point, type Stroke } from "./strokes"

export const FONT = "Gloria Hallelujah"

/** What stands on the page. Its places are those of the level. */
/** Each of the kids has this many trees. */
const TREES = ["tree0", "tree1", "tree2"] as const

export const SCENERY: readonly Readonly<{
  name: Drawing
  at: Point
  /** It hangs in the air, or it stands on the ground. */
  hangs: boolean
  doodle: (time: number) => Stroke[]
  /** Which of the trees is painted here, once it is drawn. */
  tree?: number
}>[] = [
  // The three that Waldo talks about, and then those that he doesn't.
  ...[-1010, -740, -480, 300, 1690, 3230, 3960, 4400, 5480].map((x, index) => ({
    name: TREES[index % TREES.length],
    at: [x, GROUND_Y] as const,
    hangs: false,
    doodle: () => treeSketch(index),
    tree: index,
  })),
  { name: "sun", at: [-1190, 285], hangs: true, doodle: sun },
  ...[-820, 330, 780, 1560, 2300, 3120, 3900, 4650, 5250].map(
    (x, index) =>
      ({
        name: "cloud",
        at: [x, 275 + ((index * 37) % 60)],
        hangs: true,
        doodle: cloud,
      }) as const,
  ),
]

/** Of the keys only those of Cuphead are told. WASD and the mouse work too, but are worse. */
export const NOTES: readonly Readonly<{
  at: Point
  text: string
  size: number
}>[] = [
  { at: [-60, 330], text: "FOREST OF DEATH", size: 46 },
  {
    at: [-1210, 370],
    text: "MOVE AND AIM\npad stick / arrow keys\n\nSHOOT\npad X / X key",
    size: 20,
  },
  { at: [640, 400], text: "JUMP\npad A / Z key", size: 20 },
  {
    at: [1200, 390],
    text: "DUCK: down\nSTAND AND AIM\npad RB / C key",
    size: 20,
  },
  {
    at: [2790, 400],
    text: "DASH, in the air too\npad RT or Y / Shift",
    size: 20,
  },
]

export const NOTE_COLOR = "#6f6f86"

/** The top of a piece of ground. */
export const groundLine = (left: number, right: number): Stroke => {
  const top: Point[] = []
  for (let x = left; x < right; x += 60) top.push([x, GROUND_Y])
  return line([...top, [right, GROUND_Y]], INK, 4)
}

export const rockDoodle = (width: number): Stroke[] => {
  const shape: Point[] = [
    [0, 0],
    [width, 0],
    [width - 12, 20],
    [width * 0.65, 28],
    [width * 0.4, 40],
    [width * 0.2, 24],
    [8, 18],
    [0, 0],
  ]
  return [line(shape, INK, 3.4, "#a99c90"), ...crayon(shape, "#4a4350", 9, 1.6)]
}
