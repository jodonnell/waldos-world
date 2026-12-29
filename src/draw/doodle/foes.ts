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
