import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { STYLES } from "@/src/sim/chimera"
import { PAGE, type Kid, type Page } from "@/src/sim/page"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

const at = (x: number, more: Partial<Player> = {}): Player => ({
  ...createPlayer(x),
  ...more,
})
const hurts = (state: Page, player: Player) =>
  PAGE.hazards(state).some((box) => overlap(box, playerBox(player)))
/** Everywhere that somebody could stand. */
const PLACES = Array.from({ length: 80 }, (_, i) => 20 + (i * 1240) / 79)
/** Higher than claws reach, and no higher than one jumps. */
const JUMPED = GROUND_Y - 130

/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Page,
  done: (state: Page) => boolean,
  { where = 640, seed = 1, shoots = false } = {},
) => {
  let random = seedRandom(seed)
  const roll = (max: number) => {
    const drawn = randomBelow(random, max)
    random = drawn.random
    return drawn.value
  }
  const seen = [start]
  let now = start
  while (!done(now)) {
    if (seen.length > 20_000) throw new Error(`still ${now.mood}`)
    now = PAGE.step(now, { player: at(where), roll })
    if (shoots && seen.length % 4 === 0) now = PAGE.hit(now, "head0")
    seen.push(now)
  }
  return { now, seen }
}
const whole = until(PAGE.create(), ({ mood }) => mood === "climax").seen
const during = (mood: Page["mood"]) => whole.filter((s) => s.mood === mood)
/** Whose strip a place is in, if it isn't near a line. */
const ownerAt = (s: Page, x: number): Kid | null =>
  s.strips.find((strip) => x > strip.x + 30 && x < strip.x + strip.w - 30)
    ?.kid ?? null
/** Everywhere in the strips of one kid, whenever an arm comes. */
const inStrips = (kid: Kid) =>
  whole
    .filter(({ arms, balls }) => arms.length > 0 && balls.length === 0)
    .flatMap((s) =>
      PLACES.filter((x) => ownerAt(s, x) === kid).map((x) => ({ s, x })),
    )

describe("the fight over the page", () => {
  it("hurts nobody while it is only drawn", () => {
    for (const s of during("intro")) {
      expect(PLACES.some((x) => hurts(s, at(x)))).toBe(false)
    }
  })

  it("always fills the whole page with strips", () => {
    for (const { strips, mood } of whole) {
      if (mood === "intro") continue
      const wide = strips.reduce((sum, { w }) => sum + w, 0)
      // While they are drawn, there may be room left between them.
      expect(wide).toBeLessThanOrEqual(PAGE_WIDTH + 1)
    }
    const calm = whole.filter((s) => s.mood === "lines" && s.t > 100)
    for (const { strips } of calm) {
      const wide = strips.reduce((sum, { w }) => sum + w, 0)
      expect(wide).toBeCloseTo(PAGE_WIDTH)
    }
  })

  it("flies over who ducks in Dash's strip, and hits who stands or jumps", () => {
    const all = inStrips("anime")
    expect(all.some(({ s, x }) => hurts(s, at(x)))).toBe(true)
    expect(all.some(({ s, x }) => hurts(s, at(x, { y: JUMPED })))).toBe(true)
    expect(all.some(({ s, x }) => hurts(s, at(x, { ducking: true })))).toBe(
      false,
    )
  })

  it("claws at the ground in Juno's, so that jumping helps", () => {
    const all = inStrips("real")
    expect(all.some(({ s, x }) => hurts(s, at(x, { ducking: true })))).toBe(
      true,
    )
    expect(all.some(({ s, x }) => hurts(s, at(x, { y: JUMPED })))).toBe(false)
  })

  it("comes down on only some of the tiles in Morgan's", () => {
    const struck = inStrips("abstract").filter(({ s, x }) => hurts(s, at(x)))
    expect(struck.length).toBeGreaterThan(0)
    for (const { s } of struck) {
      const inside = PLACES.filter((x) => ownerAt(s, x) === "abstract")
      if (inside.length < 12) continue
      expect(inside.some((x) => !hurts(s, at(x)))).toBe(true)
    }
  })

  it("is soft in Benji's, but nobody can hide there for long", () => {
    expect(inStrips("weird").some(({ s, x }) => hurts(s, at(x)))).toBe(false)
    const calm = whole.find(
      (s) => s.mood === "lines" && s.beat.balls && s.t > 80,
    )!
    const own = calm.strips.find(({ kid }) => kid === "weird")!
    const where = own.x + own.w / 2
    const { seen } = until(calm, ({ beat }) => beat !== calm.beat, { where })
    const later = seen.at(-2)!.strips.find(({ kid }) => kid === "weird")!
    expect(later.w).toBeLessThan(own.w)
  })

  it("warns before an arm comes, wherever it does", () => {
    for (const [i, s] of whole.entries()) {
      if (s.arms.length <= (whole[i - 1]?.arms.length ?? 0)) continue
      expect(s.arms.at(-1)!.at - s.t).toBeGreaterThan(30)
    }
  })

  it("lets each of the four have nearly all of the page once", () => {
    const widest = during("reigns").flatMap(({ strips }) =>
      strips.filter(({ w }) => w > PAGE_WIDTH * 0.6).map(({ kid }) => kid),
    )
    expect(new Set(widest)).toEqual(new Set(STYLES))
  })

  it("runs into the fence that Waldo makes to help it", () => {
    const claimed = during("claim")
    const struck = claimed.find(({ cracks }) => cracks > 0)!
    const before = claimed[claimed.indexOf(struck) - 1]
    expect(struck.hp).toBeLessThan(before.hp)
    const inside = struck.strips.find(({ kid }) => kid === "waldo")!
    const where = at(inside.x + inside.w / 2)
    expect(claimed.some((s) => s.cracks > 0 && hurts(s, where))).toBe(false)
  })

  it("can't be won before the page is cut up", () => {
    const worn = until(PAGE.create(), ({ mood }) => mood === "silence", {
      shoots: true,
    }).now
    expect(PAGE.health(worn)).toBeGreaterThan(0.1)
  })

  it("is over once all of them have signed it, Waldo too", () => {
    const { seen, now } = until(whole.at(-1)!, (s) => PAGE.health(s) === 0, {
      shoots: true,
    })
    expect(now.mood).toBe("end")
    const end = seen.filter(({ mood }) => mood === "end")
    expect(end.length).toBeGreaterThan(120)
    for (const s of end) {
      expect(PAGE.hazards(s)).toEqual([])
      expect(PAGE.targets(s)).toEqual([])
    }
  })

  it("has Waldo say everything once, and in the same order", () => {
    const { seen } = until(PAGE.create(), (s) => PAGE.health(s) === 0, {
      shoots: true,
    })
    const said = seen
      .slice(1)
      .map((s, i) => PAGE.news(seen[i], s).beat)
      .filter(Boolean)
    expect(new Set(said).size).toBe(said.length)
    expect(said[0]).toBe("last")
    expect(said.at(-1)).toBe("signed")
  })

  it("has the band hold its breath, and then all play at once", () => {
    const [quiet] = during("silence")
    expect(PAGE.cue!(quiet).lead).toBeNull()
    const loud = PAGE.cue!(whole.at(-1)!)
    expect(loud.lead).toBe("all")
    const early = during("lines").map((s) => PAGE.cue!(s).wild)
    expect(loud.wild).toBeGreaterThan(Math.max(...early))
  })
})
