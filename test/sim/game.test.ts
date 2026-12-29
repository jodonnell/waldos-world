import { describe, expect, it } from "vitest"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { REMARKS, SCRIPT } from "@/src/sim/lines"
import { HALF_WIDTH, MAX_HP } from "@/src/sim/player"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { botInput } from "./bot"

const MINUTE = 60 * STEPS_PER_SECOND

/** Goes on until something is so. */
const until = (
  game: Game,
  input: (game: Game) => Input,
  done: (game: Game) => boolean,
  most = 10 * MINUTE,
) => {
  let now = game
  for (let i = 0; !done(now); i += 1) {
    if (i > most) {
      throw new Error(`stuck at ${now.player.x}, ${now.beast?.mood}`)
    }
    now = stepGame(now, input(now))
  }
  return now
}
const nothing = () => NO_INPUT
const place = (game: Game, x: number): Game => ({
  ...game,
  player: { ...game.player, x },
})
const weak = (game: Game): Game => ({
  ...game,
  player: { ...game.player, hp: 1, safe: 0 },
})

describe("the first minute", () => {
  it("can be finished, and always goes the same way for a seed", () => {
    const finish = () =>
      until(createGame(1), botInput, ({ phase }) => phase === "won")
    const game = finish()
    expect(game.beast?.mood).toBe("beaten")
    expect(game.weapon).toBe("water")
    expect(finish()).toEqual(game)
  })

  it.each([2, 3, 4, 5])("can be finished with seed %s too", (seed) => {
    until(createGame(seed), botInput, ({ phase }) => phase === "won")
  })

  it("starts again after it is won", () => {
    const won = until(createGame(1), botInput, ({ phase }) => phase === "won")
    const quiet = until(won, nothing, ({ talk }) => talk.said === null)
    const again = stepGame(quiet, { ...NO_INPUT, jump: true })
    expect(again.phase).toBe("playing")
    expect(again.beast).toBeNull()
  })
})

describe("shooting", () => {
  it("goes up beside the head, on the side that he looks to", () => {
    const up = { ...NO_INPUT, up: true, shoot: true }
    const right = stepGame(createGame(1), up)
    expect(right.shots[0].x).toBeGreaterThan(right.player.x + HALF_WIDTH)
    const turned = stepGame(createGame(1), { ...NO_INPUT, left: true })
    const left = stepGame(turned, up)
    expect(left.shots[0].x).toBeLessThan(left.player.x - HALF_WIDTH)
  })

  it("goes on while it is held, and kills a bad guy", () => {
    const [goon] = LEVEL.goons
    const start = place(createGame(1), goon.min - 100)
    const count = start.goons.length
    until(
      start,
      () => ({ ...NO_INPUT, shoot: true }),
      ({ goons }) => goons.length < count,
      MINUTE,
    )
  })
})

describe("Waldo's rules", () => {
  it("lets him finish his opening, also for somebody who runs on", () => {
    const heard = new Set<string | undefined>()
    until(
      createGame(1),
      (game) => {
        heard.add(game.talk.said?.text)
        return botInput(game)
      },
      ({ terrain }) => terrain.platforms.length > 0,
    )
    for (const text of [...SCRIPT.intro, ...SCRIPT.lava, ...SCRIPT.rocks]) {
      expect(heard).toContain(text)
    }
  })

  it("draws the rocks only after he says there's no way across", () => {
    const start = place(createGame(1), LEVEL.lakeX + 1)
    expect(start.terrain.platforms).toEqual([])
    const game = until(
      start,
      nothing,
      ({ terrain }) => terrain.platforms.length > 0,
      MINUTE,
    )
    expect(game.terrain.platforms).toEqual(LEVEL.rocks)
  })

  it("draws the rocks even if he was interrupted", () => {
    const start = stepGame(place(createGame(1), LEVEL.lakeX + 1), NO_INPUT)
    const burnt = place(start, (LEVEL.pits[1].left + LEVEL.pits[1].right) / 2)
    until(burnt, nothing, ({ terrain }) => terrain.platforms.length > 0, MINUTE)
  })

  it("says that the gun changes before it does", () => {
    const start = until(
      createGame(1),
      botInput,
      ({ beast }) => beast?.kind === "dragon" && beast.mood === "hover",
    )
    expect(start.weapon).toBe("bullet")
    const told = until(
      { ...start, player: { ...start.player, safe: 1e6 } },
      nothing,
      ({ talk }) => talk.said?.text === SCRIPT.water[0],
      MINUTE,
    )
    expect(told.weapon).toBe("bullet")
    expect(
      until(told, nothing, ({ weapon }) => weapon === "water", MINUTE).step,
    ).toBeGreaterThan(told.step)
  })

  it("asks what is taking so long when nobody does anything", () => {
    until(
      createGame(1),
      nothing,
      ({ talk }) => talk.said?.text === REMARKS.idle[0],
      MINUTE,
    )
  })
})

describe("dying", () => {
  const inLava = (game: Game) =>
    place(game, (LEVEL.pits[0].left + LEVEL.pits[0].right) / 2)

  it("lava takes a heart and throws you out", () => {
    const start = inLava(createGame(1))
    const burnt = until(start, nothing, ({ player }) => player.hp < MAX_HP)
    expect(burnt.player.hp).toBe(MAX_HP - 1)
    expect(burnt.player.vy).toBeLessThan(0)
  })

  it("goes back to the last checkpoint with all hearts", () => {
    const [, second] = LEVEL.checkpoints
    const there = stepGame(place(createGame(1), second + 1), NO_INPUT)
    const dead = until(
      inLava(weak(there)),
      nothing,
      ({ phase }) => phase === "dead",
    )
    const back = until(dead, nothing, ({ phase }) => phase === "playing")
    expect(back.player.x).toBe(second)
    expect(back.player.hp).toBe(MAX_HP)
  })

  it("at the tiger, comes back outside the arena, before it is drawn", () => {
    const fighting = until(
      createGame(1),
      botInput,
      ({ beast }) => beast?.mood === "prowl",
    )
    const dead = until(weak(fighting), nothing, ({ phase }) => phase === "dead")
    const back = until(dead, nothing, ({ phase }) => phase === "playing")
    const after = stepGame(back, NO_INPUT)
    expect(after.beast).toBeNull()
    expect(after.player.x).toBeLessThan(LEVEL.arena.left)
  })

  it("says something else each time", () => {
    const die = (game: Game) =>
      until(inLava(weak(game)), nothing, ({ phase }) => phase === "dead")
    const first = die(createGame(1))
    const back = until(first, nothing, ({ phase }) => phase === "playing")
    const second = die(back)
    expect(second.talk.said?.text).not.toBe(first.talk.said?.text)
  })

  it("at the dragon, comes back to the dragon and keeps the water gun", () => {
    const wet = until(
      createGame(1),
      botInput,
      ({ weapon, beast, phase }) =>
        weapon === "water" && beast?.mood === "hover" && phase === "playing",
    )
    const dead = until(weak(wet), nothing, ({ phase }) => phase === "dead")
    const back = until(dead, nothing, ({ phase }) => phase === "playing")
    expect(back.beast?.kind).toBe("dragon")
    expect(back.weapon).toBe("water")
  })
})
