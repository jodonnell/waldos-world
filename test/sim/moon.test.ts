import { describe, expect, it } from "vitest"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { SCRIPT } from "@/src/sim/lines"
import { heightOf, isAfloat, MOON } from "@/src/sim/moon"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { MAX_HP } from "@/src/sim/player"
import { PAGE_HEIGHT } from "@/src/sim/terrain"
import { botInput } from "./bot"

const MINUTE = 60 * STEPS_PER_SECOND
const moon = (seed = 1) => createGame(seed, undefined, undefined, 2)
const place = (game: Game, x: number): Game => ({
  ...game,
  player: { ...game.player, x },
})
/** Nothing hurts it. */
const safe = (game: Game): Game => ({
  ...game,
  player: { ...game.player, safe: 10 },
})

/** Goes on until something is so, and gives all that was seen on the way. */
const until = (
  start: Game,
  input: (game: Game) => Partial<Input>,
  done: (game: Game) => boolean,
  change = (game: Game) => game,
) => {
  const seen = [start]
  let now = start
  while (!done(now)) {
    if (seen.length > 5 * MINUTE) throw new Error(`stuck at ${now.player.x}`)
    now = stepGame(change(now), { ...NO_INPUT, ...input(now) })
    seen.push(now)
  }
  return { now, seen }
}
const jump = ({ player }: Game) => ({
  right: true,
  jump: player.grounded ? !player.last.jump : player.vy < 0,
})
const nothing = () => ({})
/** On its way up over the great pit. */
const afloat = () =>
  until(place(moon(), MOON.great.left - 60), jump, ({ flight }) =>
    isAfloat(flight!),
  ).now
const fallen = () =>
  until(afloat(), nothing, ({ flight }) => flight!.mood === "after", safe)

describe("the moon", () => {
  it.each([1, 2, 3])("can be finished with seed %s", (seed) => {
    until(moon(seed), botInput, ({ phase }) => phase === "won")
  })

  it("is where one jumps higher than in the forest", () => {
    const highest = (start: Game) =>
      Math.max(
        ...until(
          stepGame(start, { ...NO_INPUT, jump: true }),
          () => ({ jump: true }),
          ({ player }) => player.grounded,
        ).seen.map(({ player }) => heightOf(player)),
      )
    expect(highest(moon())).toBeGreaterThan(highest(createGame(1)) * 1.5)
  })

  it("can be jumped over its first pits", () => {
    const [first] = MOON.pits
    const start = { ...place(moon(), first.left - 40), goons: [] }
    const { now } = until(start, jump, ({ player }) => player.x > first.right)
    expect(now.player.hp).toBe(MAX_HP)
  })
})

describe("over the great pit", () => {
  it("has Waldo take away gravity, and goes up and up", () => {
    const start = afloat()
    expect(start.talk.said?.text).toBe(SCRIPT.noGravity[0])
    const { seen } = until(
      start,
      nothing,
      ({ player }) => heightOf(player) > PAGE_HEIGHT * 5,
      safe,
    )
    seen.slice(60).forEach((game, index) => {
      expect(game.player.y).toBeLessThan(seen[index + 59].player.y)
    })
  })

  it("is the same for who only runs off the edge", () => {
    const start = place(moon(), MOON.great.left - 60)
    until(
      start,
      () => ({ right: true }),
      ({ flight }) => isAfloat(flight!),
    )
  })

  it("is for some time, but not forever", () => {
    const { seen } = fallen()
    const up = seen.filter(({ flight }) => flight!.mood === "up").length
    expect(up).toBeGreaterThan(15 * STEPS_PER_SECOND)
    expect(up).toBeLessThan(MINUTE)
  })

  it("lets one go faster and slower, and to both sides", () => {
    const start = afloat()
    const after = (input: Partial<Input>) => {
      let game: Game = { ...start, goons: [] }
      for (let i = 0; i < STEPS_PER_SECOND; i += 1) {
        game = stepGame(game, { ...NO_INPUT, ...input })
      }
      return game.player
    }
    const usual = after({})
    expect(after({ up: true }).y).toBeLessThan(usual.y)
    expect(after({ down: true }).y).toBeGreaterThan(usual.y)
    expect(after({ left: true }).x).toBeLessThan(usual.x)
    expect(after({ right: true }).x).toBeGreaterThan(usual.x)
  })

  it("has every bad guy that is there come, and hurt who does nothing", () => {
    const { seen } = fallen()
    const met = new Set(
      seen.flatMap(({ goons }) =>
        goons.filter(({ floats }) => floats).map(({ min }) => min),
      ),
    )
    expect(met.size).toBe(MOON.floaters.length)
    expect(
      seen.some(({ fires }) => fires.some(({ kind }) => kind === "meteor")),
    ).toBe(true)
    until(afloat(), nothing, ({ player }) => player.hp < MAX_HP)
  })

  it("leaves nobody behind that was left far below", () => {
    const { now } = fallen()
    expect(now.goons.filter(({ floats }) => floats)).toEqual([])
  })

  it("lets one land behind the pit, wherever one falls", () => {
    for (const input of [{}, { left: true }, { right: true }]) {
      const { now } = until(
        afloat(),
        () => input,
        ({ flight }) => flight!.mood === "after",
        safe,
      )
      expect(now.player.x).toBeGreaterThan(MOON.great.right)
      expect(heightOf(now.player)).toBe(0)
      expect(now.terrain.right).toBe(MOON.right)
    }
  })

  it("goes on from high up for who dies there, and else from the ground", () => {
    const dieAt = (high: number) => {
      const there = until(
        afloat(),
        nothing,
        ({ player }) => heightOf(player) > high,
        safe,
      ).now
      const dead = { ...there, player: { ...there.player, hp: 0 } }
      const { now } = until(
        stepGame(dead, NO_INPUT),
        nothing,
        ({ phase }) => phase === "playing",
      )
      return now.player
    }
    expect(heightOf(dieAt(MOON.halfway + 500))).toBeGreaterThan(PAGE_HEIGHT)
    const early = dieAt(MOON.halfway - 1500)
    expect(early.grounded).toBe(true)
    expect(early.x).toBeLessThan(MOON.great.left)
  })
})
