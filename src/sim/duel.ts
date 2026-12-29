import type { Box } from "./box"
import type { GameEvent } from "./game"
import type { Style } from "./chimera"
import type { SCRIPT } from "./lines"
import type { Player } from "./player"
import type { Pit, Platform } from "./terrain"

export type Context = Readonly<{
  /** Its place counts from the left of the arena, too. */
  player: Player
  /** Draws a whole number from 0 to just below `max`. */
  roll: (max: number) => number
}>

export type Target = Readonly<{ id: string; box: Box }>

/** What happened, for whoever makes it heard, and what Waldo says to it. */
export type News = Readonly<{
  events: readonly GameEvent[]
  beat?: keyof typeof SCRIPT
}>

/**
 * What the band does while all four kids draw: it goes along with one of them, all pull at
 * it at once, or it is silent. `wild` is from 0 to 1.
 */
export type Cue = Readonly<{ lead: Style | "all" | null; wild: number }>

/**
 * A fight as large as the page, with rules of its own. All places in it count from the
 * left of the arena, which is as wide as the page.
 */
export type Duel<State> = Readonly<{
  create: () => State
  /** How it begins for whoever has died in it, if not from its start. */
  again?: (state: State) => State
  step: (state: State, context: Context) => State
  /** What hurts the player: a little smaller than it looks. */
  hazards: (state: State) => readonly Box[]
  /** What stops bullets. The first one that is hit counts. */
  targets: (state: State) => readonly Target[]
  /** If it matters, with where the shot was. */
  hit: (
    state: State,
    id: string,
    at?: Readonly<{ x: number; y: number }>,
  ) => State
  /** From 1 down to 0, when it is won. */
  health: (state: State) => number
  /** What there is to stand on, and to fall into. */
  land: (
    state: State,
  ) => Readonly<{ pits: readonly Pit[]; platforms: readonly Platform[] }>
  news: (before: State, after: State) => News
  /** Without this the band plays what it always does. */
  cue?: (state: State) => Cue
}>
