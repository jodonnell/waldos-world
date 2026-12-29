import { expect, it } from "vitest"
import { artistOf, KIDS, turnOf } from "@/src/draw/artists"

const TURNS = Array.from({ length: 60 }, (_, index) => index + 1)
const NAMES = ["hopper 1", "hopper 2", "bird 1", "tree 3"]

it("never has the same kid draw something twice in a row", () => {
  for (const name of NAMES) {
    for (const turn of TURNS) {
      expect(artistOf(name, turn + 1)).not.toBe(artistOf(name, turn))
    }
  }
})

it("lets each kid have a go at everything", () => {
  for (const name of NAMES) {
    const artists = new Set(TURNS.map((turn) => artistOf(name, turn)))
    expect([...artists].toSorted()).toEqual([...KIDS].toSorted())
  }
})

it("has two of the same drawn by different kids", () => {
  const orders = NAMES.map((name) =>
    TURNS.map((turn) => artistOf(name, turn)).join(),
  )
  expect(new Set(orders).size).toBe(NAMES.length)
})

it("leaves a thing to Waldo at first, and then goes on changing it", () => {
  const pace = { wait: 100, every: 200 }
  for (const name of NAMES) {
    expect(turnOf(name, 0, pace)).toBe(0)
    const later = [1, 2, 3].map((many) =>
      turnOf(name, pace.wait * 2 + many * pace.every * 2, pace),
    )
    expect(later[0]).toBeGreaterThan(0)
    expect(later[1]).toBeGreaterThan(later[0])
    expect(later[2]).toBeGreaterThan(later[1])
  }
})

it("doesn't change all things at the same time", () => {
  const pace = { wait: 100, every: 200 }
  const first = NAMES.map((name) => {
    let age = 0
    while (turnOf(name, age, pace) === 0) age += 1
    return age
  })
  expect(new Set(first).size).toBe(NAMES.length)
})
