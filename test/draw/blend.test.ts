import { expect, it } from "vitest"
import { blend } from "@/src/draw/duels/blend"

it("is between two steps, however deep a number is", () => {
  const before = { t: 1, mood: "rest", things: [{ x: 0 }] }
  const now = { t: 2, mood: "rest", things: [{ x: 10 }] }
  const half = { t: 1.5, mood: "rest", things: [{ x: 5 }] }
  expect(blend(before, now, 0.5)).toEqual(half)
})

it("doesn't mix up a list that something was taken from", () => {
  const now = [{ x: 10 }]
  expect(blend([{ x: 0 }, { x: 10 }], now, 0.5)).toEqual(now)
})
