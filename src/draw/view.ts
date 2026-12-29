import { lettersSaid } from "@/src/sim/talk"
import { TELL_STEPS, type Game } from "@/src/sim/game"
import type { Goon } from "@/src/sim/goon"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

/** One way to show the game. All of them show the same game. */
export type View = Readonly<{
  canvas: HTMLCanvasElement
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

/** Doodles are drawn anew this many times a second, so that they are alive. */
const BOILS = 8

/** The seed for the drawing that is seen at a time, in steps. */
export const boil = (time: number): number =>
  Math.floor((time * BOILS) / STEPS_PER_SECOND) * 13

/** Waldo says that the last one is the strong one. */
export const isStrong = ({ min }: Goon): boolean =>
  min === LEVEL.goons[LEVEL.goons.length - 1].min

const SHAKE_STEPS = 20

/** How much the page shakes as Waldo changes something, from 1 down to 0. */
export const shaking = (game: Game, time: number): number =>
  Math.max(0, 1 - (time - game.changedAt) / SHAKE_STEPS)

/** How much of the rocks he has drawn, from 0 to 1. */
export const rocksDrawn = ({ rocksAt, step }: Game): number =>
  rocksAt === null
    ? 0
    : Math.max(0, Math.min(1, 1 - (rocksAt - step) / TELL_STEPS))

/** Where the tip of Waldo's pencil is, if it is there. Nobody ever sees him. */
export const pencil = (game: Game, time: number): Place | null => {
  const { player, beast, waterAt, trick, step } = game
  /** Goes back and forth over what he draws. */
  const scribble = (x: number, y: number, width: number, height: number) => ({
    x: x + Math.sin(time * 0.55) * width,
    y: y + Math.sin(time * 0.37) * height,
  })
  if (beast?.mood === "drawn") return scribble(beast.x, beast.y, 80, 45)
  if (waterAt !== null && step < waterAt) {
    return scribble(player.x + player.facing * 34, player.y - 54, 14, 8)
  }
  const part = rocksDrawn(game)
  if (part > 0 && part < 1) {
    const rock = LEVEL.rocks[Math.floor(part * LEVEL.rocks.length)]
    return scribble((rock.left + rock.right) / 2, rock.y + 15, 65, 14)
  }
  const { left, right } = trick.pit
  if (trick.growth > 0 && player.x > left - 600 && player.x < right) {
    return trick.sprung
      ? scribble(right, GROUND_Y, 10, 30)
      : { x: right + 10, y: GROUND_Y - 50 + Math.sin(time * 0.1) * 8 }
  }
  return null
}

/** What Waldo has said of his line so far, letter by letter. */
export const words = ({ talk, step }: Game): string =>
  talk.said ? talk.said.text.slice(0, lettersSaid(talk.said, step)) : ""
