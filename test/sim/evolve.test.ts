import { describe, expect, it } from "vitest"
import {
  createDragon,
  createTiger,
  stepBeast,
  type Beast,
} from "@/src/sim/beast"
import {
  ARTISTS,
  formOf,
  grown,
  MOST_POWER,
  NOTHING_SEEN,
} from "@/src/sim/evolve"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { createGoon, goonBox, stepGoon } from "@/src/sim/goon"
import { NO_INPUT } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import type { Fire } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"
import { botInput } from "./bot"

const HOME = { min: 1000, max: 2000, x: 1500 }
const near = { x: HOME.x - 350, y: GROUND_Y }

type Kind = Parameters<typeof createGoon>[0]["kind"]
const all = (kind: Kind, form: number, steps = 600) => {
  let goon = createGoon({ ...HOME, kind }, form)
  const fires: Fire[] = []
  const moods = [goon.mood]
  for (let i = 0; i < steps; i += 1) {
    const next = stepGoon(goon, near)
    fires.push(...next.fires)
    if (next.goon.mood !== goon.mood) moods.push(next.goon.mood)
    goon = next.goon
  }
  return { fires, moods }
}
const HOPPER = LEVEL.goons.find(({ kind }) => kind === "hopper")!
/** Beside a hopper that can't be hurt, and can't hurt. */
const watching = (game: Game, steps: number): Game => {
  let next = game
  for (let i = 0; i < steps; i += 1) {
    const player = { ...next.player, x: HOPPER.min - 150, safe: 99, hp: 3 }
    next = stepGame({ ...next, player }, NO_INPUT)
  }
  return next
}

describe("the longer a kind is seen", () => {
  it("the more it has grown, without end", () => {
    const at = (steps: number) =>
      grown({ ...NOTHING_SEEN, hopper: steps }, "hopper")
    expect(at(0)).toBe(0)
    for (let steps = 0; steps < 100_000; steps += 5000) {
      expect(at(steps + 5000)).toBeGreaterThan(at(steps))
    }
    expect(at(100_000)).toBeGreaterThan(MOST_POWER * 2)
  })

  it("counts only those that are near enough to be seen", () => {
    const { seen } = watching(createGame(1), 100)
    expect(seen.hopper).toBeGreaterThan(90)
    expect(seen.strong).toBe(0)
  })

  it("changes one that is alive, and lets it be heard", () => {
    let game = watching(createGame(1), 1)
    const heard = new Set<string>()
    while (formOf(game.seen, "hopper") < 1 && game.step < 5000) {
      game = watching(game, 1)
      for (const event of game.events) heard.add(event)
    }
    const hopper = game.goons.find(({ kind }) => kind === "hopper")!
    expect(hopper.form).toBe(1)
    expect(heard).toContain("evolve")
  })

  it("is remembered when the player dies", () => {
    let game = watching(createGame(1), 200)
    const { seen } = game
    const player = { ...game.player, hp: 0 }
    game = stepGame({ ...game, player }, NO_INPUT)
    expect(game.phase).toBe("dead")
    while (game.phase === "dead") game = stepGame(game, NO_INPUT)
    expect(game.seen.hopper).toBeGreaterThanOrEqual(seen.hopper)
  })

  it("is remembered when he tells it all again", () => {
    const seen = { ...NOTHING_SEEN, hopper: 100_000 }
    const game = createGame(1, seen)
    expect(game.seen).toEqual(seen)
    const hopper = game.goons.find(({ kind }) => kind === "hopper")!
    expect(hopper.form).toBe(formOf(seen, "hopper"))
  })
})

describe("the tiger", () => {
  it("goes through all who draw it in a single fight", () => {
    let game = createGame(1)
    while (game.beast?.kind !== "dragon" && game.step < 30_000) {
      game = stepGame(game, botInput(game))
    }
    expect(formOf(game.seen, "tiger")).toBeGreaterThanOrEqual(ARTISTS)
  })

  it("is no stronger until each of them has had it", () => {
    const plansOf = (form: number) => {
      let beast: Beast = { ...createTiger(LEVEL.arena.right - 300), form }
      const moods: string[] = []
      for (let i = 0; i < 2000; i += 1) {
        beast = stepBeast(beast, near, LEVEL.arena, 1).beast
        moods.push(`${beast.mood} ${beast.x}`)
      }
      return moods
    }
    expect(plansOf(ARTISTS - 1)).toEqual(plansOf(0))
    expect(plansOf(ARTISTS)).not.toEqual(plansOf(0))
  })
})

describe("what they learn", () => {
  it("all of them get larger, but not without end", () => {
    const wide = (form: number) =>
      goonBox(createGoon({ ...HOME, kind: "hopper" }, form)).width
    expect(wide(1)).toBeGreaterThan(wide(0))
    expect(wide(500)).toBeLessThan(wide(0) * 2)
  })

  it("the hopper shakes the ground, and later spits as well", () => {
    expect(all("hopper", 0).fires).toEqual([])
    const kinds = new Set(
      all("hopper", MOST_POWER).fires.map(({ kind }) => kind),
    )
    expect(kinds).toEqual(new Set(["wave", "spiky"]))
  })

  it("the thrower throws more at a time", () => {
    const most = (form: number) => all("thrower", form).fires.length
    expect(most(1)).toBeGreaterThan(most(0) * 1.5)
    expect(most(2)).toBeGreaterThan(most(1))
  })

  it("the strong one jumps again before he gets stuck", () => {
    const slams = (form: number) => all("strong", form).fires.length
    expect(slams(1)).toBeGreaterThan(slams(0))
  })

  it("the bird drops things", () => {
    expect(all("bird", 0).fires).toEqual([])
    expect(all("bird", 1).fires.length).toBeGreaterThan(0)
  })

  it("is no more after some time, so that it can still be won", () => {
    const { fires } = all("thrower", MOST_POWER)
    expect(all("thrower", MOST_POWER * 100).fires).toEqual(fires)
  })

  it("the tiger charges twice in a row", () => {
    const { arena } = LEVEL
    const charges = (form: number) => {
      const start = createTiger(arena.left + 400)
      let beast: Beast = { ...start, form }
      beast = { ...beast, mood: "prowl", plan: "charge", since: 1 }
      let count = 0
      while (beast.mood !== "rest") {
        const { mood } = beast
        beast = stepBeast(beast, { x: arena.left, y: 0 }, arena, 1).beast
        if (beast.mood === "charge" && mood !== "charge") count += 1
      }
      return count
    }
    expect(charges(0)).toBe(1)
    expect(charges(MOST_POWER * ARTISTS)).toBe(2)
  })

  it("the dragon spits more at a time", () => {
    const { arena } = LEVEL
    const spat = (form: number) => {
      const start = { ...createDragon(arena.right - 300), form }
      let beast = { ...start, mood: "hover" as const } as typeof start
      let count = 0
      for (let i = 0; i < 200; i += 1) {
        const next = stepBeast(beast, { x: arena.left + 200, y: 580 }, arena, 1)
        count += next.fires.length
        beast = next.beast
      }
      return count
    }
    expect(spat(1)).toBeGreaterThan(spat(0))
  })

  it("can still be won, however long all of them were seen", () => {
    const long = 1_000_000
    const kinds = Object.keys(NOTHING_SEEN).map((kind) => [kind, long])
    let game = createGame(1, Object.fromEntries(kinds))
    while (game.phase !== "won" && game.step < 40_000) {
      game = stepGame(game, botInput(game))
    }
    expect(game.phase).toBe("won")
  })
})
