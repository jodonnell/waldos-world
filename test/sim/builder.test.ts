import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { BUILDER, type Builder } from "@/src/sim/builder"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

const at = (x: number, y = GROUND_Y): Player => ({ ...createPlayer(x), y })
const hurts = (state: Builder, player: Player) =>
  BUILDER.hazards(state).some((box) => overlap(box, playerBox(player)))
/** Everywhere that somebody could stand. */
const PLACES = Array.from({ length: 60 }, (_, i) => 20 + (i * 1240) / 59)

/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Builder,
  done: (state: Builder) => boolean,
  { where = at(300), seed = 1 } = {},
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
    now = BUILDER.step(now, { player: where, roll })
    seen.push(now)
  }
  return { now, seen }
}
/** All of the next time that it does something. */
const next = (from: Builder, mood: Builder["mood"], options = {}) => {
  const { now } = until(from, (state) => state.mood === mood, options)
  const over = (state: Builder) => state.mood !== mood || state.n !== now.n
  return until(now, over, options).seen.slice(0, -1)
}
const start = BUILDER.create()
const shotTo = (state: Builder, health: number) => {
  let now = state
  while (BUILDER.health(now) > health) now = BUILDER.hit(now, "head")
  return now
}
const flooded = () =>
  until(shotTo(start, 0.5), ({ mood }) => mood === "paws").now

describe("the tiger that builds itself up wrong", () => {
  it("becomes a house, a mouth and a tower, and each in small before", () => {
    const { seen } = until(start, ({ turn }) => turn === 4)
    const builds = seen
      .map(({ build }) => build)
      .filter((build, i, all) => build !== all[i - 1])
    expect(builds).toEqual(
      ["right", "wrong", "house", "wrong", "mouth"].concat([
        "wrong",
        "tower",
        "wrong",
      ]),
    )
    for (const state of seen) {
      if (["wrong", "fly"].includes(state.mood)) {
        expect(BUILDER.hazards(state)).toEqual([])
      }
    }
  })

  it("is a floor to stand on as a house, where either side can hurt", () => {
    const house = until(start, ({ build, mood }) => {
      return build === "house" && mood !== "fly"
    }).now
    const [floor] = BUILDER.land(house).platforms
    const middle = (floor.left + floor.right) / 2
    const hit = (mood: Builder["mood"], y: number) =>
      [1, 2, 3, 4].some((seed) => {
        const where = at(middle, mood === "stripes" ? floor.y : GROUND_Y)
        return next(house, mood, { where, seed }).some((state) =>
          hurts(state, at(middle, y)),
        )
      })
    expect(hit("stripes", floor.y)).toBe(true)
    expect(hit("stripes", GROUND_Y)).toBe(false)
    expect(hit("belly", GROUND_Y)).toBe(true)
    expect(hit("belly", floor.y)).toBe(false)
  })

  it("leaves room for who stands where a tooth is missing", () => {
    const bites = next(start, "chomp")
    const isSafe = (x: number) => bites.every((state) => !hurts(state, at(x)))
    const safe = PLACES.filter(isSafe)
    expect(safe.length).toBeGreaterThan(0)
    expect(safe.length).toBeLessThan(PLACES.length / 3)
  })

  it("falls to the side of the leg that walks off", () => {
    const falls = next(start, "timber", { where: at(300) })
    const ends = [...PLACES.slice(0, 10), ...PLACES.slice(-10)]
    const hit = ends.filter((x) =>
      falls.slice(-150).some((state) => hurts(state, at(x))),
    )
    const side = falls[0].side < 0 ? "left" : "right"
    expect(hit.length).toBeGreaterThan(0)
    for (const x of hit) {
      expect(x < PAGE_WIDTH / 2 ? "left" : "right").toBe(side)
    }
  })

  it("is hurt twice as much where its heart is", () => {
    const [head, heart] = ["head", "heart"].map(
      (id) => 1 - BUILDER.health(BUILDER.hit(start, id)),
    )
    expect(heart).toBeCloseTo(head * 2)
  })
})

describe("the floor that is lava", () => {
  it("comes at about half, and leaves only the tiger to stand on", () => {
    expect(BUILDER.land(start).pits).toEqual([])
    const { pits, platforms } = BUILDER.land(flooded())
    expect(pits[0].left).toBeLessThan(0)
    expect(pits[0].right).toBeGreaterThan(PAGE_WIDTH)
    expect(platforms.length).toBeGreaterThan(1)
  })

  it("isn't there before there is something to stand on", () => {
    const { seen } = until(shotTo(start, 0.5), ({ mood }) => mood === "paws")
    for (const state of seen) {
      const { pits, platforms } = BUILDER.land(state)
      if (pits.length > 0) expect(platforms.length).toBeGreaterThan(0)
    }
  })

  it("has it hit itself, and always leaves something that isn't hit", () => {
    for (const x of [100, 640, 1180]) {
      const slams = next(flooded(), "paws", { where: at(x, 530) })
      expect(BUILDER.health(slams.at(-1)!)).toBeLessThan(
        BUILDER.health(slams[0]),
      )
      const { platforms } = BUILDER.land(slams[0])
      const free = platforms.filter(({ left, right, y }) =>
        slams.every((state) => !hurts(state, at((left + right) / 2, y))),
      )
      expect(free.length).toBeGreaterThan(0)
      expect(free.length).toBeLessThan(platforms.length)
    }
  })

  it("rises only as far as its legs, which carry", () => {
    const climb = next(flooded(), "climb")
    const highest = Math.min(
      ...climb.flatMap((state) =>
        BUILDER.land(state).platforms.map((p) => p.y),
      ),
    )
    expect(climb.some((state) => hurts(state, at(640, 530)))).toBe(true)
    expect(climb.some((state) => hurts(state, at(640, highest)))).toBe(false)
  })
})

describe("the end of it", () => {
  it("is a normal tiger at last, on ground that is ground again", () => {
    const beaten = Array.from({ length: 1000 }).reduce<Builder>(
      (now) => BUILDER.hit(now, "head"),
      flooded(),
    )
    expect(BUILDER.health(beaten)).toBeGreaterThan(0)
    const { now, seen } = until(beaten, (state) => BUILDER.health(state) <= 0)
    expect(now.build).toBe("right")
    for (const state of seen.slice(1)) {
      expect(BUILDER.hazards(state)).toEqual([])
      expect(BUILDER.targets(state)).toEqual([])
      expect(BUILDER.land(state).pits).toEqual([])
    }
  })

  it("tells what is heard, and what Waldo says to it", () => {
    const { seen } = until(start, ({ turn }) => turn === 4)
    const after = until(shotTo(start, 0.5), ({ mood }) => mood === "climb").seen
    const told = [seen, after].flatMap((states) =>
      states.slice(1).map((state, i) => BUILDER.news(states[i], state)),
    )
    const events = new Set(told.flatMap((each) => each.events))
    const beats = new Set(told.map(({ beat }) => beat))
    for (const each of ["chomp", "creak", "crash", "slam", "scribble"]) {
      expect(events).toContain(each)
    }
    for (const each of ["normal", "rug", "iSaid", "floor", "yourself"]) {
      expect(beats).toContain(each)
    }
  })
})
