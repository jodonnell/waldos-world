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

it("doesn't mix two things when one goes as another comes", () => {
  const before = [
    { id: 1, slot: 2, t: 90, x: 0 },
    { id: 2, slot: 5, t: 40, x: 10 },
  ]
  const now = [
    { id: 2, slot: 5, t: 41, x: 20 },
    { id: 3, slot: 0, t: 0, x: 500 },
  ]
  expect(blend(before, now, 0.5)).toEqual([
    { id: 2, slot: 5, t: 40.5, x: 15 },
    { id: 3, slot: 0, t: 0, x: 500 },
  ])
})

it("doesn't mix what began anew with what was there before", () => {
  const before = { things: [{ t: 80, a: 3, x: 0 }] }
  const now = { things: [{ t: 0, a: 1, x: 100 }] }
  expect(blend(before, now, 0.5)).toEqual(now)
})
