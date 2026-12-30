import { expect, it } from "vitest"
import { MEMBERS } from "@/src/sim/crew"
import { atDuel, createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { facesOf, KIDS, SCRIPT } from "@/src/sim/lines"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { botInput } from "./bot"

const TEXTS = KIDS.map(({ text }) => text)
/** All that is said for so many steps, in order. */
const heard = (
  start: Game,
  steps: number,
  way: (game: Game) => Input = () => NO_INPUT,
) => {
  const texts: string[] = []
  let game = start
  for (let i = 0; i < steps; i += 1) {
    game = stepGame(game, way(game))
    const text = game.talk.said?.text
    if (text && text !== texts.at(-1)) texts.push(text)
  }
  return { texts, game }
}
const MINUTE = 60 * STEPS_PER_SECOND

it("has a line for each of the kids, and one for all artists", () => {
  const met = KIDS.flatMap(({ who }) => who)
  expect(new Set(met)).toEqual(new Set(MEMBERS))
})

it("introduces the band to who waits, before the rest of the story", () => {
  const { texts } = heard(createGame(1), MINUTE)
  const [, friends, guy] = SCRIPT.intro
  const band = texts.slice(texts.indexOf(friends) + 1, texts.indexOf(guy))
  expect(band).toEqual([...SCRIPT.band])
})

it("introduces all of them once, whenever he has nothing else to say", () => {
  // Oscar has something to copy already.
  const start = createGame(1)
  const player = { ...start.player, x: LEVEL.start + 1400 }
  const crew = { ...start.crew, oscar: 1 }
  const { texts } = heard({ ...start, player, crew, goons: [] }, 3 * MINUTE)
  const met = texts.filter((text) => TEXTS.includes(text))
  expect(met.toSorted()).toEqual(TEXTS.toSorted())
})

it("tells the story to who runs ahead, and meets the band later", () => {
  const { texts } = heard(createGame(1), 2 * MINUTE, botInput)
  expect(texts).toContain(SCRIPT.lake[0])
  expect(texts).toContain(SCRIPT.tiger[0])
  expect(texts.filter((text) => TEXTS.includes(text)).length).toBeGreaterThan(0)
  const met = texts.filter((text) => TEXTS.includes(text))
  expect(new Set(met).size).toBe(met.length)
})

it("doesn't introduce Oscar before he has made a noise", () => {
  const { texts } = heard(createGame(1), 3 * MINUTE)
  expect(texts).not.toContain(SCRIPT.oscar[0])
})

it("introduces the artists only once somebody walks through their forest", () => {
  const { texts } = heard(createGame(1), 2 * MINUTE)
  expect(texts).not.toContain(SCRIPT.artists[0])
})

it("has Benji complain about his own tiger, and be told to shut up", () => {
  const { texts } = heard(atDuel(createGame(1), "toppler"), MINUTE, (game) => ({
    ...botInput(game),
    isInvincible: true,
  }))
  const at = texts.indexOf(SCRIPT.under[0])
  expect(texts.slice(at, at + 3)).toEqual([...SCRIPT.under])
  expect(facesOf(SCRIPT.under[1])).toEqual(["benji"])
  expect(facesOf(SCRIPT.under[2])).toEqual([])
})

it("introduces nobody on the moon", () => {
  const { texts } = heard(createGame(1, undefined, undefined, 2), MINUTE)
  expect(texts.filter((text) => TEXTS.includes(text))).toEqual([])
})
