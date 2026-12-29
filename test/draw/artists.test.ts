import { expect, it } from "vitest"
import { artistsOf, STYLES } from "@/src/draw/artists"
import { ARTISTS } from "@/src/sim/evolve"

const FORMS = Array.from({ length: 40 }, (_, index) => index + 1)
const stylesOf = (form: number) => new Set(Object.values(artistsOf(form) ?? {}))

it("has as many of them as the game counts on", () => {
  expect(STYLES).toHaveLength(ARTISTS)
})

it("leaves the tiger to Waldo at first", () => {
  expect(artistsOf(0)).toBeNull()
})

it("gives each of them all of the tiger once", () => {
  const first = FORMS.slice(0, STYLES.length).map((form) => [...stylesOf(form)])
  expect(first).toEqual(STYLES.map((style) => [style]))
})

it("then has more than one of them at work, and always changes", () => {
  for (const form of FORMS.slice(STYLES.length)) {
    expect(stylesOf(form).size, `form ${form}`).toBeGreaterThan(1)
    expect(artistsOf(form)).not.toEqual(artistsOf(form + 1))
  }
})
