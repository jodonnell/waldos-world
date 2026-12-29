import { expect, it } from "vitest"
import { createCamera } from "@/src/draw/camera"
import { LEVEL } from "@/src/sim/level"
import { PAGE_WIDTH } from "@/src/sim/terrain"

/** What is seen once the camera has come to rest. */
const settled = (
  player: number,
  beast: Parameters<ReturnType<typeof createCamera>>[1],
) => {
  const camera = createCamera()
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
