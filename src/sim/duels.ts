import type { Box } from "./box"
import { LEVEL } from "./level"
import type { Player } from "./player"
import { randomBelow } from "./random"
import type { Pit, Platform } from "./terrain"
import type { News, Target } from "./duel"
import type { Duel } from "./duel"
import { EATER, UVULA, type Eater } from "./eater"
import { headAt, TOPPLER, type Toppler } from "./toppler"

/** Whose tigers are fought in a duel, in this order. */
export const DUELISTS = ["weird"] as const

type States = { eater: Eater; toppler: Toppler }
export type Tiger = keyof States
/** A duel that is being fought. */
export type Fight = {
  [Name in Tiger]: Readonly<{ name: Name; state: States[Name] }>
}[Tiger]

const DUELS: Readonly<{ [Name in Tiger]: Duel<States[Name]> }> = {
  eater: EATER,
  toppler: TOPPLER,
}
/** Those that Benji has made: one of them comes in each game. */
export const TIGERS = Object.keys(DUELS) as Tiger[]

/** The state of a fight is always one of its own rules, which can't be told by its type. */
const rulesOf = ({ name }: Fight) => DUELS[name] as unknown as Duel<unknown>

/** In a duel, places count from here. */
export const DUEL_LEFT = LEVEL.arena.left

const inArena = <Place extends { left: number }>(place: Place): Place => ({
  ...place,
  left: place.left + DUEL_LEFT,
})

export const beginDuel = (name: Tiger): Fight =>
  ({ name, state: DUELS[name].create() }) as Fight

export const stepDuel = (
  fight: Fight,
  player: Player,
  random: number,
): { duel: Fight; random: number; news: News } => {
  let left = random
  const roll = (max: number) => {
    const drawn = randomBelow(left, max)
    left = drawn.random
    return drawn.value
  }
  const near = { ...player, x: player.x - DUEL_LEFT }
  const rules = rulesOf(fight)
  const state = rules.step(fight.state, { player: near, roll })
  const news = rules.news(fight.state, state)
  return { duel: { ...fight, state } as Fight, random: left, news }
}

export const hazardsOf = (fight: Fight): readonly Box[] =>
  rulesOf(fight).hazards(fight.state).map(inArena)

export const targetsOf = (fight: Fight): readonly Target[] =>
  rulesOf(fight)
    .targets(fight.state)
    .map(({ id, box }) => ({ id, box: inArena(box) }))

export const hitDuel = (fight: Fight, id: string): Fight =>
  ({ ...fight, state: rulesOf(fight).hit(fight.state, id) }) as Fight

export const healthOf = (fight: Fight): number =>
  rulesOf(fight).health(fight.state)

const wide = <Place extends Pit | Platform>(place: Place): Place => ({
  ...inArena(place),
  right: place.right + DUEL_LEFT,
})

export const landOf = (fight: Fight) => {
  const { pits, platforms } = rulesOf(fight).land(fight.state)
  return { pits: pits.map(wide), platforms: platforms.map(wide) }
}

/** What one looks at: its head, or what dangles in its mouth. */
export const faceOf = ({ name, state }: Fight) => {
  const { x, y } =
    name === "toppler"
      ? headAt(state)
      : state.isInside
        ? { x: UVULA.x, y: UVULA.top }
        : state.head
  return { x: x + DUEL_LEFT, y }
}
