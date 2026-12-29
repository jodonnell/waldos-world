import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { frontOf, TOPPLER, type Toppler } from "@/src/sim/toppler"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

const at = (x: number, y = GROUND_Y): Player => ({ ...createPlayer(x), y })
const hurts = (state: Toppler, player: Player) =>
  TOPPLER.hazards(state).some((box) => overlap(box, playerBox(player)))
const LEFT_LEGS = [0, 1, 2]
const RIGHT_LEGS = [3, 4, 5]

/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Toppler,
  done: (state: Toppler) => boolean,
  { where = () => at(100), change = (state: Toppler) => state, seed = 1 } = {},
) => {
  let random = seedRandom(seed)
  const roll = (max: number) => {
    const drawn = randomBelow(random, max)
    random = drawn.random
    return drawn.value
  }
  const seen = [start]
  let now = start
  while (!done(now)) {
    if (seen.length > 20_000) throw new Error(`still ${now.mood}`)
    now = TOPPLER.step(change(now), { player: where(), roll })
    seen.push(now)
  }
  return { now, seen }
}
const shoot = (state: Toppler, id: string, times: number) =>
  Array.from({ length: times }).reduce<Toppler>(
    (now) => TOPPLER.hit(now, id),
    state,
  )
const shootLegs = (state: Toppler, legs: readonly number[]) =>
  legs.reduce((before, leg) => {
    let now = before
    while (now.legs[leg].hp > 0) now = TOPPLER.hit(now, `leg${leg}`)
    return now
  }, state)
const start = TOPPLER.create()
const fallen = (legs: readonly number[]) =>
  until(shootLegs(start, legs), ({ mood }) => mood === "down")
/** Shot from afar until half of it is gone. */
const half = () => {
  let now = start
  while (TOPPLER.health(now) > 0.5) now = TOPPLER.hit(now, "body")
  return now
}
const rolled = () => until(half(), ({ mood }) => mood === "dizzy")
const MOVES = ["stomp", "lick", "lodgers", "march"]

describe("the tiger as large as a house", () => {
  it("does all that it can", () => {
    const all = new Set<string>()
    until(start, ({ mood }) => MOVES.every((move) => all.add(mood).has(move)))
  })

  it("stomps where the player is, but not without lifting its foot", () => {
    const spot = start.x - 200
    const { seen } = until(start, (state) => hurts(state, at(spot)), {
      where: () => at(spot),
    })
    const { leg } = seen.at(-1)!
    const highest = Math.max(...seen.map(({ legs }) => legs[leg].up))
    expect(highest).toBeGreaterThan(100)
    expect(seen.slice(0, -1).some((state) => hurts(state, at(spot)))).toBe(
      false,
    )
  })

  it("falls to the side that has no legs left", () => {
    expect(fallen(LEFT_LEGS).now.landing).toBeLessThan(start.x)
    expect(fallen(RIGHT_LEGS).now.landing).toBeGreaterThan(start.x)
  })

  it("teeters before it falls, and hurts only where it comes down", () => {
    const { seen } = fallen(LEFT_LEGS)
    const teeters = seen.filter(({ mood }) => mood === "teeter")
    expect(teeters.length).toBeGreaterThan(30)
    for (const state of teeters) {
      expect(hurts(state, at(start.x - 200))).toBe(false)
    }
    const falls = seen.filter(({ mood }) => mood === "fall")
    expect(falls.some((state) => hurts(state, at(start.x - 200)))).toBe(true)
    expect(falls.some((state) => hurts(state, at(PAGE_WIDTH - 60)))).toBe(false)
  })

  it("is sorest on its face, but then its lodgers fall out", () => {
    const [face, bottom] = [LEFT_LEGS, RIGHT_LEGS].map((legs) => fallen(legs))
    expect(face.now.side).toBe(frontOf(face.now))
    const worth = (state: Toppler) => state.hp - TOPPLER.hit(state, "head").hp
    expect(worth(face.now)).toBeGreaterThan(worth(bottom.now))
    expect(face.now.critters.length).toBeGreaterThan(0)
    expect(bottom.now.critters).toHaveLength(0)
  })

  it("gets up again on six new legs", () => {
    const { now } = until(fallen(LEFT_LEGS).now, ({ mood }) => mood === "rest")
    expect(now.legs.every(({ hp }) => hp > 0)).toBe(true)
  })

  it("loses a leg that then hops after the player, until it is shot", () => {
    const loose = until(shootLegs(start, [0]), (state) =>
      state.loose.some(({ up, hop }) => hop >= 0 && up > 50),
    ).now
    expect(loose.loose).toHaveLength(1)
    const { id } = loose.loose[0]
    expect(shoot(loose, `loose${id}`, 20).loose).toHaveLength(0)
  })

  it("has a stomach ache once both its lodgers are shot back in", () => {
    const { now } = until(start, ({ mood }) => mood === "lodgers")
    const both = shoot(shoot(now, "peek0", 2), "peek1", 2)
    const sick = until(both, ({ mood }) => mood !== "lodgers").now
    expect(sick.mood).toBe("choke")
    const worth = (state: Toppler) => state.hp - TOPPLER.hit(state, "body").hp
    expect(worth(sick)).toBeGreaterThan(worth(start))
  })
})

describe("once it has legs on its back", () => {
  it("rolls over and goes on upside down", () => {
    const { now, seen } = rolled()
    expect(seen.some(({ mood }) => mood === "cheat")).toBe(true)
    expect(now.isOver).toBe(true)
    expect(now.legs.every(({ hp }) => hp > 0)).toBe(true)
  })

  it("does other things, with its eye and with its teeth", () => {
    const all = new Set<string>()
    until(
      rolled().now,
      ({ mood }) => all.add(mood).has("wreck") && all.has("spew"),
    )
  })

  it("is sore while its eye is stuck in the ground, and harmless", () => {
    const { now } = until(
      rolled().now,
      ({ mood, times }) => mood === "wreck" && times > 0,
    )
    expect(TOPPLER.hazards(now)).toEqual([])
    expect(now.hp - TOPPLER.hit(now, "head").hp).toBeGreaterThan(
      now.hp - TOPPLER.hit(now, "body").hp,
    )
  })

  it("rolls over again to the side that has no legs left", () => {
    const standing = until(rolled().now, ({ mood }) => mood === "rest").now
    const { now } = until(
      shootLegs(standing, LEFT_LEGS),
      ({ mood }) => mood === "dizzy",
    )
    expect(now.isOver).toBe(false)
  })
})

it("ends with everybody leaving, which hurts nobody", () => {
  const done = shoot(start, "body", 10_000)
  expect(TOPPLER.health(done)).toBeGreaterThan(0)
  const { seen } = until(done, (state) => TOPPLER.health(state) <= 0)
  const end = seen.filter(({ mood }) => mood === "end")
  expect(end.length).toBeGreaterThan(0)
  for (const state of end) {
    expect(TOPPLER.hazards(state)).toEqual([])
    expect(TOPPLER.targets(state)).toEqual([])
  }
})
