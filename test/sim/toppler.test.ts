import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import {
  FEET,
  frontOf,
  landingZone,
  TOPPLER,
  type Toppler,
} from "@/src/sim/toppler"
import {
  createPlayer,
  playerBox,
  RUN_SPEED,
  stepPlayer,
  type Player,
} from "@/src/sim/player"
import { NO_INPUT } from "@/src/sim/input"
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
    const loose = until(
      shootLegs(start, [0]),
      (state) => state.loose.some(({ up, hop }) => hop >= 0 && up > 50),
      { where: () => at(400) },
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

describe("whoever is in a corner", () => {
  const SPOTS = [20, 60, 110, 160, 240, 400, 640, 900, 1120, 1220, 1260]
  const PAGE = { left: 0, right: PAGE_WIDTH, pits: [], platforms: [] }
  /** As it stands so far to a side as it goes, which is where the player is. */
  const pushed = (from: Toppler, corner: number) => {
    let now = from
    for (let seed = 1; seed < 5; seed += 1) {
      now = until({ ...now, clock: 0 }, ({ clock }) => clock > 1500, {
        where: () => at(corner),
        seed,
      }).now
    }
    return until(now, ({ mood }) => mood === "rest", {
      where: () => at(corner),
    }).now
  }
  /** Whether someone gets away who only runs one way as it starts to teeter. */
  const getsAway = (from: Toppler, x: number) =>
    [NO_INPUT, { ...NO_INPUT, left: true }, { ...NO_INPUT, right: true }].some(
      (input) => {
        let player = createPlayer(x)
        let now = from
        // Nobody starts to run at once.
        for (let i = 0; !["down", "dizzy"].includes(now.mood); i += 1) {
          player = stepPlayer(player, i < 20 ? NO_INPUT : input, PAGE)
          now = TOPPLER.step(now, { player, roll: () => 0 })
          if (hurts(now, player)) return false
        }
        return true
      },
    )

  it.each([
    ["on its feet", () => start],
    [
      "upside down",
      () => until(rolled().now, ({ mood }) => mood === "rest").now,
    ],
  ])("can get away as it falls, from anywhere, %s", (_, create) => {
    for (const corner of [20, PAGE_WIDTH - 20]) {
      const standing = pushed(create(), corner)
      for (const legs of [LEFT_LEGS, RIGHT_LEGS]) {
        const { now } = until(
          shootLegs({ ...standing, loose: [], critters: [] }, legs),
          ({ mood }) => mood === "teeter",
        )
        for (const x of SPOTS) expect([x, getsAway(now, x)]).toEqual([x, true])
      }
    }
  })

  it("has room beside it, wherever it falls", () => {
    for (const corner of [20, PAGE_WIDTH - 20]) {
      const legs = corner < 640 ? LEFT_LEGS : RIGHT_LEGS
      const { now } = until(
        shootLegs(pushed(start, corner), legs),
        ({ mood }) => mood === "teeter",
      )
      const { left, width } = landingZone(now)
      const room = corner < 640 ? left : PAGE_WIDTH - left - width
      expect(room).toBeGreaterThan(playerBox(at(0)).width * 4)
    }
  })

  it("is only hurt where its shadow is", () => {
    const over = until(rolled().now, ({ mood }) => mood === "rest").now
    for (const from of [start, over]) {
      for (const legs of [LEFT_LEGS, RIGHT_LEGS]) {
        let now = until(
          shootLegs(from, legs),
          ({ mood }) => mood === "teeter",
        ).now
        const { left, width } = landingZone(now)
        while (now.mood === "teeter" || now.mood === "fall") {
          for (const box of TOPPLER.hazards(now)) {
            expect(box.left).toBeGreaterThanOrEqual(left - 1)
            expect(box.left + box.width).toBeLessThanOrEqual(left + width + 1)
          }
          now = TOPPLER.step(now, { player: at(100), roll: () => 0 })
        }
      }
    }
  })

  it.each([
    ["on its feet", () => start],
    ["upside down", () => rolled().now],
  ])("always has room beside its feet, %s", (_, create) => {
    const second = RUN_SPEED * 30
    for (const corner of [20, PAGE_WIDTH - 20]) {
      const { seen } = until(
        { ...create(), clock: 0 },
        ({ clock }) => clock > 5000,
        { where: () => at(corner) },
      )
      const standing = seen.filter(({ mood }) => mood === "rest").slice(200)
      for (const { x } of standing) {
        const foot = corner < 640 ? x + FEET[0] : PAGE_WIDTH - x - FEET[5]
        expect(foot).toBeGreaterThan(second)
      }
    }
  })

  it("isn't followed there by the legs that came off", () => {
    for (const corner of [30, PAGE_WIDTH - 30]) {
      const { seen } = until(
        shootLegs(start, corner < 640 ? [0, 1] : [5, 4]),
        ({ loose, clock }) => loose.length === 0 || clock > 3000,
        { where: () => at(corner) },
      )
      expect(seen.at(-1)!.loose).toEqual([])
      expect(
        seen.some((state) =>
          TOPPLER.hazards({ ...state, mood: "rest", critters: [] }).some(
            (box) => overlap(box, playerBox(at(corner))),
          ),
        ),
      ).toBe(false)
    }
  })

  it("never has legs and lodgers come after them at once", () => {
    const { seen } = until(
      shootLegs(start, [0, 5]),
      ({ clock }) => clock > 4000,
      { where: () => at(640) },
    )
    const isAfter = (state: Toppler) =>
      state.loose.some(({ isLeaving, flat }) => !isLeaving && flat === 0)
    seen.slice(1).forEach((state, i) => {
      if (state.mood === "lodgers" && seen[i].mood !== "lodgers") {
        expect(isAfter(state)).toBe(false)
      }
    })
    expect(seen.some(({ mood }) => mood === "lodgers")).toBe(true)
  })

  it("sees it go away again after it came", () => {
    const { seen } = until(start, ({ clock }) => clock > 6000, {
      where: () => at(40),
    })
    const marches = seen.filter(({ mood }) => mood === "march")
    expect(marches.some(({ side }) => side < 0)).toBe(true)
    expect(marches.some(({ side }) => side > 0)).toBe(true)
  })

  it("has no loose legs come after them while it teeters", () => {
    const loose = until(shootLegs(start, [0, 1]), (state) =>
      state.loose.some(({ hop, t }) => hop >= 0 && t > 5),
    ).now
    const { now } = until(
      shootLegs(loose, [2]),
      ({ mood, t }) => mood === "teeter" && t > 50,
    )
    expect(TOPPLER.hazards(now)).toEqual([])
  })
})

it("has Waldo tell that one can run under it, either way up", () => {
  for (const from of [start, rolled().now]) {
    const { seen } = until(from, ({ clock }) => clock > from.clock + 1500)
    const beats = seen
      .slice(1)
      .map((state, i) => TOPPLER.news(seen[i], state).beat)
    expect(beats).toContain("under")
  }
})

it("begins again upside down for whoever has got that far", () => {
  const again = TOPPLER.again!(rolled().now)
  expect(TOPPLER.health(again)).toBeCloseTo(0.5)
  expect(again.loose).toEqual([])
  const { now } = until(again, ({ mood }) => mood === "dizzy")
  expect(now.isOver).toBe(true)
  expect(TOPPLER.again!(fallen(LEFT_LEGS).now)).toEqual(start)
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
