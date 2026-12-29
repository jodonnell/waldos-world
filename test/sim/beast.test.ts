import { describe, expect, it } from "vitest"
import {
  ARTISTS,
  createRedrawn,
  DUELISTS,
  beamBox,
  biteBox,
  breathBoxes,
  createDragon,
  createTiger,
  hitBeast,
  isDangerous,
  isHidden,
  progressOf,
  stepBeast,
  type Artist,
  type Beast,
} from "@/src/sim/beast"
import { boxAround, overlap, type Box } from "@/src/sim/box"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import {
  createPlayer,
  HALF_WIDTH,
  playerBox,
  RUN_SPEED,
} from "@/src/sim/player"
import type { Fire } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"
import { seedRandom } from "@/src/sim/random"

const ARENA = { left: 1000, right: 2280 }
const PLAYER = { x: 1300, y: 500 }

/** Goes on until something is so, and gives the beast of each step. */
const until = (
  beast: Beast,
  done: (beast: Beast) => boolean,
  seed = 1,
  player = PLAYER,
) => {
  let now = beast
  let random = seedRandom(seed)
  const fires: Fire[] = []
  const seen = [now]
  while (!done(now)) {
    if (seen.length > 5000) throw new Error(`still ${now.mood}`)
    const next = stepBeast(now, player, ARENA, random)
    now = next.beast
    random = next.random
    fires.push(...next.fires)
    seen.push(now)
  }
  return { beast: now, seen, fires }
}
const hitUntil = (
  beast: Beast,
  kind: "bullet" | "water",
  done: (beast: Beast) => boolean,
) => {
  let now = beast
  for (let i = 0; !done(now); i += 1) {
    if (i > 1000) throw new Error(`still ${now.mood}`)
    now = hitBeast(now, kind)
  }
  return now
}
const tiger = () =>
  until(createTiger(2000), ({ mood }) => mood === "prowl").beast
/** Beats each before it, until this one has it. */
const drawnBy = (artist: Artist) => {
  let beast = tiger()
  // The large ones aren't beaten here, but in a duel.
  if (DUELISTS.some((each) => each === artist)) {
    return until(createRedrawn(beast.x, artist), ({ mood }) => {
      return mood !== "redrawn"
    }).beast
  }
  while (beast.artist !== artist) {
    const { artist: before } = beast
    beast = beaten(beast, (now) => now.artist !== before)
    beast = until(beast, ({ mood }) => mood !== "redrawn").beast
  }
  return beast
}
/** Goes on, and hits it whenever that does something. */
const beaten = (beast: Beast, done: (beast: Beast) => boolean) => {
  let now = beast
  let random = seedRandom(1)
  for (let i = 0; !done(now); i += 1) {
    if (i > 20_000) throw new Error(`still ${now.mood}`)
    const next = stepBeast(now, PLAYER, ARENA, random)
    random = next.random
    now = i % 8 === 0 ? hitBeast(next.beast, "bullet") : next.beast
  }
  return now
}
/** Beats it up until Waldo has drawn something on it. */
const cheated = (artist: Artist) =>
  until(
    beaten(drawnBy(artist), ({ mood }) => mood === "cheated"),
    ({ mood }) => mood === "prowl",
  ).beast

const dragon = () =>
  until(createDragon(2000), ({ mood }) => mood === "hover").beast

describe("the tiger", () => {
  it("can't hurt or be hurt while Waldo draws it", () => {
    const drawn = createTiger(2000)
    expect(isDangerous(drawn)).toBe(false)
    expect(hitBeast(drawn, "bullet")).toEqual(drawn)
    expect(isDangerous(tiger())).toBe(true)
  })

  it("pounces and charges, after getting ready, inside the arena", () => {
    const moods = new Set<string>()
    let beast = tiger()
    let random = seedRandom(3)
    for (let i = 0; i < 3000; i += 1) {
      const next = stepBeast(beast, PLAYER, ARENA, random)
      if (next.beast.mood !== beast.mood) {
        moods.add(next.beast.mood)
        if (["pounce", "charge"].includes(next.beast.mood)) {
          expect(beast.mood).toBe("prowl")
        }
      }
      beast = next.beast
      random = next.random
      expect(beast.x).toBeGreaterThan(ARENA.left)
      expect(beast.x).toBeLessThan(ARENA.right)
    }
    expect([...moods].sort()).toEqual(["charge", "pounce", "prowl", "rest"])
  })

  it("is somebody else's once it is beaten, and all well again", () => {
    for (const [index, artist] of ARTISTS.slice(
      0,
      -DUELISTS.length,
    ).entries()) {
      const next = beaten(drawnBy(artist), (now) => now.artist !== artist)
      expect(next.artist).toBe(ARTISTS[index + 1])
      expect(next.mood).toBe("redrawn")
      expect(isDangerous(next)).toBe(false)
      expect(hitBeast(next, "bullet")).toEqual(next)
      expect(progressOf(next)).toBe(index + 1)
    }
  })

  it("gets further as it is hit", () => {
    expect(progressOf(tiger())).toBe(0)
    expect(progressOf(hitBeast(tiger(), "bullet"))).toBeGreaterThan(0)
  })

  it("reels when half of it is gone, and then Waldo draws something on it", () => {
    const start = drawnBy("anime")
    const reeling = beaten(start, ({ mood }) => mood === "reeling")
    expect(reeling.hp).toBeLessThanOrEqual(start.hp / 2)
    expect(isDangerous(reeling)).toBe(false)
    const drawn = until(reeling, ({ mood }) => mood === "cheated").beast
    // At a wall it can't go back any further.
    expect(drawn.x * reeling.facing).toBeLessThanOrEqual(
      reeling.x * reeling.facing,
    )
    expect(isDangerous(drawn)).toBe(false)
    expect(hitBeast(drawn, "bullet")).toEqual(drawn)
  })

  it("is cheated for once by each, and not while it is Waldo's own", () => {
    const moods: string[] = []
    let last: Beast = tiger()
    beaten(tiger(), (now) => {
      if (now.mood === "cheated" && last.mood !== "cheated") {
        moods.push(now.artist)
      }
      last = now
      return now.mood === "growing"
    })
    expect(moods).toEqual(["anime", "real"])
  })

  it("shakes the ground both ways where it lands", () => {
    const pounced = until(tiger(), ({ mood }) => mood === "pounce").beast
    const { fires } = until(pounced, ({ mood }) => mood === "rest")
    expect(new Set(fires.map(({ vx }) => Math.sign(vx)))).toEqual(
      new Set([1, -1]),
    )
  })

  it("on skates, goes from wall to wall, and then crashes", () => {
    const skating = until(
      cheated("anime"),
      ({ mood }) => mood === "skate",
    ).beast
    const { seen, beast } = until(skating, ({ mood }) => mood === "dizzy")
    const ways = seen.map(({ vx }) => Math.sign(vx)).filter((way) => way !== 0)
    const turns = ways.filter(
      (way, index) => index > 0 && way !== ways[index - 1],
    )
    expect(turns.length).toBeGreaterThan(0)
    expect(isDangerous(beast)).toBe(false)
  })

  it("throws its stripes, and is hurt twice as much without them", () => {
    const throwing = until(
      cheated("real"),
      ({ mood }) => mood === "stripes",
    ).beast
    const { fires, beast } = until(throwing, ({ mood }) => mood === "bald")
    expect(fires.every(({ kind }) => kind === "stripe")).toBe(true)
    expect(fires.length).toBeGreaterThan(3)
    const lost = (hit: Beast) => hit.hp - hitBeast(hit, "bullet").hp
    expect(lost(beast)).toBe(2 * lost(tiger()))
  })

  it("shows for a moment that it was hit", () => {
    const hit = hitBeast(tiger(), "bullet")
    expect(hit.hurt).toBeGreaterThan(0)
    expect(until(hit, ({ hurt }) => hurt === 0).seen.length).toBeLessThan(20)
  })

  it("grows once somebody has it who wants it larger than the page", () => {
    for (const artist of DUELISTS) {
      const beast = drawnBy(artist)
      expect(beast.mood).toBe("growing")
      expect(isDangerous(beast)).toBe(false)
      expect(hitBeast(beast, "bullet")).toEqual(beast)
    }
  })
})

/** Where the head of the player is, standing or ducking, and jumping over. */
const reaches = (box: Box, feet: number, tall: number) =>
  overlap(box, { left: box.left, top: feet - tall, width: 1, height: tall })
const TALL = playerBox(createPlayer(0)).height
const DUCKED = playerBox({ ...createPlayer(0), ducking: true }).height

describe("the anime tiger", () => {
  const start = () => drawnBy("anime")

  it("zips from wall to wall, which it shows before", () => {
    const { seen } = until(start(), ({ mood }) => mood === "yell")
    const zips = seen.filter(
      ({ mood }, index) => mood === "zip" && seen[index - 1].mood !== "zip",
    )
    expect(zips.length).toBeGreaterThan(1)
    for (const [index, { mood }] of seen.entries()) {
      if (mood === "zip")
        expect(["gleam", "zip"]).toContain(seen[index - 1].mood)
      if (mood === "gleam") expect(isDangerous(seen[index])).toBe(false)
    }
  })

  it("is ducked under when it zips high, and jumped over when low", () => {
    const boxes = { zip: new Set<string>(), fly: new Set<string>() }
    for (let seed = 1; seed < 9; seed += 1) {
      const { seen } = until(start(), ({ mood }) => mood === "yell", seed)
      for (const now of seen.filter(({ mood }) => mood === "zip")) {
        const box = biteBox(now)
        expect(reaches(box, GROUND_Y, TALL)).toBe(true)
        const ducks = !reaches(box, GROUND_Y, DUCKED)
        boxes[now.plan === "fly" ? "fly" : "zip"].add(String(ducks))
      }
    }
    expect([...boxes.fly]).toEqual(["true"])
    expect([...boxes.zip]).toEqual(["false"])
  })

  it("yells for far too long, and then has a beam that only ducking helps", () => {
    const yelling = until(start(), ({ mood }) => mood === "yell").beast
    expect(beamBox(yelling)).toBeNull()
    const firing = until(yelling, ({ mood }) => mood === "beam")
    expect(firing.seen.length).toBeGreaterThan(STEPS_PER_SECOND)
    const beam = beamBox(firing.beast)!
    expect(reaches(beam, GROUND_Y, TALL)).toBe(true)
    expect(reaches(beam, GROUND_Y, DUCKED)).toBe(false)
    const wall = firing.beast.facing < 0 ? ARENA.left : ARENA.right
    expect(overlap(beam, boxAround(wall, beam.top + 5, 10, 10))).toBe(true)
    // It lasts for longer than anybody stays in the air.
    const { seen } = until(firing.beast, ({ mood }) => mood !== "beam")
    expect(seen.length).toBeGreaterThan(40)
  })

  it("has to catch its breath after that", () => {
    const firing = until(start(), ({ mood }) => mood === "beam").beast
    expect(until(firing, ({ mood }) => mood !== "beam").beast.mood).toBe("rest")
  })

  it("skates after its beam once it has skates", () => {
    const skating = cheated("anime")
    const crashed = until(skating, ({ mood }) => mood === "dizzy").beast
    const { seen } = until(
      until(crashed, ({ mood }) => mood === "beam").beast,
      ({ mood }) => mood === "dizzy",
    )
    expect(seen.map(({ mood }) => mood)).toContain("skate")
  })
})

describe("the real tiger", () => {
  const start = () => drawnBy("real")
  /** All that it does up to its next rest, with some seeds. */
  const rounds = () =>
    [1, 2, 3, 4, 5, 6].map(
      (seed) => until(start(), ({ mood }) => mood === "shake", seed).seen,
    )

  it("stalks the player unseen, and can't be hurt or hurt anybody", () => {
    const stalking = start()
    expect(stalking.mood).toBe("stalk")
    expect(isHidden(stalking)).toBe(true)
    expect(isDangerous(stalking)).toBe(false)
    expect(hitBeast(stalking, "bullet")).toEqual(stalking)
    const { seen } = until(stalking, ({ mood }) => mood === "crouch")
    expect(new Set(seen.map(({ x }) => x)).size).toBeGreaterThan(10)
  })

  it("gets at who stands near a wall, from wherever it is", () => {
    for (const x of [ARENA.left + 120, ARENA.right - 120]) {
      for (let seed = 1; seed < 9; seed += 1) {
        const stalking = {
          ...start(),
          x: x < 1600 ? ARENA.left + 90 : ARENA.right - 90,
        }
        const { beast } = until(
          stalking,
          ({ mood }) => mood === "crouch",
          seed,
          { ...PLAYER, x },
        )
        expect(beast.mood).toBe("crouch")
      }
    }
  })

  it("holds still, somewhat away, before it attacks", () => {
    for (const seen of rounds()) {
      seen.forEach(({ mood }, index) => {
        if (index === 0 || !["leap", "rush"].includes(mood)) return
        const before = seen[index - 1]
        expect(["crouch", mood]).toContain(before.mood)
        if (before.mood !== "crouch") return
        expect(before.since).toBeGreaterThan(STEPS_PER_SECOND / 3)
        expect(Math.abs(before.x - PLAYER.x)).toBeGreaterThan(150)
      })
    }
  })

  it("leaps at where the player is, and can then be hurt", () => {
    for (const seen of rounds()) {
      const landed = seen[seen.length - 1]
      expect(Math.abs(landed.x - PLAYER.x)).toBeLessThan(20)
      expect(isHidden(landed)).toBe(false)
      expect(hitBeast(landed, "bullet").hp).toBeLessThan(landed.hp)
      const { seen: shaking } = until(landed, ({ mood }) => mood !== "shake")
      expect(shaking.length).toBeGreaterThan(STEPS_PER_SECOND)
    }
  })

  it("rushes past through the grass at times, but not twice in a row", () => {
    const rushes = rounds().map(
      (seen) =>
        seen.filter(
          ({ mood }, index) =>
            mood === "crouch" && seen[index + 1].mood === "rush",
        ).length,
    )
    expect(new Set(rushes)).toEqual(new Set([0, 1]))
    const seen = rounds().find((each) =>
      each.some(({ mood }) => mood === "rush"),
    )!
    const rush = seen.filter(({ mood }) => mood === "rush")
    const [first, last] = [rush[0], rush[rush.length - 1]]
    expect(isDangerous(first)).toBe(true)
    expect(Math.sign(first.x - PLAYER.x)).toBe(-Math.sign(last.x - PLAYER.x))
  })

  it("hides again once it is dressed", () => {
    const bald = until(cheated("real"), ({ mood }) => mood === "bald").beast
    expect(until(bald, ({ mood }) => mood !== "bald").beast.mood).toBe("stalk")
  })
})

describe("the dragon", () => {
  const breathing = () =>
    until(dragon(), ({ mood }) => mood === "breathe").beast
  /** Where nobody can stand while it breathes, at each step of that. */
  const burnt = (x: number) =>
    until(breathing(), ({ mood }) => mood !== "breathe")
      .seen.slice(0, -1)
      .map((now) =>
        breathBoxes(now).some((box) =>
          overlap(box, playerBox(createPlayer(x))),
        ),
      )

  it("spits fire, breathes it, and swoops to the other side", () => {
    const start = dragon()
    const { beast, seen, fires } = until(start, ({ mood }) => mood === "swoop")
    expect(fires.length).toBeGreaterThan(0)
    expect(seen.map(({ mood }) => mood)).toContain("breathe")
    const after = until(beast, ({ mood }) => mood === "hover").beast
    expect(Math.sign(after.x - PLAYER.x)).not.toBe(
      Math.sign(start.x - PLAYER.x),
    )
  })

  it("takes a deep breath first, which burns nobody", () => {
    const deep = until(dragon(), ({ mood }) => mood === "inhale").beast
    const { seen } = until(deep, ({ mood }) => mood === "breathe")
    expect(seen.length).toBeGreaterThan(STEPS_PER_SECOND / 2)
    for (const now of seen.slice(0, -1)) expect(breathBoxes(now)).toEqual([])
  })

  it("burns all of the ground in front of it, from the far wall on", () => {
    const { x, facing } = breathing()
    const wall = facing < 0 ? ARENA.left : ARENA.right
    const [far, middle] = [0.1, 0.5].map((part) => wall + (x - wall) * part)
    expect(burnt(far)).toContain(true)
    expect(burnt(middle)).toContain(true)
    expect(burnt(middle).indexOf(true)).toBeGreaterThan(
      burnt(far).indexOf(true),
    )
  })

  it("burns nobody who is right under it", () => {
    const { x } = breathing()
    expect(burnt(x)).not.toContain(true)
    const player = playerBox(createPlayer(x))
    const { seen } = until(breathing(), ({ mood }) => mood !== "breathe")
    expect(seen.some((now) => overlap(biteBox(now), player))).toBe(false)
  })

  it("leaves enough time to run there from the far wall", () => {
    const deep = until(dragon(), ({ mood }) => mood === "inhale").beast
    const { seen } = until(deep, ({ mood }) => mood === "hover")
    const { facing } = deep
    let x = (facing < 0 ? ARENA.left : ARENA.right) - facing * HALF_WIDTH
    // It takes a moment to see what is coming.
    for (const now of seen.slice(STEPS_PER_SECOND / 3)) {
      if (Math.abs(now.x - x) > RUN_SPEED) x -= facing * RUN_SPEED
      const player = playerBox(createPlayer(x))
      expect(breathBoxes(now).some((box) => overlap(box, player))).toBe(false)
    }
  })

  it("burns up bullets", () => {
    const burning = dragon()
    expect(hitBeast(burning, "bullet")).toEqual(burning)
  })

  it("falls down when water puts it out, and then can be hurt", () => {
    const burning = dragon()
    const wet = hitUntil(burning, "water", ({ mood }) => mood === "doused")
    expect(isDangerous(wet)).toBe(false)
    expect(wet.hp).toBe(burning.hp)
    expect(hitBeast(wet, "water").hp).toBeLessThan(wet.hp)
  })

  it("lights itself again when it is left alone", () => {
    const wet = hitUntil(dragon(), "water", ({ mood }) => mood === "doused")
    const again = until(wet, ({ mood }) => mood === "hover").beast
    expect(again.heat).toBe(dragon().heat)
  })

  it("is beaten for good while it is wet", () => {
    const wet = hitUntil(dragon(), "water", ({ mood }) => mood === "doused")
    const beaten = hitUntil(wet, "water", ({ mood }) => mood === "beaten")
    expect(isDangerous(beaten)).toBe(false)
  })
})
