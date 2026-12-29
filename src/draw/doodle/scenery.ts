import { GROUND_Y } from "@/src/sim/terrain"
import { cloud, sun, tree } from "./figures"
import { crayon, INK, line, type Point, type Stroke } from "./strokes"

export const FONT = "Gloria Hallelujah"

/** What stands on the page. Its places are those of the level. */
export const SCENERY: readonly Readonly<{
  at: Point
  /** It hangs in the air, or it stands on the ground. */
  hangs: boolean
  doodle: (time: number) => Stroke[]
}>[] = [
  { at: [-1000, GROUND_Y], hangs: false, doodle: () => tree(0) },
  { at: [-690, GROUND_Y], hangs: false, doodle: () => tree(1) },
  { at: [-370, GROUND_Y], hangs: false, doodle: () => tree(2) },
  { at: [-1190, 210], hangs: true, doodle: sun },
  ...[-820, 60, 780, 1560, 2300, 3120, 3900, 4650, 5250].map(
    (x, index) =>
      ({
        at: [x, 200 + ((index * 37) % 70)],
        hangs: true,
        doodle: cloud,
      }) as const,
  ),
]

export const NOTES: readonly Readonly<{
  at: Point
  text: string
  size: number
}>[] = [
  { at: [-60, 330], text: "FOREST OF DEATH", size: 46 },
  { at: [-1240, 370], text: "SHOOT\npad X / left mouse, F or X", size: 20 },
  { at: [640, 400], text: "JUMP\npad A / Space or Z", size: 20 },
  {
    at: [1200, 390],
    text: "DUCK: down\nSTAND AND AIM\npad RB / right mouse or C",
    size: 20,
  },
  { at: [2790, 400], text: "DASH, in the air too\npad Y / Shift", size: 20 },
]

export const NOTE_COLOR = "#6f6f86"

/** The top of a piece of ground, with some grass. */
export const groundLine = (left: number, right: number): Stroke[] => {
  const grass = Array.from(
    { length: Math.floor((right - left - 40) / 90) },
    (_, index) => {
      const x = left + 40 + index * 90 + ((index * 53) % 37)
      return line(
        [
          [x - 7, GROUND_Y - 12],
          [x, GROUND_Y],
          [x + 1, GROUND_Y - 16],
          [x + 3, GROUND_Y],
          [x + 11, GROUND_Y - 10],
        ],
        "#5d9a4c",
        2.5,
      )
    },
  )
  const top: Point[] = []
  for (let x = left; x < right; x += 60) top.push([x, GROUND_Y])
  return [line([...top, [right, GROUND_Y]], INK, 4.5), ...grass]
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
  return [line(shape, INK, 4, "#d8d6d0"), ...crayon(shape, "#a09d96", 10, 4)]
}
