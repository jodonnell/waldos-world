import { expect, it } from "vitest"
import { createPolish } from "@/src/draw/polish"
import { createGame } from "@/src/sim/game"
import { createGoon } from "@/src/sim/goon"
import { STEPS_PER_SECOND } from "@/src/sim/pace"

const goon = createGoon({ kind: "hopper", x: 500, min: 400, max: 600 })
const other = createGoon({ kind: "bird", x: 5000, min: 4900, max: 5100 })
const game = { ...createGame(1), goons: [goon, other] }
const VIEW = { left: 0, right: 1000 }
const MINUTE = 60 * STEPS_PER_SECOND

it("makes a bad guy more beautiful the longer it is seen", () => {
  const polish = createPolish()
  expect(polish.ofGoon(goon)).toBe(0)
  polish.pass(game, STEPS_PER_SECOND, VIEW)
  const early = polish.ofGoon(goon)
  expect(early).toBeGreaterThan(0)
  polish.pass(game, STEPS_PER_SECOND, VIEW)
  expect(polish.ofGoon(goon)).toBeGreaterThan(early)
  polish.pass(game, MINUTE, VIEW)
  expect(polish.ofGoon(goon)).toBe(1)
})

it("leaves those alone that nobody sees", () => {
  const polish = createPolish()
  polish.pass(game, MINUTE, VIEW)
  expect(polish.ofGoon(other)).toBe(0)
})

it("begins again with one that comes back from the dead", () => {
  const polish = createPolish()
  polish.pass(game, MINUTE, VIEW)
  polish.pass({ ...game, goons: [other] }, 1, VIEW)
  polish.pass(game, 1, VIEW)
  expect(polish.ofGoon(goon)).toBeLessThan(0.1)
})

it("brings the pencil to it, but not all the time", () => {
  const polish = createPolish()
  const seen = Array.from({ length: MINUTE }, () => {
    polish.pass(game, 1, VIEW)
    return polish.at(game)
  })
  expect(seen).toContainEqual(expect.objectContaining({ x: goon.x }))
  expect(seen.slice(0, 5 * STEPS_PER_SECOND)).toContain(null)
  expect(seen.at(-1)).toBeNull()
})
