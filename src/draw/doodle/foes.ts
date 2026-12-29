import type { Beast } from "@/src/sim/beast"
import { grown, sizeOf, type Seen } from "@/src/sim/evolve"
import type { Goon } from "@/src/sim/goon"
import { GROUND_Y } from "@/src/sim/terrain"
import { badGuy, beastDoodle } from "./figures"
import { mutations, recolored, type Body } from "./mutations"
import { place, type Stroke } from "./strokes"

const BODIES: Readonly<Record<Goon["kind"], Body>> = {
  hopper: { x: 0, y: -36, rx: 23, ry: 24 },
  thrower: { x: 0, y: -38, rx: 18, ry: 28 },
  strong: { x: 0, y: -62, rx: 44, ry: 46 },
  bird: { x: 0, y: -19, rx: 25, ry: 18 },
}
const KINDS = ["hopper", "thrower", "strong", "bird"] as const

/** A bad guy with all that has become of it. */
export const goonDoodle = (
  goon: Goon,
  time: number,
  seen: Seen,
  isGone = false,
): Stroke[] => {
  const { kind } = goon
  const much = grown(seen, kind)
  const body = BODIES[kind]
  // On its springs, the hopper is higher in the air.
  const lift = kind === "hopper" && goon.y < GROUND_Y ? -9 : 0
  const at = { ...body, y: body.y + lift }
  const { behind, front } = mutations(KINDS.indexOf(kind), at, much, time)
  const all = [
    ...behind,
    ...badGuy(goon, time, Math.min(1, much), isGone),
    ...front,
  ]
  return place(recolored(all, much), [0, 0], { scale: sizeOf(goon.form) })
}

const TIGER: Body = { x: -6, y: -8, rx: 60, ry: 32 }
const TIGER_HEAD: Body = { x: 54, y: -20, rx: 28, ry: 26 }
const DRAGON: Body = { x: -8, y: -12, rx: 76, ry: 42 }
const DRAGON_HEAD: Body = { x: 71, y: -26, rx: 37, ry: 34 }

export const foeDoodle = (beast: Beast, time: number, seen: Seen): Stroke[] => {
  const much = grown(seen, beast.kind)
  // While it lies there or is only drawn, it is seen as it was made.
  const isWhole = !["drawn", "dizzy", "beaten"].includes(beast.mood)
  const isDragon = beast.kind === "dragon"
  const { behind, front } = isWhole
    ? isDragon
      ? mutations(5, DRAGON, much, time, DRAGON_HEAD)
      : mutations(4, TIGER, much, time, TIGER_HEAD)
    : { behind: [], front: [] }
  const tiger = Math.min(1, grown(seen, "tiger"))
  const doodle = beastDoodle(beast, time, tiger, Math.min(1, much))
  return [...recolored([...behind, ...doodle, ...front], much)]
}
