import type { Beast } from "@/src/sim/beast"
import { grown, sizeOf, type Seen } from "@/src/sim/evolve"
import type { Goon } from "@/src/sim/goon"
import { badGuy, beastDoodle } from "./figures"
import { mutations, recolored, type Body } from "./mutations"
import { place, type Stroke } from "./strokes"

/** A bad guy as Waldo draws it, before the kids do. */
export const goonDoodle = (
  goon: Goon,
  time: number,
  seen: Seen,
  isGone = false,
): Stroke[] =>
  place(
    badGuy(goon, time, Math.min(1, grown(seen, goon.kind)), isGone),
    [0, 0],
    { scale: sizeOf(goon.form) },
  )

const TIGER: Body = { x: -6, y: -8, rx: 60, ry: 32 }
const TIGER_HEAD: Body = { x: 54, y: -20, rx: 28, ry: 26 }

export const foeDoodle = (beast: Beast, time: number, seen: Seen): Stroke[] => {
  const much = grown(seen, beast.kind)
  // While it lies there or is only drawn, it is seen as it was made.
  const isWhole = !["drawn", "dizzy"].includes(beast.mood)
  const { behind, front } = isWhole
    ? mutations(4, TIGER, much, time, TIGER_HEAD)
    : { behind: [], front: [] }
  const doodle = beastDoodle(beast, time, Math.min(1, much))
  return [...recolored([...behind, ...doodle, ...front], much)]
}
