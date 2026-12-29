import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import {
  fistAt,
  FLOOD,
  HOUSE,
  isInSpace,
  PUNCH,
  RAM,
  surfaceOf,
  waterOf,
  type House,
} from "@/src/sim/house"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { flipY, GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

/** Somebody who stands there, whichever way is down. */
const at = (state: House, x: number, up = 0): Player => ({
  ...createPlayer(x),
  y: state.isFlipped ? flipY(GROUND_Y - up) : GROUND_Y - up,
  isUpside: state.isFlipped,
})
const hurts = (state: House, player: Player) =>
  HOUSE.hazards(state).some((box) => overlap(box, playerBox(player)))

const until = (
  start: House,
  done: (state: House) => boolean,
  {
    where = (state: House) => at(state, 100),
    change = (state: House) => state,
    seed = 1,
  } = {},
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
    now = HOUSE.step(change(now), { player: where(now), roll })
    seen.push(now)
  }
  return { now, seen }
}
/** Shot for as long as that changes anything. */
const shot = (state: House): House => {
  const next = HOUSE.hit(state, "head")
  return next.hp < state.hp ? shot(next) : state
}
const worth = (state: House, id: string) => state.hp - HOUSE.hit(state, id).hp

const start = HOUSE.create()
const onLegs = () => until(start, ({ mood }) => mood === "rest").now
const onItsHead = () => until(shot(start), ({ mood }) => mood === "dizzy")
const upThere = () =>
  until(onItsHead().now, ({ mood }) => mood === "rest", {}).now
const inSpace = () =>
  until(shot(upThere()), (state) => isInSpace(state) && state.mood === "rest")
    .now
const over = () => until(shot(inSpace()), ({ mood }) => mood === "end").now

describe("the house on its legs", () => {
  it("hurts nobody as it gets up", () => {
    const { seen } = until(start, ({ mood }) => mood === "rest")
    for (const state of seen.slice(0, -1)) {
      expect(HOUSE.hazards(state)).toEqual([])
    }
  })

  it("does all that it can", () => {
    const all = new Set<string>()
    const moves = ["punch", "lamps", "hop", "flood"]
    until(start, ({ mood }) => moves.every((each) => all.add(mood).has(each)))
  })

  it("holds its fist up first, over where it will come down", () => {
    const { seen } = until(
      onLegs(),
      ({ mood, t }) => mood === "punch" && t === PUNCH.slam,
    )
    const punch = seen.filter(({ mood }) => mood === "punch")
    const held = punch.filter(({ t }) => t >= PUNCH.track && t < PUNCH.hold)
    expect(held.length).toBeGreaterThan(5)
    const last = punch.at(-1)!
    for (const state of held) {
      expect(state.aim).toBe(last.aim)
      expect(hurts(state, at(state, state.aim))).toBe(false)
    }
    expect(hurts(last, at(last, last.aim))).toBe(true)
  })

  it("is sorer at a fist that is stuck in the ground", () => {
    const { now } = until(
      onLegs(),
      ({ mood, t }) => mood === "punch" && t === PUNCH.slam + 5,
    )
    expect(worth(now, "fist")).toBeGreaterThan(worth(now, "head"))
    expect(fistAt(now).x).toBe(now.aim)
  })

  it("floods all of it, but throws out what to stand on before", () => {
    const { seen } = until(
      onLegs(),
      (state) => state.mood === "flood" && state.t === FLOOD.drain,
    )
    const wet = seen.filter((state) => waterOf(state) > 0.5)
    expect(wet.length).toBeGreaterThan(60)
    for (const state of wet) {
      const dry = { ...state, things: [] }
      for (const { left, right, y } of HOUSE.land(state).platforms) {
        expect(y).toBeLessThan(surfaceOf(state))
        const on = at(state, (left + right) / 2, GROUND_Y - y)
        expect(hurts(dry, on)).toBe(false)
      }
      expect(hurts(dry, at(state, PAGE_WIDTH - 200))).toBe(true)
    }
  })

  it.each([20, PAGE_WIDTH / 2, PAGE_WIDTH - 20])(
    "always has a tub near who is at %s",
    (x) => {
      const { seen } = until(onLegs(), ({ clock }) => clock > 9000, {
        where: (state) => at(state, x),
      })
      const floods = seen.filter(
        ({ mood, t }) => mood === "flood" && t === FLOOD.land + 40,
      )
      expect(floods.length).toBeGreaterThan(1)
      for (const state of floods) {
        const { platforms } = HOUSE.land(state)
        const far = Math.min(
          ...platforms.map(({ left, right }) =>
            Math.max(0, left - x, x - right),
          ),
        )
        expect(far).toBeLessThan(330)
      }
    },
  )
})

describe("once the ceiling is the floor", () => {
  it("only comes after Waldo has drawn it", () => {
    const { seen } = until(shot(start), ({ isFlipped }) => isFlipped)
    const drawn = seen.filter(({ hasCeiling }) => hasCeiling)
    expect(drawn.length).toBeGreaterThan(20)
    expect(HOUSE.land(seen.at(-1)!).isFlipped).toBe(true)
  })

  it("has the house fall on its head, where it is sore and harmless", () => {
    const { now } = onItsHead()
    expect(HOUSE.hazards(now)).toEqual([])
    expect(worth(now, "head")).toBeGreaterThan(worth(start, "head"))
  })

  it("goes on up there, and hurts who stands there", () => {
    const { now } = until(upThere(), (state) => hurts(state, at(state, 100)))
    expect(now.isFlipped).toBe(true)
  })

  it("turns around again and again", () => {
    const all = until(upThere(), ({ isFlipped }) => !isFlipped).now
    expect(until(all, ({ isFlipped }) => isFlipped).now.isFlipped).toBe(true)
  })
})

describe("without any gravity", () => {
  it("lets one swim around it, whichever way was down before", () => {
    const land = HOUSE.land(inSpace())
    expect(land.pull).toBe(0)
    expect(land.swim).toBeDefined()
    expect(land.isFlipped).toBe(false)
  })

  it("does other things than before", () => {
    const all = new Set<string>()
    const moves = ["orbit", "burst", "throw", "ram"]
    until(inSpace(), ({ mood }) =>
      moves.every((each) => all.add(mood).has(each)),
    )
  })

  it("aims before it rams, and then is sore at the wall", () => {
    const { now, seen } = until(inSpace(), ({ mood }) => mood === "bonk")
    const ready = seen.filter(({ mood, t }) => mood === "ram" && t < RAM.ready)
    expect(ready.length).toBeGreaterThan(30)
    expect(new Set(ready.slice(RAM.aim).map(({ aim }) => aim)).size).toBe(1)
    // What it had thrown before still flies on.
    expect(HOUSE.hazards({ ...now, things: [] })).toEqual([])
    expect(worth(now, "head")).toBeGreaterThan(worth(start, "head"))
  })
})

describe("whoever has died", () => {
  it("begins with what they had got to", () => {
    expect(HOUSE.again!(onLegs())).toEqual(start)
    const second = HOUSE.again!(onItsHead().now)
    expect(until(second, ({ isFlipped }) => isFlipped)).toBeDefined()
    expect(isInSpace(HOUSE.again!(inSpace()))).toBe(true)
  })

  it("isn't hurt for two seconds, whatever they got to", () => {
    for (const state of [onLegs(), onItsHead().now, inSpace()]) {
      const { seen } = until(HOUSE.again!(state), ({ clock }) => clock > 120, {
        where: (each) => at(each, 200),
      })
      for (const each of seen) expect(hurts(each, at(each, 200))).toBe(false)
    }
  })
})

describe("the end", () => {
  it("can't be reached without all that comes before", () => {
    const done = shot(start)
    expect(HOUSE.health(done)).toBeGreaterThan(0.4)
    expect(until(done, ({ mood }) => mood === "warn").now.phase).toBe(1)
  })

  it("is harmless, and only over once somebody goes in", () => {
    const waited = until(over(), ({ t }) => t > 600)
    for (const state of waited.seen) {
      expect(HOUSE.hazards(state)).toEqual([])
      expect(HOUSE.health(state)).toBeGreaterThan(0)
    }
    const { now } = until(waited.now, (state) => HOUSE.health(state) <= 0, {
      where: (state) => ({ ...at(state, state.x), grounded: true }),
    })
    expect(now.mood).toBe("end")
  })
})
