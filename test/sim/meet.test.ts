import { expect, it } from "vitest"
import { MEMBERS } from "@/src/sim/crew"
import { atDuel, createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { facesOf, KIDS, SCRIPT } from "@/src/sim/lines"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { SILENCE, stepsFor } from "@/src/sim/talk"
import { botInput } from "./bot"

const TEXTS = KIDS.map(({ text }) => text)
const MINUTE = 60 * STEPS_PER_SECOND

/** Somebody who has jumped all but once of what Mo needs to level up, while Waldo is quiet. */
const nearly = (more: Partial<Game> = {}): Game => {
  const game = createGame(1)
  const crew = { ...game.crew, mo: 2 }
  return { ...game, crew, beats: 1, talk: SILENCE, ...more }
}
const jump = (game: Game) => stepGame(game, { ...NO_INPUT, jump: true })
const saidNext = ({ talk }: Game) => talk.said?.text ?? talk.next[0]
const twins = KIDS.find(({ who }) => who.includes("mo"))!.text

it("has a line for each of the kids, and one for all artists", () => {
  expect(new Set(KIDS.flatMap(({ who }) => who))).toEqual(new Set(MEMBERS))
})

it("introduces a kid who has just leveled up", () => {
  const game = jump(nearly())
  expect(game.levelUps.map(({ who }) => who)).toEqual(["mo"])
  expect(saidNext(game)).toBe(twins)
  expect(facesOf(twins)).toEqual(["mo", "flo"])
})

it("tells that there are artists before the first of them", () => {
  const { crew } = nearly()
  const still = nearly({ crew: { ...crew, juno: 149 } })
  expect(saidNext(stepGame(still, NO_INPUT))).toBe(SCRIPT.artists[0])
  const introduced = [SCRIPT.artists[0]]
  expect(saidNext(stepGame({ ...still, introduced }, NO_INPUT))).toBe(
    KIDS.find(({ who }) => who.length === 1 && who[0] === "juno")!.text,
  )
})

it("leaves it for another time while he says something else", () => {
  const said = { text: SCRIPT.goons[0], since: 0 }
  const game = jump(nearly({ talk: { said, next: [] } }))
  expect(game.talk).toEqual({ said, next: [] })
  expect(game.introduced).toEqual([])
})

it("introduces a kid later if he was busy, once he has been quiet for a while", () => {
  const said = { text: SCRIPT.wider[0], since: 0 }
  const introduced = TEXTS.filter((text) => text !== twins)
  let game = jump(nearly({ introduced, talk: { said, next: [] } }))
  const nextLine = () => {
    let quiet = 0
    for (; !game.talk.said; quiet += 1) game = stepGame(game, NO_INPUT)
    return quiet
  }
  while (game.talk.said) game = stepGame(game, NO_INPUT)
  expect(nextLine()).toBeGreaterThan(STEPS_PER_SECOND)
  expect(saidNext(game)).toBe(twins)
  // And then not once more.
  while (!game.introduced.includes(twins)) game = stepGame(game, NO_INPUT)
  expect(saidNext(stepGame(game, NO_INPUT))).toBeUndefined()
})

it("leaves it for another time if a joke is about to come", () => {
  const { player } = createGame(1)
  const furthest = LEVEL.arena.left
  const near = { ...player, x: LEVEL.tells.bird - 100 }
  expect(saidNext(jump(nearly({ player: near, furthest })))).toBeUndefined()
  const far = { ...player, x: LEVEL.tells.bird - 2500 }
  expect(saidNext(jump(nearly({ player: far, furthest })))).toBe(twins)
})

it("introduces nobody twice", () => {
  const game = jump(nearly({ introduced: [twins] }))
  expect(saidNext(game)).toBeUndefined()
})

it("introduces somebody again if hardly anything of it was heard", () => {
  const cutOffAfter = (steps: number) => {
    let game = jump(nearly())
    const until = game.step + steps
    while (game.step < until) game = stepGame(game, NO_INPUT)
    const player = { ...game.player, hp: 0 }
    game = stepGame({ ...game, player }, NO_INPUT)
    return stepGame(game, NO_INPUT).introduced
  }
  expect(cutOffAfter(20)).toEqual([])
  expect(cutOffAfter(Math.floor(stepsFor(twins) * 0.8))).toEqual([twins])
})

it("introduces most of them by the end of the first level", () => {
  let game = createGame(1)
  while (game.phase !== "won") game = stepGame(game, botInput(game))
  expect(game.introduced.length).toBeGreaterThan(TEXTS.length / 2)
})

it("has Benji complain about his own tiger, and be told to shut up", () => {
  let game = atDuel(createGame(1), "toppler")
  const texts: string[] = []
  for (let i = 0; i < MINUTE; i += 1) {
    game = stepGame(game, { ...botInput(game), isInvincible: true })
    const text = game.talk.said?.text
    if (text && text !== texts.at(-1)) texts.push(text)
  }
  const at = texts.indexOf(SCRIPT.under[0])
  expect(texts.slice(at, at + 3)).toEqual([...SCRIPT.under])
  expect(facesOf(SCRIPT.under[1])).toEqual(["benji"])
  expect(facesOf(SCRIPT.under[2])).toEqual([])
})
