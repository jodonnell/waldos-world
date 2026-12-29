import { DUELISTS } from "./beast"
import type { Box } from "./box"
import { BUILDER, posesOf, type Builder } from "./builder"
import { LEVEL } from "./level"
import type { Player } from "./player"
import { randomBelow } from "./random"
import type { Pit, Platform } from "./terrain"
import type { Duel, News, Target } from "./duel"
import { EATER, UVULA, type Eater } from "./eater"
import { faceAt as foldAt, FOLDED, type Fold } from "./fold"
import { faceAt, PAGE, type Page } from "./page"
import { bannerAt, RACE, rivalAt, type Race } from "./race"
import { BODY, HEAD, SHIFTER, type Shifter } from "./shifter"
import { headAt, TOPPLER, type Toppler } from "./toppler"
import { headOf, WAR, type War } from "./war"

type States = {
  builder: Builder
  shifter: Shifter
  eater: Eater
  toppler: Toppler
  war: War
  page: Page
  fold: Fold
  race: Race
}
/** All that is fought so, which the race against Waldo is as well. */
export type FightName = keyof States
export type Tiger = Exclude<FightName, "race">
/** A duel that is being fought. */
export type Fight = {
  [Name in FightName]: Readonly<{ name: Name; state: States[Name] }>
}[FightName]

const DUELS: Readonly<{ [Name in FightName]: Duel<States[Name]> }> = {
  builder: BUILDER,
  shifter: SHIFTER,
  eater: EATER,
  toppler: TOPPLER,
  war: WAR,
  page: PAGE,
  fold: FOLDED,
  race: RACE,
}
/** Whose they are, one after the other. The last one is by all four kids at once. */
export const ROUNDS = [...DUELISTS, "all"] as const
type Round = (typeof ROUNDS)[number]
/** What each of them has made: one of these comes in each game. */
const MADE: Readonly<Record<Round, readonly Tiger[]>> = {
  abstract: ["builder", "shifter"],
  weird: ["eater", "toppler"],
  all: ["war", "page", "fold"],
}
export const TIGERS = Object.values(MADE).flat()
export const FIGHTS: readonly FightName[] = [...TIGERS, "race"]
export const makerOf = (tiger: Tiger): Round =>
  ROUNDS.find((round) => MADE[round].includes(tiger))!

export type Tigers = Readonly<Record<Round, Tiger>>
export const drawTigers = (random: number) => {
  let left = random
  const pick = (round: Round) => {
    const drawn = randomBelow(left, MADE[round].length)
    left = drawn.random
    return MADE[round][drawn.value]
  }
  const tigers: Tigers = {
    abstract: pick("abstract"),
    weird: pick("weird"),
    all: pick("all"),
  }
  return { tigers, random: left }
}

/** The state of a fight is always one of its own rules, which can't be told by its type. */
const rulesOf = ({ name }: Fight) => DUELS[name] as unknown as Duel<unknown>

/** In a duel, places count from here. */
export const DUEL_LEFT = LEVEL.arena.left

const inArena = <Place extends { left: number }>(place: Place): Place => ({
  ...place,
  left: place.left + DUEL_LEFT,
})

export const beginDuel = (name: FightName): Fight =>
  ({ name, state: DUELS[name].create() }) as Fight

/** The same fight for whoever has died in it. */
export const retryDuel = (fight: Fight): Fight => {
  const { again, create } = rulesOf(fight)
  return { ...fight, state: again?.(fight.state) ?? create() } as Fight
}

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

/** With the shot that hits it, which is where it is on the page. */
export const hitDuel = (
  fight: Fight,
  id: string,
  { x, y }: Readonly<{ x: number; y: number }> = { x: DUEL_LEFT, y: 0 },
): Fight => {
  const at = { x: x - DUEL_LEFT, y }
  return { ...fight, state: rulesOf(fight).hit(fight.state, id, at) } as Fight
}

export const healthOf = (fight: Fight): number =>
  rulesOf(fight).health(fight.state)

export const cueOf = (fight: Fight) => rulesOf(fight).cue?.(fight.state) ?? null

const wide = <Place extends Pit | Platform>(place: Place): Place => ({
  ...inArena(place),
  right: place.right + DUEL_LEFT,
})

export const landOf = (fight: Fight) => {
  const { pits, platforms } = rulesOf(fight).land(fight.state)
  return { pits: pits.map(wide), platforms: platforms.map(wide) }
}

/** What one looks at: its head, or what dangles in its mouth. */
const facing = ({ name, state }: Fight) => {
  switch (name) {
    case "builder":
      return posesOf(state)[state.mood === "end" ? "body" : "head"]
    case "shifter":
      return state.parts[state.mood === "end" ? BODY : HEAD]
    case "eater":
      return state.isInside ? { x: UVULA.x, y: UVULA.top } : state.head
    case "toppler":
      return headAt(state)
    case "war":
      return headOf(state)
    case "page":
      return faceAt(state)
    case "fold":
      return foldAt(state)
    case "race":
      return state.leg === 2 ? bannerAt(state) : rivalAt(state)
  }
}
export const faceOf = (fight: Fight) => {
  const { x, y } = facing(fight)
  return { x: x + DUEL_LEFT, y }
}
