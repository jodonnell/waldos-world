import { expect, it } from "vitest"
import { createBackground } from "@/src/draw/background"
import { SCENERY } from "@/src/draw/doodle/scenery"
import { LEVEL } from "@/src/sim/level"
import { RUN_SPEED } from "@/src/sim/player"

const SECOND = 60
const { left } = LEVEL.arena
const VIEW = { left, right: left + 1000, top: 118, bottom: 672 }
const PLAYER = left + 300
const ELSEWHERE = { x: left + 100, y: 500 }

const goOn = (
  background: ReturnType<typeof createBackground>,
  steps: number,
  busy: typeof ELSEWHERE | null = null,
) => {
  let tip = null
  for (let i = 0; i < steps; i += 1) {
    tip = background.pass(1, VIEW, PLAYER, busy)
  }
  return tip
}
const amount = ({ job, done }: ReturnType<typeof createBackground>) =>
  done().length + (job()?.part ?? 0)

it("fills the page more and more, where it can be seen", () => {
  const background = createBackground()
  goOn(background, 5 * SECOND)
  const early = amount(background)
  expect(early).toBeGreaterThan(1)
  goOn(background, 5 * SECOND)
  expect(amount(background)).toBeGreaterThan(early)
  for (const { at } of background.done()) {
    expect(at[0]).toBeGreaterThan(VIEW.left)
    expect(at[0]).toBeLessThan(VIEW.right)
  }
})

it("stops while the pencil is needed elsewhere, and then goes on with it", () => {
  const background = createBackground()
  while ((background.job()?.part ?? 0) < 0.3) goOn(background, 1)
  const before = background.job()!
  const tip = goOn(background, SECOND, ELSEWHERE)!
  expect(tip.x).toBeCloseTo(ELSEWHERE.x)
  expect(background.job()!.part).toBe(before.part)

  const count = background.done().length
  while (background.done().length === count) goOn(background, 1)
  expect(background.done()[count].at).toEqual(before.spot.at)
})

it("has the three trees ready for somebody who runs past them", () => {
  const background = createBackground()
  const trees = SCENERY.filter(({ hangs }) => !hangs).slice(0, 3)
  const drawn = new Set<number>()
  const last = Math.max(...trees.map(({ at }) => at[0]))
  for (let x: number = LEVEL.start; x < last + 350; x += RUN_SPEED) {
    const from = Math.max(LEVEL.left, x - 350)
    const view = { ...VIEW, left: from, right: from + 1000 }
    background.pass(1, view, x, null)
    for (const { at } of background.done()) drawn.add(at[0])
  }
  for (const { at } of trees) expect(drawn).toContain(at[0])
})

it("puts the pencil away once the page is full", () => {
  const background = createBackground()
  expect(goOn(background, 300 * SECOND)).toBeNull()
})
