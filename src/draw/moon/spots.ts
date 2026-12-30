import places from "@/assets/moon/things.json"
import { MOON } from "@/src/sim/moon"
import { GROUND_Y } from "@/src/sim/terrain"
import type { Spot } from "../background"
import { FLOATING, STANDING } from "../doodle/fillers"
import { INK, line, place, type Point, type Stroke } from "../doodle/strokes"
import type { NOTES } from "../doodle/scenery"
import type { Drawing } from "../drawings"

/** What Waldo draws on the moon, and then paints in. */
export const BUILDINGS: readonly Readonly<{
  name: keyof typeof places.sketches
  x: number
  size: number
}>[] = [
  { name: "arch", x: -4830, size: 1 },
  { name: "spires", x: -3790, size: 1.1 },
  { name: "arch", x: -2360, size: 1.15 },
  { name: "spires", x: -1190, size: 0.95 },
  { name: "rocket", x: 700, size: 1 },
  { name: "arch", x: 1190, size: 1 },
  { name: "spires", x: 2330, size: 1.05 },
  { name: "arch", x: 3560, size: 1.1 },
  { name: "spires", x: 5480, size: 0.95 },
  { name: "arch", x: 6390, size: 0.8 },
  { name: "spires", x: 7180, size: 1.1 },
  { name: "mansion", x: MOON.door, size: 1.28 },
]

/** White, to be seen on such a dark sky. */
const CHALK = "#f7f0ff"
/** What there is in space, as far as Waldo knows. */
const SPACE: readonly Drawing[] = [
  "star",
  "saucer",
  "rocket",
  "spiral",
  "fish",
  "bolt",
  "skull",
]
/** What one can stand on or pop isn't drawn where one can't. */
const NEAR = SPACE.filter((name) => name !== "star" && name !== "saucer")
const LEFT_THERE: readonly Drawing[] = ["snail", "somebody", "house", "cactus"]
const GAP = 210
/** How far one is from the next on the way up. */
const RISE = 250

const chalk = (doodle: () => Stroke[]) => () =>
  doodle().map((stroke) =>
    stroke.width === 0 ? stroke : { ...stroke, color: CHALK },
  )
const named = (
  fillers: typeof FLOATING,
  names: readonly Drawing[],
  index: number,
) => fillers.find(({ name }) => name === names[index % names.length])!

const sketch = (name: keyof typeof places.sketches, size: number) => () =>
  place(
    places.sketches[name].map((points) =>
      line(
        points.map(([x, y]): Point => [x, y]),
        INK,
        3.4,
      ),
    ),
    [0, 0],
    { scale: size },
  )

/** What one can do up there. */
export const MOON_NOTES: typeof NOTES = [
  {
    at: [(MOON.column.left + MOON.column.right) / 2, GROUND_Y - 640],
    text: "YOUR GUN PUSHES YOU\nshoot down to go up, shoot left to go right",
    size: 34,
  },
]

/** Not behind what is really there. */
const isFree = ([x, y]: Point) =>
  !MOON.ledges.some(
    (ledge) =>
      x > ledge.left - 80 &&
      x < ledge.right + 80 &&
      Math.abs(y - ledge.y) < 130,
  ) && !MOON.stars.some((star) => Math.hypot(star.x - x, star.y - y) < 95)

export const moonSpots = (): Spot[] => {
  const buildings = BUILDINGS.map(({ name, x, size }): Spot => ({
    at: [x, GROUND_Y],
    doodle: sketch(name, size),
    isFirst: true,
    early: name === "mansion" ? 460 : 150,
    isPainted: true,
  }))
  const sky = Array.from(
    { length: Math.floor((MOON.right - MOON.left) / GAP) },
    (_, index): Spot => {
      const x = MOON.left + (index + 0.5) * GAP + ((index * 47) % 60) - 30
      const at: Point = [x, [250, 345, 190][index % 3]]
      const { name, doodle } = named(FLOATING, NEAR, index * 3)
      const spot = { name, at, doodle: chalk(doodle) }
      return { ...spot, isFirst: false, isPainted: false }
    },
  ).filter(({ at }) => isFree(at))
  const { column } = MOON
  const wide = column.right - column.left
  const above = Array.from(
    { length: Math.floor(MOON.top / RISE) },
    (_, index): Spot => {
      const part = [0.16, 0.82, 0.34, 0.68][index % 4] + ((index * 7) % 5) / 60
      const high = 640 + index * RISE
      const { name, doodle } = named(FLOATING, SPACE, index * 2 + 1)
      const at: Point = [column.left + wide * part, GROUND_Y - high]
      const spot = { name, at, doodle: chalk(doodle) }
      return { ...spot, isFirst: false, isPainted: false }
    },
  )
  const ground = [
    -4640, -3560, -3180, -2200, -1420, -1300, -100, 240, 900, 2090, 2690, 3330,
    3800, 5230, 5800, 6270, 6980, 7480,
  ]
  const standing = ground.map((x, index): Spot => {
    const { name, doodle } = named(STANDING, LEFT_THERE, index)
    const spot = { name, at: [x, GROUND_Y] as const, doodle: chalk(doodle) }
    return { ...spot, isFirst: false, isPainted: false }
  })
  return [...buildings, ...sky, ...above, ...standing]
}
