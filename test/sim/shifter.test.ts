import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { SHIFTER, type Shifter } from "@/src/sim/shifter"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"

type Mood = Shifter["mood"]
const THINGS = ["wall", "timber", "wheel", "stamp"] as const
const at = (x: number, more: Partial<Player> = {}): Player => ({
  ...createPlayer(x),
  ...more,
})
const hurts = (state: Shifter, player: Player) =>
  SHIFTER.hazards(state).some((box) => overlap(box, playerBox(player)))
/** Everywhere that somebody could stand. */
const PLACES = Array.from({ length: 80 }, (_, i) => 20 + (i * 1240) / 79)
const HERE = { x: PAGE_WIDTH / 2, y: GROUND_Y - 50 }

/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Shifter,
  done: (state: Shifter) => boolean,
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
    now = SHIFTER.step(now, { player: where, roll })
    seen.push(now)
  }
  return { now, seen }
}
/** All of the next time that it does something. */
const next = (from: Shifter, mood: Mood, options = {}) => {
  const { now } = until(from, (state) => state.mood === mood, options)
  return until(now, (state) => state.mood !== mood, options).seen.slice(0, -1)
}
const start = SHIFTER.create()
/** Waldo has colored its holes in. */
const colored = () => {
  let now = start
  while (SHIFTER.health(now) > 0.4) now = SHIFTER.hit(now, "body", HERE)
  return until(now, ({ mood }) => mood === "reel").now
}
/** The holes that are colored in now. */
const crayons = (state: Shifter) =>
  [
    ...state.walls.flatMap(({ plugs }, w) =>
      (plugs ?? []).map((left, i) => ({ id: `w${w}${i}`, left })),
    ),
    ...(state.bar?.plugs ?? []).map((left, i) => ({ id: `b${i}`, left })),
    ...(state.ring?.plugs ?? []).map((left, i) => ({ id: `r${i}`, left })),
    ...(state.stamp?.plugs ?? []).map((left, i) => ({ id: `s${i}`, left })),
  ].filter(({ left }) => left > 0)

describe("the tiger that is something else each time", () => {
  it("becomes each of its things, and is a harmless tiger in between", () => {
    const { seen } = until(start, ({ done }) => done === THINGS.length + 1)
    const moods = seen.map(({ mood }) => mood)
    const order = moods.filter((mood, i) => mood !== moods[i - 1])
    expect(order.filter((mood) => mood !== "tiger").slice(0, 4)).toEqual([
      ...THINGS,
    ])
    for (const state of seen) {
      if (state.mood === "tiger") expect(SHIFTER.hazards(state)).toEqual([])
    }
  })

  it("comes as a wall that one ducks or jumps through", () => {
    const wall = next(start, "wall")
    const middle = PAGE_WIDTH / 2
    const passing = wall.filter((state) => hurts(state, at(middle)))
    expect(passing.length).toBeGreaterThan(0)
    const ducks = at(middle, { ducking: true })
    const jumps = at(middle, { y: GROUND_Y - 130 })
    for (const state of passing) {
      expect(hurts(state, ducks) && hurts(state, jumps)).toBe(false)
    }
  })

  it.each(["timber", "stamp"] as const)(
    "always leaves a place to stand as %s",
    (mood) => {
      for (const seed of [1, 2, 3]) {
        const all = next(start, mood, { seed })
        const isHit = all.map((state) =>
          PLACES.filter((x) => hurts(state, at(x))),
        )
        const most = Math.max(...isHit.map((hit) => hit.length))
        expect(most).toBeGreaterThan(PLACES.length / 5)
        expect(most).toBeLessThan(PLACES.length)
      }
    },
  )

  it("rolls over who doesn't run along inside", () => {
    const wheel = next(start, "wheel")
    const isRolledOver = (x: number) =>
      wheel.some((state) => hurts(state, at(x)))
    expect(PLACES.filter(isRolledOver).length).toBeGreaterThan(
      PLACES.length / 2,
    )
    // In the middle of it there is room.
    for (const state of wheel) {
      const ducking = at(state.ring!.x, { ducking: true, y: GROUND_Y - 60 })
      expect(hurts(state, ducking)).toBe(false)
    }
  })

  it("is hurt more where its nose is", () => {
    const loss = (id: string) =>
      1 - SHIFTER.health(SHIFTER.hit(start, id, HERE))
    expect(loss("head")).toBeGreaterThan(loss("body"))
  })
})

describe("the holes that Waldo colors in", () => {
  it("come at about half, but not before each was seen with its hole", () => {
    let weak = start
    while (SHIFTER.health(weak) > 0.3) weak = SHIFTER.hit(weak, "body", HERE)
    const { seen } = until(weak, ({ mood }) => mood === "reel")
    for (const thing of THINGS) {
      expect(seen.some(({ mood }) => mood === thing)).toBe(true)
    }
    expect(seen.every((state) => crayons(state).length === 0)).toBe(true)
  })

  it.each(THINGS)("can be shot open again in the %s", (mood) => {
    const all = next(colored(), mood)
    // He has to have drawn it first.
    const drawn = (state: Shifter) => {
      const ids = new Set(SHIFTER.targets(state).map((target) => target.id))
      return crayons(state).find((each) => ids.has(each.id))
    }
    const filled = all.find(drawn)!
    const { id } = drawn(filled)!
    let open = filled
    while (crayons(open).some((each) => each.id === id)) {
      open = SHIFTER.hit(open, id, HERE)
    }
    expect(open.bursts.length).toBeGreaterThan(filled.bursts.length)
    const targets = SHIFTER.targets(open).map((target) => target.id)
    expect(targets).not.toContain(id)
  })

  it("leave no way through a wall until one is", () => {
    const all = next(colored(), "wall")
    const middle = PAGE_WIDTH / 2
    const ducks = at(middle, { ducking: true })
    const passing = all.filter((state) => hurts(state, at(middle)))
    expect(passing.some((state) => hurts(state, ducks))).toBe(true)
  })

  it("come as two walls once, one after the other", () => {
    const { now } = until(colored(), ({ walls }) => walls.length > 1)
    const { seen } = until(now, ({ mood }) => mood === "tiger")
    expect(seen.some(({ walls }) => walls.length > 1)).toBe(true)
  })
})

describe("the end of it", () => {
  it("is a tiger again, which hurts nobody", () => {
    const beaten = Array.from({ length: 1000 }).reduce<Shifter>(
      (now) => SHIFTER.hit(now, "head", HERE),
      colored(),
    )
    expect(SHIFTER.health(beaten)).toBeGreaterThan(0)
    const { seen } = until(beaten, (state) => SHIFTER.health(state) <= 0)
    for (const state of seen.slice(1)) {
      expect(state.mood).toBe("end")
      expect(SHIFTER.hazards(state)).toEqual([])
      expect(SHIFTER.targets(state)).toEqual([])
    }
  })

  it("tells what is heard, and what Waldo says to it", () => {
    const { seen } = until(start, ({ done }) => done === THINGS.length + 1)
    const after = until(colored(), ({ late }) => late === 4).seen
    const told = [seen, after].flatMap((states) =>
      states.slice(1).map((state, i) => SHIFTER.news(states[i], state)),
    )
    const events = new Set(told.flatMap((each) => each.events))
    const beats = new Set(told.map(({ beat }) => beat))
    for (const each of ["charge", "creak", "crash", "slam", "scribble"]) {
      expect(events).toContain(each)
    }
    for (const each of ["normal", "front", "twoOfThem"]) {
      expect(beats).toContain(each)
    }
  })
})
