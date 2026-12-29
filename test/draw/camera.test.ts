import { describe, expect, it } from "vitest"
import { createCamera, viewOf } from "@/src/draw/camera"
import { LEVEL } from "@/src/sim/level"
import { landOf } from "@/src/draw/land"
import { MOON, NO_FLIGHT, type Flight } from "@/src/sim/moon"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

/** What is seen once the camera has come to rest. */
const settled = (
  x: number,
  beast: Parameters<ReturnType<typeof createCamera>>[1],
) => {
  const camera = createCamera()
  const player = { x, y: GROUND_Y }
  let view = camera(player, beast, 0)
  for (let second = 0; second < 20; second += 0.1) {
    view = camera(player, beast, second)
  }
  return { ...view, right: view.left + PAGE_WIDTH / view.zoom }
}
const { left, right } = LEVEL.arena

it("is near while the player is alone, and sees more of what is ahead", () => {
  const view = settled(1000, null)
  expect(view.zoom).toBeGreaterThan(1)
  expect(view.right - 1000).toBeGreaterThan(1000 - view.left)
})

it.each([
  ["at both ends", left + 60, right - 120],
  ["the other way around", right - 60, left + 120],
  ["near each other", left + 500, left + 700],
])("sees all of a fight: %s", (_, player, beast) => {
  const view = settled(player, beast)
  for (const x of [player - 40, player + 40, beast - 110, beast + 110]) {
    expect(x).toBeGreaterThanOrEqual(view.left - 1)
    expect(x).toBeLessThanOrEqual(view.right + 1)
  }
})

it("shows all of the arena for a fight that is as large as that", () => {
  const view = settled(left + 100, "everywhere")
  expect(view.left).toBeCloseTo(left, 0)
  expect(view.right).toBeCloseTo(right, 0)
})

it("comes nearer when they are near each other", () => {
  const near = settled(left + 500, left + 700).zoom
  expect(near).toBeGreaterThan(settled(left + 60, right - 120).zoom)
})

it("never shows what is past the ends of the page", () => {
  expect(settled(LEVEL.left, null).left).toBeGreaterThanOrEqual(LEVEL.left)
  expect(settled(right, right - 200).right).toBeLessThanOrEqual(right + 1)
})

describe("on the moon", () => {
  const middle = (MOON.column.left + MOON.column.right) / 2
  const at = (mood: Flight["mood"], high: number) => {
    const camera = createCamera()
    const land = landOf({ flight: { ...NO_FLIGHT, mood } })
    const player = { x: middle, y: GROUND_Y - high }
    return { player, view: viewOf(camera(player, null, 0, land)) }
  }

  it.each(["up", "down"] as const)(
    "follows whoever goes %s, and sees both walls",
    (mood) => {
      const { player, view } = at(mood, MOON.top / 2)
      expect(player.y - 90).toBeGreaterThan(view.top)
      expect(player.y).toBeLessThan(view.bottom)
      expect(view.left).toBeCloseTo(MOON.column.left, 0)
      expect(view.right).toBeCloseTo(MOON.column.right, 0)
    },
  )

  it("sees the ground as always while somebody stands on it", () => {
    expect(at("before", 0).view.top).toBe(viewOf(settled(1000, null)).top)
  })
})
