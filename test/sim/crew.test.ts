import { expect, it } from "vitest"
import {
  BEST_LEVEL,
  levelOf,
  MEMBERS,
  NEW_CREW,
  practise,
  type LevelUp,
  type Member,
} from "@/src/sim/crew"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { GROUND_Y } from "@/src/sim/terrain"
import { botInput } from "./bot"

const SECOND = STEPS_PER_SECOND

/** What the crew has seen while somebody does the same all the time. */
const learned = (
  inputAt: (step: number) => Partial<Input>,
  steps = 4 * SECOND,
  from: Partial<Game> = {},
) => {
  let game: Game = { ...createGame(1), ...from }
  for (let i = 0; i < steps; i += 1) {
    game = stepGame(game, { ...NO_INPUT, ...inputAt(i) })
  }
  return game.crew
}
const tapping = (key: keyof Input) => (step: number) => ({
  [key]: step % 40 < 5,
})

it("begins with everybody at level 1", () => {
  for (const who of MEMBERS) expect(levelOf(NEW_CREW, who)).toBe(1)
})

it("takes more and more to get to the next level, up to the best", () => {
  const needed: number[] = []
  let [crew, seen] = [NEW_CREW, 0]
  while (levelOf(crew, "flo") < BEST_LEVEL) {
    const after = practise(crew, { flo: 1 })
    crew = after.crew
    seen += 1
    if (after.levelUps.length === 0) continue
    needed.push(seen)
    seen = 0
  }
  expect(needed).toHaveLength(BEST_LEVEL - 1)
  expect(needed.at(-1)).toBeGreaterThan(needed[0])
  expect(practise(crew, { flo: 1000 }).levelUps).toEqual([])
})

it("tells who has leveled up, once", () => {
  const { crew, levelUps } = practise(NEW_CREW, { gus: 1e6 })
  expect(levelUps).toEqual([{ who: "gus", level: BEST_LEVEL }])
  expect(practise(crew, {}).levelUps).toEqual([])
})

it.each<[string, Member, (step: number) => Partial<Input>]>([
  ["jump", "mo", tapping("jump")],
  ["dash", "flo", tapping("dash")],
  ["duck", "benji", tapping("down")],
  ["shoot", "dot", () => ({ shoot: true })],
  ["miss", "morgan", () => ({ shoot: true, up: true })],
  ["run on", "gus", () => ({ right: true })],
  ["hold still", "juno", () => ({})],
])("teaches one of them as you %s", (_, who, inputAt) => {
  expect(learned(inputAt)[who]).toBeGreaterThan(0)
  const others = who === "juno" ? () => ({ right: true }) : () => ({})
  expect(learned(others)[who]).toBe(0)
})

it("teaches Benji more by lava", () => {
  const { left, right } = LEVEL.pits[0]
  const game = createGame(1)
  const player = { ...game.player, x: (left + right) / 2, y: GROUND_Y }
  expect(learned(() => ({}), SECOND, { player }).benji).toBeGreaterThan(0)
})

it("doesn't teach Gus by going back and forth", () => {
  const there = learned((step) => ({ right: step < SECOND }), SECOND)
  const again = learned(
    (step) => (step % SECOND < SECOND / 2 ? { right: true } : { left: true }),
    10 * SECOND,
  )
  expect(again.gus).toBeLessThanOrEqual(there.gus)
})

it("teaches all of them in a fight to the end, and remembers it in a new game", () => {
  let game = createGame(4)
  const levelUps: LevelUp[] = []
  while (game.phase !== "won" && game.step < 400 * SECOND) {
    game = stepGame(game, botInput(game))
    levelUps.push(...game.levelUps)
  }
  for (const who of ["nash", "winnie", "tiny", "dash", "oscar"] as const) {
    expect(levelUps.map((each) => each.who)).toContain(who)
  }
  expect(createGame(5, game.seen, game.crew).crew).toEqual(game.crew)
})
