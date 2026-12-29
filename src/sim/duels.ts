import type { Box } from "./box"
import { LEVEL } from "./level"
import type { Player } from "./player"
import { randomBelow } from "./random"
import type { Pit, Platform } from "./terrain"
import type { News, Target } from "./duel"
import { EATER, type Eater } from "./eater"

/** Whose tigers are fought in a duel, in this order. */
export const DUELISTS = ["weird"] as const

/** A duel that is being fought. */
export type Fight = Readonly<{ name: "eater"; state: Eater }>

/** In a duel, places count from here. */
export const DUEL_LEFT = LEVEL.arena.left

const inArena = <Place extends { left: number }>(place: Place): Place => ({
  ...place,
  left: place.left + DUEL_LEFT,
})

export const beginDuel = (): Fight => ({
  name: "eater",
  state: EATER.create(),
})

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
  const state = EATER.step(fight.state, { player: near, roll })
  const news = EATER.news(fight.state, state)
  return { duel: { ...fight, state }, random: left, news }
}

export const hazardsOf = ({ state }: Fight): readonly Box[] =>
  EATER.hazards(state).map(inArena)

export const targetsOf = ({ state }: Fight): readonly Target[] =>
  EATER.targets(state).map(({ id, box }) => ({ id, box: inArena(box) }))

export const hitDuel = (fight: Fight, id: string): Fight => ({
  ...fight,
  state: EATER.hit(fight.state, id),
})

export const healthOf = ({ state }: Fight): number => EATER.health(state)

const wide = <Place extends Pit | Platform>(place: Place): Place => ({
  ...inArena(place),
  right: place.right + DUEL_LEFT,
})

export const landOf = ({ state }: Fight) => {
  const { pits, platforms } = EATER.land(state)
  return { pits: pits.map(wide), platforms: platforms.map(wide) }
}
