import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { STYLES, type Style } from "@/src/sim/chimera"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { WAR, type War } from "@/src/sim/war"

type PartId = keyof War["parts"]
const PARTS: readonly PartId[] = ["head", "front", "hind", "tail", "body"]
const at = (x: number, more: Partial<Player> = {}): Player => ({
  ...createPlayer(x),
  ...more,
})
const hurts = (state: War, player: Player) =>
  WAR.hazards(state).some((box) => overlap(box, playerBox(player)))
/** Everywhere that somebody could stand. */
const PLACES = Array.from({ length: 80 }, (_, i) => 20 + (i * 1240) / 79)
/** As high as one gets with a jump, and a bit less. */
const HEIGHTS = [0, 60, 100, 130]

/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: War,
  done: (state: War) => boolean,
  { where = at(300), seed = 1 } = {},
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
    now = WAR.step(now, { player: where, roll })
    seen.push(now)
  }
  return { now, seen }
}
const { now: standing } = until(WAR.create(), ({ mood }) => mood === "stand")
const shoot = (state: War, id: string, times: number) =>
  Array.from({ length: times }).reduce<War>((now) => WAR.hit(now, id), state)
/** Shoots at one part until somebody else begins to draw on it. */
const wearOff = (state: War, id: PartId) => {
  let now = state
  while (!now.parts[id].next) now = WAR.hit(now, id)
  return now
}
/** A tiger by one kid alone, or by one with most of it. */
const ownedBy = (style: Style, count: number, state = standing): War => {
  const others = STYLES.filter((each) => each !== style)
  const parts = PARTS.map((id, i) => {
    const owner = i < count ? style : others[i % others.length]
    return [id, { owner, wear: 0, next: null, at: 0 }]
  })
  return { ...state, parts: Object.fromEntries(parts), boss: style }
}
const attackOf = (style: Style, options = {}) => {
  const { now } = until(
    ownedBy(style, 3),
    ({ mood }) => mood === "attack",
    options,
  )
  return until(now, ({ mood }) => mood !== "attack", options).seen.slice(0, -1)
}
const weakened = (share: number) => {
  let now = standing
  while (WAR.health(now) > share) now = WAR.hit(now, "body")
  return now
}
const erasing = () => until(weakened(0.59), ({ mood }) => mood === "eraser").now
const owners = ({ parts }: War) => PARTS.map((id) => parts[id].owner)

describe("the tiger that four kids draw at once", () => {
  it("is drawn by all four of them, which hurts nobody", () => {
    const { seen } = until(WAR.create(), ({ mood }) => mood === "stand")
    for (const state of seen) expect(WAR.hazards(state)).toEqual([])
    expect(new Set(owners(standing))).toEqual(new Set(STYLES))
  })

  it("has a part that is shot a lot drawn anew by the next kid", () => {
    const { owner } = standing.parts.tail
    const next = STYLES[(STYLES.indexOf(owner) + 1) % STYLES.length]
    const worn = wearOff(standing, "tail")
    expect(worn.parts.tail).toMatchObject({ owner, next })
    const { now } = until(worn, ({ parts }) => parts.tail.next === null)
    expect(now.parts.tail.owner).toBe(next)
  })

  it("keeps its drawings if each of them is only shot a bit", () => {
    const grazed = PARTS.reduce((now, id) => shoot(now, id, 2), standing)
    const { now } = until({ ...grazed, t: -1000 }, ({ parts }) =>
      PARTS.every((id) => parts[id].wear === 0),
    )
    expect(owners(now)).toEqual(owners(standing))
  })

  it("gives the crown to who has drawn most of it, and then the attack", () => {
    for (const style of STYLES) {
      const almost = ownedBy(style, 2)
      const rival = STYLES.find((each) => each !== style)!
      const parts = {
        ...almost.parts,
        body: { owner: rival, wear: 0, next: style, at: 0 },
      }
      const { now } = until(
        { ...almost, parts, boss: rival },
        ({ mood }) => mood === "tell",
      )
      expect(now.boss).toBe(style)
      expect(now.kid).toBe(style)
    }
  })

  it("lets who has nearly everything take the rest of it", () => {
    const { now } = until(ownedBy("weird", 4), ({ mood }) => mood === "attack")
    expect(new Set(owners(now))).toEqual(new Set(["weird"]))
    const { now: after } = until(now, ({ mood }) => mood === "stand")
    const { now: shared } = until(after, ({ parts }) =>
      PARTS.every((id) => parts[id].next === null),
    )
    expect(new Set(owners(shared)).size).toBeGreaterThan(1)
  })
})

describe("the attack of each kid", () => {
  it.each(STYLES)("by %s hurts, but never everywhere", (style) => {
    const states = attackOf(style)
    const all = PLACES.flatMap((x) =>
      HEIGHTS.flatMap((up) => [
        at(x, { y: GROUND_Y - up }),
        at(x, { y: GROUND_Y - up, ducking: up === 0 }),
      ]),
    )
    const free = states.map(
      (state) => all.filter((player) => !hurts(state, player)).length,
    )
    expect(Math.min(...free)).toBeLessThan(all.length)
    expect(Math.min(...free)).toBeGreaterThan(0)
  })

  it("leaves Dash's stuck in the ground, where it is hurt more", () => {
    const stuck = attackOf("anime").at(-2)!
    const usual = standing.hp - WAR.hit(standing, "body").hp
    expect(stuck.hp - WAR.hit(stuck, "body").hp).toBeGreaterThan(usual)
    expect(WAR.hazards(stuck)).toEqual([])
  })

  it("has Juno's paws come so that one ducks or jumps them", () => {
    const middle = PAGE_WIDTH / 2
    const passing = attackOf("real").filter((state) => hurts(state, at(middle)))
    expect(passing.length).toBeGreaterThan(0)
    const ducks = at(middle, { ducking: true })
    const jumps = at(middle, { y: GROUND_Y - 130 })
    for (const state of passing) {
      expect(hurts(state, ducks) && hurts(state, jumps)).toBe(false)
    }
  })

  it("makes Benji's teeth walk until they are shot", () => {
    const teeth = attackOf("weird").find(
      ({ things }) => things.filter(({ kind }) => kind === "tooth").length > 1,
    )!
    const shot = teeth.things.reduce(
      (now, { id, hp }) => shoot(now, `t${id}`, hp),
      teeth,
    )
    const { now } = until(shot, ({ t }) => t > teeth.t)
    const old = teeth.things.map(({ id }) => id)
    expect(now.things.filter(({ id }) => old.includes(id))).toEqual([])
  })
})

describe("Waldo's eraser", () => {
  it("comes down where the player is, after it has stopped there", () => {
    const where = at(200)
    const { seen } = until(erasing(), ({ mood }) => mood !== "eraser", {
      where,
    })
    const isDown = seen.findIndex((state) => hurts(state, where))
    expect(isDown).toBeGreaterThan(30)
    const away = at(600)
    expect(hurts(seen[isDown], away)).toBe(false)
  })

  it("rubs out the tiger if it is led there", () => {
    const start = erasing()
    const under = { where: at(start.x) }
    const { now } = until(start, ({ isSorry }) => isSorry, under)
    expect(WAR.health(now)).toBeLessThan(WAR.health(start))
    const far = until(start, ({ mood }) => mood !== "eraser", { where: at(40) })
    expect(far.now.isSorry).toBe(false)
  })
})

describe("the end of it", () => {
  it("doesn't come before it has grown over the page", () => {
    const beaten = shoot(standing, "body", 2000)
    expect(WAR.health(beaten)).toBeGreaterThan(0)
    const { seen } = until(beaten, ({ mood }) => mood === "mess")
    expect(seen.some(({ mood }) => mood === "swell")).toBe(true)
  })

  it("has all four take turns on it, whoever has the most", () => {
    const { now: mess } = until(
      shoot(standing, "body", 2000),
      ({ mood }) => mood === "mess",
    )
    const { seen } = until(
      ownedBy("real", 5, mess),
      ({ attacks }) => attacks > mess.attacks + 6,
    )
    const turns = new Set(seen.slice(1).map(({ kid }) => kid))
    expect(turns).toEqual(new Set(STYLES))
  })

  it("is over only once all four have made up, and is safe until then", () => {
    const { now: mess } = until(
      shoot(standing, "body", 2000),
      ({ mood }) => mood === "mess",
    )
    const torn = shoot(mess, "body", 2000)
    const { seen } = until(torn, (state) => WAR.health(state) <= 0)
    const ending = seen.filter(({ mood }) => mood === "end")
    expect(ending.length).toBeGreaterThan(60)
    for (const state of ending) {
      expect(WAR.hazards(state)).toEqual([])
      expect(WAR.targets(state)).toEqual([])
    }
  })
})

describe("the band at the last tiger", () => {
  it("goes along with whoever has the crown", () => {
    for (const style of STYLES) {
      expect(WAR.cue!(ownedBy(style, 3)).lead).toBe(style)
    }
  })

  it("goes wild once all four are at it, and falls silent as it tears", () => {
    const { now: mess } = until(
      shoot(standing, "body", 2000),
      ({ mood }) => mood === "mess",
    )
    expect(WAR.cue!(mess)).toEqual({ lead: "all", wild: 1 })
    const torn = until(shoot(mess, "body", 2000), ({ mood }) => mood === "end")
    expect(WAR.cue!(torn.now).lead).toBeNull()
  })
})
