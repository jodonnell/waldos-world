import { describe, expect, it } from "vitest"
import { atDuel, createGame } from "@/src/sim/game"
import { createRedrawn } from "@/src/sim/beast"
import { NYAH, tune } from "@/src/sound/band/score"
import { mixOf, momentOf, type Moment } from "@/src/sound/orchestra/mix"
import {
  BAR,
  chordAt,
  PARTS,
  ROUND,
  startOf,
  type Part,
} from "@/src/sound/orchestra/song"

const NAMES = Object.keys(PARTS) as Part[]
const PITCHED = NAMES.filter((part) => part !== "cymbals" && part !== "timpani")

describe("what they play at last", () => {
  it("is still Waldo's tune, but takes its time", () => {
    const slow = tune(NYAH, 0).map(([at, pitch, long]) => [
      at * 2,
      pitch,
      long * 2,
    ])
    const start = PARTS.tunePiano.slice(0, slow.length)
    expect(start.map(([at, pitch, long]) => [at, pitch, long])).toEqual(slow)
  })

  it.each(PITCHED)("has the %s fit the chord whenever a bar begins", (part) => {
    const wrong = PARTS[part].filter(
      ([at, pitch]) =>
        at % BAR === 0 && !chordAt(at).tones.includes(pitch % 12),
    )
    // A tune may lean on the note beside it, but seldom.
    expect(wrong.length).toBeLessThan(part.startsWith("tune") ? 3 : 1)
  })

  it.each(["piano", "strings", "bass", "choir", "harp", "celesta"] as const)(
    "has the %s play nothing but the chord",
    (part) => {
      for (const [at, pitch] of PARTS[part]) {
        expect(chordAt(at).tones).toContain(pitch % 12)
      }
    },
  )

  it("has everybody be done by the end of a round", () => {
    for (const part of NAMES) {
      for (const [at] of PARTS[part]) {
        expect(at).toBeGreaterThanOrEqual(0)
        expect(at).toBeLessThan(ROUND)
      }
    }
  })
})

describe("who plays", () => {
  const count = (moment: Moment) => Object.keys(mixOf(moment)).length
  const all = { lead: "all", wild: 1 } as const

  it("becomes more and more", () => {
    const [alone, together, everybody] = (
      ["alone", "together", "all"] as const
    ).map((stage) => count({ stage, ...all }))
    expect(alone).toBeLessThan(together)
    expect(together).toBeLessThan(everybody)
  })

  it.each(["anime", "abstract", "real", "weird", "all"] as const)(
    "always has somebody carry the tune, with %s",
    (lead) => {
      const mix = mixOf({ stage: "all", lead, wild: 0 })
      const tunes = NAMES.filter((part) => part.startsWith("tune"))
      const loudest = Math.max(...tunes.map((part) => mix[part] ?? 0))
      expect(loudest).toBeGreaterThan(0.8)
    },
  )

  it("is nobody while all hold their breath", () => {
    expect(count({ stage: "all", lead: null, wild: 0 })).toBe(0)
  })

  it("begins the best of it with the theme", () => {
    const from = startOf("glory")
    const first = PARTS.tuneViolins.filter(([at]) => at < 2 * BAR)
    const again = PARTS.tuneViolins.filter(
      ([at]) => at >= from && at < from + 2 * BAR,
    )
    expect(again.map(([, pitch]) => pitch)).toEqual(
      first.map(([, pitch]) => pitch),
    )
  })
})

describe("when they play", () => {
  const start = createGame(1)
  const stageAt = (tiger: Parameters<typeof atDuel>[1]) =>
    momentOf(atDuel(start, tiger))?.stage

  it("is from Morgan's tiger on, and all of them play at the last one", () => {
    expect(momentOf(start)).toBeNull()
    expect(momentOf({ ...start, beast: createRedrawn(0, "real") })).toBeNull()
    expect(stageAt("builder")).toBe("alone")
    expect(stageAt("toppler")).toBe("together")
    for (const last of ["war", "page", "fold"] as const) {
      expect(stageAt(last)).toBe("all")
    }
  })

  it("isn't on the moon", () => {
    expect(momentOf(atDuel(start, "house"))).toBeNull()
  })
})
