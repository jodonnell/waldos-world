import { expect, it } from "vitest"
import { clipOf } from "@/src/voice/clip"

const RATE = 48_000
/** Pieces of a take: how long each is, and how loud. */
const takeOf = (...pieces: (readonly [number, number])[]) =>
  Float32Array.from(
    pieces.flatMap(([seconds, loud]) =>
      Array.from(
        { length: Math.round(seconds * RATE) },
        (_, i) => Math.sin(i / 20) * loud,
      ),
    ),
  )
const ROOM = 0.002

it("cuts off the quiet around what is said, but none of that", () => {
  const { from, to } = clipOf(
    takeOf([1, ROOM], [0.5, 0.3], [0.4, ROOM], [0.5, 0.2], [2, ROOM]),
    RATE,
  )!
  expect(from).toBeGreaterThan(0.8)
  expect(from).toBeLessThan(1)
  expect(to).toBeGreaterThan(2.4)
  expect(to).toBeLessThan(2.8)
})

it("doesn't take a key that is pressed for a word", () => {
  const take = takeOf(
    [0.02, 0.4],
    [1, ROOM],
    [0.5, 0.3],
    [1, ROOM],
    [0.02, 0.4],
  )
  const { from, to } = clipOf(take, RATE)!
  expect(from).toBeGreaterThan(0.8)
  expect(to).toBeLessThan(1.9)
})

it("knows when nothing was said", () => {
  expect(clipOf(takeOf([2, ROOM]), RATE)).toBeNull()
  expect(clipOf(new Float32Array(), RATE)).toBeNull()
})

it("keeps all of it when somebody talks from beginning to end", () => {
  const { from, to } = clipOf(takeOf([2, 0.3]), RATE)!
  expect(from).toBe(0)
  expect(to).toBeCloseTo(2)
})
