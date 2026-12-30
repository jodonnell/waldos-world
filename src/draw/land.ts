import type { Game } from "@/src/sim/game"
import { arenaOf } from "@/src/sim/duels"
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
    /** Whether every jump is a high one. */
    isLight: boolean
  }>

export const FOREST: Land = {
  left: LEVEL.left,
  right: LEVEL.arena.right,
  room: LEVEL.arena,
  isHigh: false,
  isAfloat: false,
  isLight: false,
}

/** Where the game is being played, as far as it matters for how it is shown. */
export const landOf = ({
  flight,
  duel = null,
  beast = null,
}: Pick<Game, "flight"> & Partial<Pick<Game, "duel" | "beast">>): Land =>
  flight
    ? {
        left: MOON.left,
        right: MOON.right,
        room: duel ? arenaOf(duel) : MOON.column,
        // In a fight all of the page is seen anyway.
        isHigh: !duel,
        isAfloat: isAfloat(flight),
        isLight: flight.mood === "before",
      }
    : { ...FOREST, isHigh: !duel && !beast }
