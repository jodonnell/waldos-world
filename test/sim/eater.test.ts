import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import {
  EATER,
  FEET,
  footX,
  lift,
  TEETH,
  toothX,
  type Eater,
} from "@/src/sim/eater"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

const MIDDLE = PAGE_WIDTH / 2
const at = (x: number, y = GROUND_Y): Player => ({ ...createPlayer(x), y })
const hurts = (state: Eater, player: Player) =>
  EATER.hazards(state).some((box) => overlap(box, playerBox(player)))

/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Eater,
  done: (state: Eater) => boolean,
  where: (state: Eater) => Player = () => at(MIDDLE),
  seed = 1,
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
    now = EATER.step(now, { player: where(now), roll })
    seen.push(now)
  }
  return { now, seen }
}
const start = EATER.create()
const shotAt = (state: Eater, id: string, times: number) =>
  Array.from({ length: times }).reduce<Eater>(
    (now) => EATER.hit(now, id),
    state,
  )
const MANY = 10_000
const inside = () =>
  until(shotAt(start, "belly", MANY), (state) => state.isInside).now
/** The nth time that it does something, from its first step to its last. */
const nth = (from: Eater, mood: Eater["mood"], count: number) => {
  let now = from
  for (let i = 1; ; i += 1) {
    now = until(now, (state) => state.mood === mood).now
    const { seen, now: after } = until(now, (state) => state.mood !== mood)
    if (i === count) return seen.slice(0, -1)
    now = after
  }
}

describe("the tiger that is too big for the page", () => {
  it("does all that it can from outside, and then all from inside", () => {
    const moods = (from: Eater) => {
      const all = new Set<string>()
      until(from, ({ mood }) => all.add(mood).size === 5)
      return all
    }
    const outside = new Set(["rest", "stomp", "kiss", "lick", "tenants"])
    expect(moods(start)).toEqual(outside)
    const { seen } = until(inside(), ({ seen: did }) => (did.gary ?? 0) > 1)
    const did = new Set(seen.map(({ mood }) => mood))
    expect(did).toEqual(new Set(["rest", "chomp", "gary", "spit"]))
  })

  it("stomps with the feet that it lifted, and never where one stands", () => {
    const stomp = nth(start, "stomp", 1)
    for (const state of stomp) {
      for (let foot = 0; foot < FEET; foot += 1) {
        if (state.up.includes(foot)) continue
        expect(hurts(state, at(footX(foot)))).toBe(false)
      }
    }
    // Whatever comes down was seen in the air before.
    const down = stomp.findIndex((state) => EATER.hazards(state).length > 0)
    const foot = stomp[down].up[0]
    expect(down).toBeGreaterThan(30)
    expect(lift(stomp[down - 1], foot)).toBeGreaterThan(100)
    const hit = stomp.some((state) => hurts(state, at(footX(foot))))
    expect(hit).toBe(true)
  })

  it("lets shots fly past its legs, so that one has to aim up at it", () => {
    const { height, top } = playerBox(at(MIDDLE))
    const ahead = { left: 0, top, width: PAGE_WIDTH, height }
    const stomp = nth(start, "stomp", 1)
    for (const state of [start, ...stomp]) {
      const targets = EATER.targets(state)
      expect(targets.some(({ box }) => overlap(box, ahead))).toBe(false)
      const above = { left: MIDDLE, top: 0, width: 1, height: top }
      expect(targets.some(({ box }) => overlap(box, above))).toBe(true)
    }
  })

  it("kisses where the player is going, and is sore while it is stuck", () => {
    const kiss = nth(start, "kiss", 1)
    expect(kiss.some((state) => hurts(state, at(MIDDLE)))).toBe(true)
    const last = kiss.findLastIndex((state) => EATER.hazards(state).length > 0)
    const stuck = kiss[last + 1]
    const hit = (id: string) => stuck.hp - EATER.hit(stuck, id).hp
    expect(EATER.targets(stuck).map(({ id }) => id)).toContain("stuck")
    expect(hit("stuck")).toBeGreaterThan(hit("belly"))
  })

  it("rolls out its tongue, which can be jumped over", () => {
    const lick = nth(start, "lick", 1)
    const side = lick[0].sides[0]
    const spot = MIDDLE + side * 300
    expect(lick.some((state) => hurts(state, at(spot)))).toBe(true)
    const jumped = lick.some((state) => hurts(state, at(spot, GROUND_Y - 90)))
    expect(jumped).toBe(false)
  })

  it("has things living in its mouth, which can be shot", () => {
    const some = until(start, ({ tenants }) => tenants.length > 0).now
    const none = shotAt(some, "tenant0", 20)
    expect(none.tenants).toHaveLength(0)
    expect(none.hp).toBe(some.hp)
  })

  it("eats the player once it has had enough, however much it is shot", () => {
    const tired = shotAt(start, "belly", MANY)
    expect(EATER.health(tired)).toBeGreaterThan(0)
    const { seen, now } = until(tired, (state) => state.isInside)
    const eaten = seen.filter(({ mood }) => mood === "eaten")
    expect(eaten.length).toBeGreaterThan(0)
    for (const state of eaten) {
      expect(EATER.hazards(state)).toEqual([])
      expect(EATER.targets(state)).toEqual([])
    }
    expect(EATER.health(now)).toBe(EATER.health(tired))
  })
})

describe("inside its mouth", () => {
  it("only where a tooth is missing is there room as it bites", () => {
    for (const count of [1, 2, 3]) {
      const bites = nth(inside(), "chomp", count).filter(
        (state) => EATER.hazards(state).length > 0,
      )
      expect(bites.length).toBeGreaterThan(0)
      for (const state of bites) {
        const gaps = state.teeth.flatMap(({ isOut }, i) => (isOut ? [i] : []))
        expect(gaps.length).toBeGreaterThan(0)
        for (const gap of gaps) {
          expect(hurts(state, at(toothX(gap)))).toBe(false)
        }
      }
      const shut = bites.at(-1)!
      const teeth = Array.from({ length: TEETH }, (_, tooth) => tooth)
      const bitten = teeth.filter((tooth) => hurts(shut, at(toothX(tooth))))
      expect(bitten.length).toBeGreaterThan(TEETH / 2)
    }
  })

  it("loses a tooth that is shot enough, which makes room", () => {
    const chomp = nth(inside(), "chomp", 1)
    const tooth = chomp[0].teeth.findIndex(({ hp }) => hp > 1)
    const shot = shotAt(chomp[0], `tooth${tooth}`, 20)
    expect(shot.teeth[tooth].isOut).toBe(true)
    const { seen } = until(shot, ({ mood }) => mood !== "chomp")
    const bites = seen.filter((state) => EATER.hazards(state).length > 0)
    expect(bites.length).toBeGreaterThan(0)
    for (const state of bites) {
      expect(hurts(state, at(toothX(tooth)))).toBe(false)
    }
  })

  it("is where Gary lives, and the second time his mother is in, too", () => {
    const first = nth(inside(), "gary", 1)
    expect(first[0].garys).toHaveLength(1)
    expect(first.some((state) => hurts(state, at(MIDDLE)))).toBe(true)
    const jumps = at(MIDDLE, GROUND_Y - 130)
    expect(first.some((state) => hurts(state, jumps))).toBe(false)
    expect(nth(inside(), "gary", 2)[0].garys).toHaveLength(2)
  })

  it("has teeth to stand on while it is full of spit, but not for long", () => {
    for (const count of [1, 2]) {
      const spit = nth(inside(), "spit", count)
      const flooded = spit.filter((state) => EATER.land(state).pits.length > 0)
      expect(flooded.length).toBeGreaterThan(0)
      for (const state of flooded) {
        const { platforms } = EATER.land(state)
        const free = platforms.filter(
          ({ left, right, y }) => !hurts(state, at((left + right) / 2, y)),
        )
        // There always is another one to hop to.
        expect(free.length).toBeGreaterThan(1)
      }
      expect(flooded.some(({ fish }) => fish.length >= count)).toBe(true)
    }
  })

  it("gets sick of the player in the end, which hurts nobody", () => {
    const done = shotAt(inside(), "uvula", MANY)
    expect(EATER.health(done)).toBeGreaterThan(0)
    const { seen, now } = until(done, (state) => EATER.health(state) <= 0)
    expect(now.mood).toBe("spat")
    const spat = seen.filter(({ mood }) => mood === "spat")
    for (const state of spat) expect(EATER.hazards(state)).toEqual([])
  })
})
