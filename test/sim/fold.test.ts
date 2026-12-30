import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { STYLES, type Style } from "@/src/sim/chimera"
import {
  after,
  CREASES,
  FOLDED,
  isFlapDown,
  moveOf,
  turnOf,
  type Fold,
} from "@/src/sim/fold"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y } from "@/src/sim/terrain"

const at = (x: number, more: Partial<Player> = {}): Player => ({
  ...createPlayer(x),
  ...more,
})
const hurts = (state: Fold, player: Player) =>
  FOLDED.hazards(state).some((box) => overlap(box, playerBox(player)))
/** Everywhere that somebody could stand. */
const PLACES = Array.from({ length: 80 }, (_, i) => 20 + (i * 1240) / 79)
/** Higher than kicks reach, and no higher than one jumps. */
const JUMPED = GROUND_Y - 130

type Way = Readonly<{ where?: number; shot?: string; seed?: number }>
/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Fold,
  done: (state: Fold) => boolean,
  { where = 300, shot, seed = 1 }: Way = {},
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
    now = FOLDED.step(now, { player: at(where), roll })
    if (shot && seen.length % 4 === 0) {
      const targets = FOLDED.targets(now)
      const target = targets.find(({ id }) => id === shot) ?? targets[0]
      if (target) now = FOLDED.hit(now, target.id)
    }
    seen.push(now)
  }
  return { now, seen }
}
const begun = until(FOLDED.create(), ({ mood }) => mood === "play").now
/** A sheet on which each strip is by one kid. */
const drawnBy = (styles: readonly Style[], state = begun): Fold => ({
  ...state,
  strips: styles.map((style) => ({ style, old: style, wear: 0, flip: 0 })),
})
/** All of one attack, for somebody who only stands there. */
const attack = (slot: number, style: Style, where = 300) => {
  const styles = STYLES.filter((each) => each !== style).toSpliced(
    slot,
    1,
    style,
  )
  const start = { ...drawnBy(styles), next: slot }
  const { now } = until(start, ({ attacks }) => attacks.length > 0, { where })
  return until(now, ({ attacks }) => attacks.length === 0, { where }).seen
}
const inPlay = (seen: readonly Fold[], player: (x: number) => Player) =>
  seen.flatMap((s) => PLACES.filter((x) => x < 860 && hurts(s, player(x))))
const big = until(begun, ({ isBig }) => isBig, { shot: "0" }).now

describe("the fight on the folded sheet", () => {
  it("hurts nobody while it is only drawn", () => {
    const { seen } = until(FOLDED.create(), ({ mood }) => mood === "play")
    const intro = seen.slice(0, -1)
    expect(intro.some((s) => PLACES.some((x) => hurts(s, at(x))))).toBe(false)
  })

  it.each([0, 1, 2])("warns before strip %s strikes, by anyone", (slot) => {
    for (const style of STYLES) {
      const seen = attack(slot, style)
      const calm = seen.filter(({ attacks: [a] }) => a && a.t < 45)
      expect(inPlay(calm, at)).toEqual([])
    }
  })

  it("strikes in twelve ways", () => {
    const names = [0, 1, 2].flatMap((slot) =>
      STYLES.map((style) => moveOf(attack(slot, style)[0].attacks[0]).name),
    )
    expect(new Set(names).size).toBe(12)
  })

  it("hits the place where the player was with its head", () => {
    for (const style of ["anime", "real"] as const) {
      const seen = attack(0, style)
      const hit = inPlay(seen, at)
      expect(hit.some((x) => Math.abs(x - 300) < 60)).toBe(true)
      expect(hit.some((x) => x < 100)).toBe(false)
    }
  })

  it("shoots over whoever ducks", () => {
    const seen = attack(1, "anime")
    expect(inPlay(seen, at).length).toBeGreaterThan(0)
    expect(inPlay(seen, (x) => at(x, { ducking: true }))).toEqual([])
  })

  it("lets one stand on Morgan's shelf, also as it falls", () => {
    const seen = attack(1, "abstract")
    const shelves = seen.filter((s) => FOLDED.land(s).platforms.length > 0)
    expect(shelves.length).toBeGreaterThan(0)
    for (const s of shelves) {
      const [{ left, right, y }] = FOLDED.land(s).platforms
      expect(hurts(s, at((left + right) / 2, { y }))).toBe(false)
    }
    expect(inPlay(seen, at).length).toBeGreaterThan(0)
  })

  it("kicks along the ground, so that jumping helps", () => {
    const seen = attack(2, "anime")
    expect(inPlay(seen, at).length).toBeGreaterThan(0)
    expect(inPlay(seen, (x) => at(x, { y: JUMPED }))).toEqual([])
  })

  it("pounces to the other side, over whoever stands in the middle", () => {
    const seen = attack(2, "real", 640)
    expect(seen.at(-1)!.side).toBe(-begun.side)
    expect(seen.some((s) => hurts(s, at(640)))).toBe(false)
  })

  it("shows the next kid's drawing where it is torn", () => {
    const kid = begun.strips[2].style
    const { seen } = until(begun, ({ strips }) => strips[2].style !== kid, {
      shot: "2",
    })
    expect(seen.at(-1)!.strips[2].style).toBe(after(kid))
  })

  it("doesn't attack with what is torn while it warns", () => {
    const start = until(begun, ({ attacks }) => attacks.length > 0).now
    let now = start
    while (now.strips[0].flip === 0) now = FOLDED.hit(now, "0")
    expect(start.attacks.map(({ slot }) => slot)).toEqual([0])
    expect(now.attacks).toEqual([])
  })

  it("rips the strip whose turn it is, wherever the paper is hit", () => {
    for (const slot of [0, 1, 2]) {
      const start = until(
        { ...begun, next: slot },
        ({ attacks }) => attacks.length > 0,
      ).now
      expect(turnOf(start)).toBe(slot)
      const other = `${(slot + 1) % 3}`
      let now = start
      while (now.attacks.length > 0) now = FOLDED.hit(now, other)
      now.strips.forEach(({ style }, i) => {
        const old = start.strips[i].style
        expect(style).toBe(i === slot ? after(old) : old)
      })
    }
  })

  it("is only ripped while it warns, so that an attack is always off", () => {
    let now = { ...begun, rest: 5 }
    for (let i = 0; i < 100; i += 1) now = FOLDED.hit(now, "2")
    expect(now.strips.every(({ flip }) => flip === 0)).toBe(true)
    const warning = until(now, ({ attacks }) => attacks.length > 0).now
    expect(FOLDED.hit(warning, "2").attacks).toEqual([])
  })

  it("has no strip to rip once it is stapled", () => {
    expect(turnOf({ ...begun, isStapled: true })).toBeNull()
  })

  it("only poses if all of it is by one kid, and is easy to hurt then", () => {
    const { now } = until(
      drawnBy(["weird", "weird", "weird"]),
      ({ mood }) => mood === "whole",
    )
    const lost = (s: Fold) => s.hp - FOLDED.hit(s, "1").hp
    expect(lost(now)).toBeGreaterThan(lost(begun))
    expect(PLACES.some((x) => hurts(now, at(x)))).toBe(false)
  })

  it("is redrawn by other kids each time that it is folded", () => {
    const { seen } = until(begun, ({ rounds }) => rounds === 3)
    const folds = seen.filter(({ mood, t }) => mood === "fold" && t === 1)
    expect(folds.length).toBe(3)
    const [first, second] = folds
    second.strips.forEach(({ style }, i) =>
      expect(style).not.toBe(first.strips[i].style),
    )
  })

  it("can't be torn any more once Waldo has stapled it", () => {
    const { now } = until(begun, ({ isStapled }) => isStapled, { shot: "0" })
    const shot = Array.from({ length: 40 }).reduce<Fold>(
      (s) => FOLDED.hit(s, "1"),
      now,
    )
    expect(shot.strips).toEqual(now.strips)
    expect(shot.hp).toBeLessThan(now.hp)
  })

  it("always leaves a part of the big paper on which one is safe", () => {
    const { seen } = until(big, ({ rounds }) => rounds === 6)
    const calm = (s: Fold) => PLACES.some((x) => !hurts(s, at(x)))
    expect(seen.some((s) => PLACES.some((x) => hurts(s, at(x))))).toBe(true)
    expect(seen.every(calm)).toBe(true)
    const mad = until({ ...big, hp: 1 }, ({ rounds }) => rounds === 6).seen
    expect(mad.every(calm)).toBe(true)
  })

  it("folds the page with the player on it", () => {
    for (const where of [200, 500, 800, 1100]) {
      const { now } = until(big, isFlapDown, { where })
      const { at: line, way, wide } = CREASES[now.crease]
      const far = (where - line) * way
      expect(far).toBeGreaterThan(0)
      expect(far).toBeLessThan(wide)
      expect(hurts(now, at(where))).toBe(true)
    }
  })

  it("is over once the paper has flown away", () => {
    const { seen, now } = until(big, (s) => FOLDED.health(s) === 0, {
      shot: "0",
    })
    expect(now.mood).toBe("end")
    for (const s of seen.filter(({ mood }) => mood === "end")) {
      expect(FOLDED.hazards(s)).toEqual([])
      expect(FOLDED.targets(s)).toEqual([])
    }
  })

  it("has Waldo say everything once, and in the same order", () => {
    const { seen } = until(FOLDED.create(), (s) => FOLDED.health(s) === 0, {
      shot: "0",
    })
    const said = seen
      .slice(1)
      .map((s, i) => FOLDED.news(seen[i], s).beat)
      .filter(Boolean)
    expect(new Set(said).size).toBe(said.length)
    expect(said[0]).toBe("peeking")
    expect(said.at(-1)).toBe("goodPaper")
  })

  it("has the band go along with whoever attacks, and wilder and wilder", () => {
    const [a] = attack(0, "real")
    expect(FOLDED.cue!(a).lead).toBe("real")
    expect(FOLDED.cue!(big).lead).toBe("all")
    expect(FOLDED.cue!(big).wild).toBeGreaterThan(FOLDED.cue!(a).wild)
  })
})
