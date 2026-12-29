import { expect, it } from "vitest"
import { artistOf, KIDS } from "@/src/draw/artists"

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
