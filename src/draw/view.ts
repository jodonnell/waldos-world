import { lettersSaid } from "@/src/sim/talk"
import { DRAWN_STEPS } from "@/src/sim/beast"
import { TELL_STEPS, type Game } from "@/src/sim/game"
import { LEVEL } from "@/src/sim/level"
import { PAGE_WIDTH } from "@/src/sim/terrain"

/** One way to show the game. All of them show the same game. */
export type View = Readonly<{
  /** Shows it between two steps: at the first for 0, and at the second for 1. */
  draw: (before: Game, game: Game, alpha: number) => void
}>

const mix = (from: number, to: number, part: number) =>
  from + (to - from) * part

type Place = Readonly<{ x: number; y: number }>

/** Where something is between two steps. If it jumped far, it is there at once. */
export const between = (
  before: Place | null,
  now: Place,
  alpha: number,
): Place =>
  before && Math.hypot(now.x - before.x, now.y - before.y) < 100
    ? { x: mix(before.x, now.x, alpha), y: mix(before.y, now.y, alpha) }
    : now

/** The left edge of what is seen, with the player a little left of the middle. */
export const createCamera = () => {
  let left: number | null = null
  let last = 0
  return (x: number, seconds: number): number => {
    const to = Math.max(
      LEVEL.left,
      Math.min(LEVEL.arena.right - PAGE_WIDTH, x - 480),
    )
    const passed = Math.max(0, seconds - last)
    last = seconds
    const isFar = left === null || Math.abs(to - left) > PAGE_WIDTH
    left = isFar ? to : mix(to, left!, Math.exp(-passed * 9))
    return left
  }
}

/** Where Waldo's pencil is, and how far he is with what he draws, from 0 to 1. */
export const pencil = (game: Game): (Place & { part: number }) | null => {
  const { step, player, beast, rocksAt, waterAt, trick } = game
  if (beast?.mood === "drawn") {
    return { x: beast.x, y: beast.y, part: beast.since / DRAWN_STEPS }
  }
  if (waterAt !== null && step < waterAt) {
    const part = 1 - (waterAt - step) / TELL_STEPS
    return { x: player.x + player.facing * 40, y: player.y - 50, part }
  }
  if (rocksAt !== null && step < rocksAt && rocksAt - step < TELL_STEPS) {
    const part = 1 - (rocksAt - step) / TELL_STEPS
    const rock = LEVEL.rocks[Math.floor(part * LEVEL.rocks.length)]
    return { x: (rock.left + rock.right) / 2, y: rock.y, part }
  }
  const { left, right } = trick.pit
  if (trick.growth > 0 && player.x > left - 600 && player.x < right) {
    return { x: right, y: LEVEL.rocks[0].y, part: 0 }
  }
  return null
}

/** What Waldo has said of his line so far, letter by letter. */
export const words = ({ talk, step }: Game): string =>
  talk.said ? talk.said.text.slice(0, lettersSaid(talk.said, step)) : ""
