import { arenaOf } from "@/src/sim/duels"
import { bodyAt, CHEAT, FEET } from "@/src/sim/toppler"
import { scribbledTo } from "@/src/sim/builder"
import { lettersSaid } from "@/src/sim/talk"
import { TELL_STEPS, type Game } from "@/src/sim/game"
import { WALDOS } from "./creatures"
import { ceilingDrawn } from "./duels/house"
import { grown } from "@/src/sim/evolve"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { CEILING_Y, GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

/** Shows the game. */
export type View = Readonly<{
  /** Is told of each step, so that nothing that happens in one is missed. */
  see: (game: Game) => void
  /**
   * Shows it between two steps: at the first for 0, and at the second for 1. What Waldo says isn't
   * written down while it is heard.
   */
  draw: (before: Game, game: Game, alpha: number, isHeard?: boolean) => void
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

/** Doodles are drawn anew this many times a second, so that they are alive. */
const BOILS = 8

/** The seed for the drawing that is seen at a time, in steps. */
export const boil = (time: number): number =>
  Math.floor((time * BOILS) / STEPS_PER_SECOND) * 13

const SHAKE_STEPS = 20

/** How much the page shakes as Waldo changes something, from 1 down to 0. */
export const shaking = (game: Game, time: number): number =>
  Math.max(0, 1 - (time - game.changedAt) / SHAKE_STEPS)

/** How much of the rocks he has drawn, from 0 to 1. */
export const rocksDrawn = ({ rocksAt, step }: Game): number =>
  rocksAt === null
    ? 0
    : Math.max(0, Math.min(1, 1 - (rocksAt - step) / TELL_STEPS))

/** Up and down, quickly. */
const flick = (time: number) => Math.sin(time * 1.4) * 55

/** Where the tip of Waldo's pencil is, if it is there. Nobody ever sees him. */
export const pencil = (game: Game, time: number): Place | null => {
  const { player, beast, duel, trick } = game
  /** Goes back and forth over what he draws. */
  const scribble = (x: number, y: number, width: number, height: number) => ({
    x: x + Math.sin(time * 0.55) * width,
    y: y + Math.sin(time * 0.37) * height,
  })
  if (beast?.mood === "drawn" || beast?.mood === "redrawn")
    return scribble(beast.x, beast.y, 80, 45)
  if (beast?.mood === "cheated") {
    return beast.artist === "anime"
      ? scribble(beast.x, beast.y + 40, 60, 6)
      : scribble(beast.x - 10, beast.y - 14, 45, 16)
  }
  if (duel?.name === "toppler" && duel.state.mood === "cheat") {
    // Legs on its back, one after the other.
    const next = (duel.state.t - CHEAT.reel) / CHEAT.each
    const slot = Math.max(0, Math.min(FEET.length - 1, Math.floor(next)))
    const body = bodyAt(duel.state)
    const x = arenaOf(duel).left + body.x + FEET[slot] * 0.9
    return scribble(x, body.y - 150, 12, 40)
  }
  if (duel?.name === "house" && duel.state.mood === "warn") {
    const part = ceilingDrawn(duel.state)
    const x = arenaOf(duel).left + PAGE_WIDTH * part
    if (part < 1) return { x, y: CEILING_Y + flick(time) * 0.3 }
  }
  if (duel?.name === "builder" && duel.state.mood === "lava") {
    const at = scribbledTo(duel.state.t)
    if (at < 1)
      return { x: arenaOf(duel).left + PAGE_WIDTH * at, y: 645 + flick(time) }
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

/** Waldo comes back to a bad guy so many times for each change. */
const VISITS = 3
const STAY = 0.4

/** Where his pencil is at a bad guy that he goes on with, until the kids take it from him. */
export const touchUp = (
  { goons, beast, seen }: Game,
  time: number,
  view: Readonly<{ left: number; right: number }>,
): Place | null => {
  const isAt = (much: number) =>
    much > 0 && much < WALDOS && (much * VISITS) % 1 < STAY
  const goon = goons.find(
    ({ kind, x }) => x > view.left && x < view.right && isAt(grown(seen, kind)),
  )
  // Whoever else draws the tiger wouldn't let him.
  const isHis = beast?.artist === "waldo"
  const isBeast = beast && isHis && isAt(grown(seen, beast.kind))
  const at = isBeast ? beast : goon && { x: goon.x, y: goon.y - 40 }
  if (!at) return null
  return {
    x: at.x + Math.sin(time * 0.5) * 30,
    y: at.y + Math.sin(time * 0.34) * 26,
  }
}

/** What Waldo has said of his line so far, letter by letter. */
export const words = ({ talk, step }: Game): string =>
  talk.said ? talk.said.text.slice(0, lettersSaid(talk.said, step)) : ""
