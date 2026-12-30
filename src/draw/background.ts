import { LEVEL } from "@/src/sim/level"
import { GROUND_Y } from "@/src/sim/terrain"
import type { View } from "./camera"
import type { Drawing } from "./drawings"
import { FLOATING, STANDING } from "./doodle/fillers"
import { NOTES, SCENERY } from "./doodle/scenery"
import { drawnSoFar, place, type Point, type Stroke } from "./doodle/strokes"

/** A place in the background, and what Waldo draws there. */
export type Spot = Readonly<{
  /** What the kids call it, if they draw it too. */
  name?: Drawing
  at: Point
  doodle: (time: number) => Stroke[]
  /** He draws these before the others. */
  isFirst: boolean
  /** It is so wide that he begins this long before its middle is seen. */
  early?: number
  /** It is a painting once he is done with it. */
  isPainted: boolean
}>
type Place = Readonly<{ x: number; y: number }>

const GAP = 150
/** The heights at which things float, below what he says. */
const ROWS = [290, 400]
const STEPS_PER_STROKE = 9
const LEAST_STEPS = 28
const MOST_STEPS = 50
/** How much of the way the pencil goes in a step. */
const HASTE = 0.22
const THERE = 14
/** From here on somebody goes up, and what is above is seen for longer. */
const HIGH_UP = -200

const isFree = ([x, y]: Point): boolean =>
  !NOTES.some(({ at, size, text }) => {
    const longest = Math.max(...text.split("\n").map(({ length }) => length))
    const wide = longest * size * 0.33 + 45
    return Math.abs(at[0] - x) < wide && Math.abs(at[1] - y) < 85
  }) &&
  !SCENERY.some(
    ({ at, hangs }) =>
      Math.abs(at[0] - x) < 115 && (!hangs || Math.abs(at[1] - y) < 80),
  ) &&
  // Nor behind what is really there.
  !LEVEL.ledges.some(
    (ledge) =>
      x > ledge.left - 70 &&
      x < ledge.right + 70 &&
      (ledge.look === "box" ? y > ledge.y - 70 : Math.abs(y - ledge.y) < 110),
  ) &&
  !LEVEL.stars.some((star) => Math.hypot(star.x - x, star.y - y) < 85)

/** What one can stand on or pop isn't drawn where one can't. */
const REAL: readonly Drawing[] = ["star", "saucer", "box"]
const FAR = FLOATING.filter(({ name }) => !REAL.includes(name))

const isGround = (x: number): boolean =>
  ![...LEVEL.pits, LEVEL.trick].some(
    // The last of them gets wider.
    ({ left, right }) => x > left - 80 && x < right + 290,
  )

const fillers = (): Spot[] => {
  const spots: Spot[] = []
  const count = Math.floor((LEVEL.arena.right - LEVEL.left) / GAP)
  for (let i = 0; i < count; i += 1) {
    const x = LEVEL.left + (i + 0.5) * GAP
    ROWS.forEach((y, row) => {
      const at: Point = [
        x + ((i * 47 + row * 71) % 60) - 30,
        y + ((i * 31 + row * 17) % 44) - 22,
      ]
      // Not the same as any that is near.
      const filler = FAR[(i * 2 + row * 5) % FAR.length]
      if (isFree(at))
        spots.push({ at, ...filler, isFirst: false, isPainted: false })
    })
    const at: Point = [x + ((i * 29) % 50), GROUND_Y]
    if (i % 2 === 0 && isGround(at[0]) && isFree(at)) {
      const filler = STANDING[(i / 2) % STANDING.length]
      spots.push({ at, ...filler, isFirst: false, isPainted: false })
    }
  }
  return spots
}

const forestSpots = (): Spot[] => [
  ...SCENERY.map(({ name, at, doodle, hangs, tree }) => ({
    name,
    at,
    doodle,
    // The trees, as he talks about them.
    isFirst: !hangs,
    isPainted: tree !== undefined,
  })),
  ...fillers(),
]

/** Waldo fills the page while his pencil isn't needed for anything else. */
export const createBackground = (spots: readonly Spot[] = forestSpots()) => {
  let open = spots
  const done: Spot[] = []
  /** What he has begun. If he was called away from it, he goes on later. */
  const parts = new Map<Spot, number>()
  let current: Spot | null = null
  let tip: Place | null = null

  const strokesOf = (spot: Spot, time: number) =>
    place(spot.doodle(time), spot.at)

  const choose = (view: View, player: number): Spot | null => {
    const isHigh = view.top < HIGH_UP
    const middle = (view.top + view.bottom) / 2
    const from = tip ?? { x: player, y: 0 }
    const cost = ({ at: [x, y], isFirst }: Spot) =>
      Math.hypot(x - from.x, y - from.y) +
      // What is ahead is seen for longer.
      (x < player ? 500 : 0) +
      (isHigh && y > middle ? 500 : 0) -
      (isFirst ? 2000 : 0)
    const seen = open.filter(
      ({ at: [x, y], early = 0 }) =>
        x > view.left + 60 &&
        x < view.right - 30 + early &&
        y > view.top + 40 &&
        y < view.bottom,
    )
    return seen.length === 0
      ? null
      : seen.reduce((best, spot) => (cost(spot) < cost(best) ? spot : best))
  }

  return {
    /** Lets steps go by. `busy` is where the pencil is needed, if it is. */
    pass(
      steps: number,
      view: View,
      player: number,
      busy: Place | null,
    ): Place | null {
      const moveTo = (to: Place): number => {
        if (!tip) tip = to
        const part = 1 - (1 - HASTE) ** steps
        tip = {
          x: tip.x + (to.x - tip.x) * part,
          y: tip.y + (to.y - tip.y) * part,
        }
        return Math.hypot(to.x - tip.x, to.y - tip.y)
      }
      if (busy) {
        moveTo(busy)
        return tip
      }
      const isGone =
        current &&
        (current.at[0] < view.left + 20 ||
          current.at[0] > view.right + 60 + (current.early ?? 0) ||
          current.at[1] < view.top ||
          current.at[1] > view.bottom + 60)
      if (!current || isGone) current = choose(view, player)
      if (!current) {
        tip = null
        return null
      }

      const part = parts.get(current) ?? 0
      const strokes = strokesOf(current, 0)
      const drawn = drawnSoFar(strokes, Math.max(part, 0.001))
      const [x, y] = drawn[drawn.length - 1].points.at(-1) ?? current.at
      // Once he has begun, his hand is as fast as the line.
      const away = moveTo({ x, y })
      if (part === 0 && away > THERE) return tip
      const takes = Math.max(
        LEAST_STEPS,
        Math.min(MOST_STEPS, strokes.length * STEPS_PER_STROKE),
      )
      const next = part + steps / takes
      if (next < 1) {
        parts.set(current, next)
      } else {
        const finished = current
        parts.delete(finished)
        done.push(finished)
        open = open.filter((spot) => spot !== finished)
        current = null
      }
      return tip
    },
    done: (): readonly Spot[] => done,
    /** What he is drawing now, from 0 to 1. */
    job: () => current && { spot: current, part: parts.get(current) ?? 0 },
    /** All that he has begun and not finished. */
    begun: (): readonly (readonly [Spot, number])[] => [...parts],
  }
}
