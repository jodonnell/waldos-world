import type { Game } from "@/src/sim/game"
import { LEVEL } from "@/src/sim/level"
import { isAfloat, MOON } from "@/src/sim/moon"

type Ends = Readonly<{ left: number; right: number }>
export type Land = Ends &
  Readonly<{
    /** What is seen while there is somebody to fight, or while one floats. */
    room: Ends
    /** Whether one gets so high up that the page has to follow. */
    isHigh: boolean
    isAfloat: boolean
  }>

export const FOREST: Land = {
  left: LEVEL.left,
  right: LEVEL.arena.right,
  room: LEVEL.arena,
  isHigh: false,
  isAfloat: false,
}

/** Where the game is being played, as far as it matters for how it is shown. */
export const landOf = ({ flight }: Pick<Game, "flight">): Land =>
  flight
    ? {
        left: MOON.left,
        right: MOON.right,
        room: MOON.column,
        isHigh: true,
        isAfloat: isAfloat(flight),
      }
    : FOREST
