import { describe, expect, it } from "vitest"
import {
  createTiger,
  hitBeast,
  isDangerous,
  stepBeast,
  type Beast,
} from "@/src/sim/beast"
import type { Fire } from "@/src/sim/shots"
import { seedRandom } from "@/src/sim/random"

const ARENA = { left: 1000, right: 2280 }
const PLAYER = { x: 1300, y: 500 }

/** Goes on until something is so, and gives the beast of each step. */
const until = (beast: Beast, done: (beast: Beast) => boolean, seed = 1) => {
  let now = beast
  let random = seedRandom(seed)
  const fires: Fire[] = []
  const seen = [now]
  while (!done(now)) {
    if (seen.length > 5000) throw new Error(`still ${now.mood}`)
    const next = stepBeast(now, PLAYER, ARENA, random)
    now = next.beast
    random = next.random
    fires.push(...next.fires)
    seen.push(now)
  }
  return { beast: now, seen, fires }
}
const hitUntil = (
  beast: Beast,
  kind: "bullet" | "water",
  done: (beast: Beast) => boolean,
) => {
  let now = beast
  for (let i = 0; !done(now); i += 1) {
    if (i > 1000) throw new Error(`still ${now.mood}`)
    now = hitBeast(now, kind)
  }
  return now
}
const tiger = () =>
  until(createTiger(2000), ({ mood }) => mood === "prowl").beast
const dragon = () =>
  until(
    hitUntil(tiger(), "bullet", ({ kind }) => kind === "dragon"),
    ({ mood }) => mood === "hover",
  ).beast

describe("the tiger", () => {
  it("can't hurt or be hurt while Waldo draws it", () => {
    const drawn = createTiger(2000)
    expect(isDangerous(drawn)).toBe(false)
    expect(hitBeast(drawn, "bullet")).toEqual(drawn)
    expect(isDangerous(tiger())).toBe(true)
  })

  it("pounces and charges, after getting ready, inside the arena", () => {
    const moods = new Set<string>()
    let beast = tiger()
    let random = seedRandom(3)
    for (let i = 0; i < 3000; i += 1) {
      const next = stepBeast(beast, PLAYER, ARENA, random)
      if (next.beast.mood !== beast.mood) {
        moods.add(next.beast.mood)
        if (["pounce", "charge"].includes(next.beast.mood)) {
          expect(beast.mood).toBe("prowl")
        }
      }
      beast = next.beast
      random = next.random
      expect(beast.x).toBeGreaterThan(ARENA.left)
      expect(beast.x).toBeLessThan(ARENA.right)
    }
    expect([...moods].sort()).toEqual(["charge", "pounce", "prowl", "rest"])
  })

  /** Beats it up until Waldo has drawn so many things on it. */
  const cheated = (times: number) => {
    let beast = tiger()
    for (let i = 0; i < times; i += 1) {
      beast = until(beast, ({ mood }) => mood === "rest").beast
      beast = hitUntil(beast, "bullet", ({ mood }) => mood === "reeling")
      beast = until(beast, ({ mood }) => mood === "prowl").beast
    }
    return beast
  }

  it("reels from many hits, and then Waldo draws something on it", () => {
    const start = until(tiger(), ({ since }) => since > 2).beast
    const reeling = hitUntil(start, "bullet", ({ mood }) => mood === "reeling")
    expect(isDangerous(reeling)).toBe(false)
    const drawn = until(reeling, ({ mood }) => mood === "cheated").beast
    expect(Math.sign(drawn.x - reeling.x)).toBe(-reeling.facing)
    expect(drawn.cheats).toBe(1)
    expect(isDangerous(drawn)).toBe(false)
    expect(hitBeast(drawn, "bullet")).toEqual(drawn)
  })

  it("shakes the ground both ways where it lands", () => {
    const pounced = until(tiger(), ({ mood }) => mood === "pounce").beast
    const { fires } = until(pounced, ({ mood }) => mood === "rest")
    expect(new Set(fires.map(({ vx }) => Math.sign(vx)))).toEqual(
      new Set([1, -1]),
    )
  })

  it("on skates, goes from wall to wall, and then crashes", () => {
    const skating = until(cheated(1), ({ mood }) => mood === "skate").beast
    const { seen, beast } = until(skating, ({ mood }) => mood === "dizzy")
    const ways = seen.map(({ vx }) => Math.sign(vx)).filter((way) => way !== 0)
    const turns = ways.filter(
      (way, index) => index > 0 && way !== ways[index - 1],
    )
    expect(turns.length).toBeGreaterThan(0)
    expect(isDangerous(beast)).toBe(false)
  })

  it("throws its stripes, and is hurt twice as much without them", () => {
    const throwing = until(cheated(2), ({ mood }) => mood === "stripes").beast
    const { fires, beast } = until(throwing, ({ mood }) => mood === "bald")
    expect(fires.every(({ kind }) => kind === "stripe")).toBe(true)
    expect(fires.length).toBeGreaterThan(3)
    const lost = (hit: Beast) => hit.hp - hitBeast(hit, "bullet").hp
    expect(lost(beast)).toBe(2 * lost(tiger()))
  })

  it("shows for a moment that it was hit", () => {
    const hit = hitBeast(tiger(), "bullet")
    expect(hit.hurt).toBeGreaterThan(0)
    expect(until(hit, ({ hurt }) => hurt === 0).seen.length).toBeLessThan(20)
  })

  it("turns into a dragon once it is beaten", () => {
    const beaten = hitUntil(tiger(), "bullet", ({ kind }) => kind === "dragon")
    expect(beaten.mood).toBe("drawn")
    expect(isDangerous(beaten)).toBe(false)
  })
})

describe("the dragon", () => {
  it("spits fire, along the ground too, and swoops to the other side", () => {
    const start = dragon()
    const { fires, beast } = until(start, ({ mood }) => mood === "swoop")
    expect(new Set(fires.map(({ kind }) => kind))).toEqual(
      new Set(["ball", "ground"]),
    )
    const after = until(beast, ({ mood }) => mood === "hover").beast
    expect(Math.sign(after.x - 1640)).toBe(-Math.sign(beast.x - 1640))
  })

  it("burns up bullets", () => {
    const burning = dragon()
    expect(hitBeast(burning, "bullet")).toEqual(burning)
  })

  it("falls down when water puts it out, and then can be hurt", () => {
    const burning = dragon()
    const wet = hitUntil(burning, "water", ({ mood }) => mood === "doused")
    expect(isDangerous(wet)).toBe(false)
    expect(wet.hp).toBe(burning.hp)
    expect(hitBeast(wet, "water").hp).toBeLessThan(wet.hp)
  })

  it("lights itself again when it is left alone", () => {
    const wet = hitUntil(dragon(), "water", ({ mood }) => mood === "doused")
    const again = until(wet, ({ mood }) => mood === "hover").beast
    expect(again.heat).toBe(dragon().heat)
  })

  it("is beaten for good while it is wet", () => {
    const wet = hitUntil(dragon(), "water", ({ mood }) => mood === "doused")
    const beaten = hitUntil(wet, "water", ({ mood }) => mood === "beaten")
    expect(isDangerous(beaten)).toBe(false)
  })
})
