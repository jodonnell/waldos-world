import { describe, expect, it } from "vitest"
import { createGoon, hitGoon, stepGoon, type Goon } from "@/src/sim/goon"
import type { Fire } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"

const HOME = { min: 1000, max: 2000, x: 1500 }
const at = (x: number) => ({ x, y: GROUND_Y })

const watch = (goon: Goon, at: { x: number; y: number }, steps: number) => {
  const player = { ...at, vy: 0 }
  const seen = [goon]
  const fires: Fire[] = []
  for (let i = 0; i < steps; i += 1) {
    const next = stepGoon(seen[seen.length - 1], player)
    seen.push(next.goon)
    fires.push(...next.fires)
  }
  return { seen, fires, last: seen[seen.length - 1] }
}

describe("bad guys", () => {
  it.each(["hopper", "thrower", "strong", "bird"] as const)(
    "%s waits until somebody is near, and stays on its own ground",
    (kind) => {
      const goon = createGoon({ ...HOME, kind })
      expect(watch(goon, at(HOME.x - 5000), 200).last.x).toBe(HOME.x)
      for (const { x, y } of watch(goon, at(HOME.min - 300), 1500).seen) {
        expect(x).toBeGreaterThanOrEqual(HOME.min)
        expect(x).toBeLessThanOrEqual(HOME.max)
        expect(y).toBeLessThanOrEqual(GROUND_Y)
      }
    },
  )

  it("the hopper comes in jumps, and gets ready for each", () => {
    const { seen, last } = watch(
      createGoon({ ...HOME, kind: "hopper" }),
      at(HOME.x - 300),
      200,
    )
    expect(last.x).toBeLessThan(HOME.x)
    expect(seen.some(({ y }) => y < GROUND_Y - 20)).toBe(true)
    const up = seen.findIndex(({ y }) => y < GROUND_Y)
    expect(seen.slice(0, up).some(({ mood }) => mood === "ready")).toBe(true)
  })

  it("the thrower throws from afar, and runs away from who comes near", () => {
    const thrower = createGoon({ ...HOME, kind: "thrower" })
    const { fires } = watch(thrower, at(HOME.x - 400), 300)
    expect(fires.length).toBeGreaterThan(1)
    expect(fires[0].kind).toBe("spiky")
    expect(watch(thrower, at(HOME.x - 80), 60).last.x).toBeGreaterThan(HOME.x)
  })

  it("the strong one lands so hard that it shakes the ground both ways", () => {
    const { fires } = watch(
      createGoon({ ...HOME, kind: "strong" }),
      at(HOME.x - 250),
      300,
    )
    const waves = fires.filter(({ kind }) => kind === "wave")
    expect(new Set(waves.map(({ vx }) => Math.sign(vx)))).toEqual(
      new Set([1, -1]),
    )
  })

  it("the bird dives at the player, and goes up again", () => {
    const { seen } = watch(
      createGoon({ ...HOME, kind: "bird" }),
      at(HOME.x - 100),
      500,
    )
    const heights = seen.map(({ y }) => y)
    const lowest = heights.indexOf(Math.max(...heights))
    expect(heights[lowest]).toBeGreaterThan(GROUND_Y - 80)
    expect(Math.min(...heights.slice(lowest))).toBeLessThan(GROUND_Y - 200)
  })

  it("a hit moves the strong one less than the others", () => {
    const moved = (kind: Goon["kind"]) =>
      hitGoon(createGoon({ ...HOME, kind }), 20).x - HOME.x
    expect(moved("strong")).toBeLessThan(moved("hopper"))
  })
})
