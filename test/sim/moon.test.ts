import { describe, expect, it } from "vitest"
import { atDuel, createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { SCRIPT } from "@/src/sim/lines"
import { heightOf, isAfloat, MOON } from "@/src/sim/moon"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { createPlayer, HEARTS } from "@/src/sim/player"
import { GROUND_Y, PAGE_HEIGHT } from "@/src/sim/terrain"
import { SILENCE, stepsFor } from "@/src/sim/talk"
import { botInput } from "./bot"

const MINUTE = 60 * STEPS_PER_SECOND
const moon = (seed = 1) => createGame(seed, undefined, undefined, 2)
const place = (game: Game, x: number): Game => ({
  ...game,
  player: { ...game.player, x },
})
/** Nothing hurts it. */
const safe = (game: Game): Game => ({
  ...game,
  player: { ...game.player, safe: 10 },
})

/** Goes on until something is so, and gives all that was seen on the way. */
const until = (
  start: Game,
  input: (game: Game) => Partial<Input>,
  done: (game: Game) => boolean,
  change = (game: Game) => game,
) => {
  const seen = [start]
  let now = start
  while (!done(now)) {
    if (seen.length > 5 * MINUTE) throw new Error(`stuck at ${now.player.x}`)
    now = stepGame(change(now), { ...NO_INPUT, ...input(now) })
    seen.push(now)
  }
  return { now, seen }
}
const jump = ({ player }: Game) => ({
  right: true,
  jump: player.grounded ? !player.last.jump : player.vy < 0,
})
const nothing = () => ({})
/** On its way up over the great pit. */
const afloat = () =>
  until(place(moon(), MOON.great.left - 60), jump, ({ flight }) =>
    isAfloat(flight!),
  ).now
const fallen = () =>
  until(afloat(), nothing, ({ flight }) => flight!.mood === "after", safe)

describe("the moon", () => {
  it.each([1, 2, 3])("can be finished with seed %s", (seed) => {
    until(moon(seed), botInput, ({ phase }) => phase === "won")
  })

  it("is where one jumps higher than in the forest", () => {
    const highest = (start: Game) =>
      Math.max(
        ...until(
          stepGame(start, { ...NO_INPUT, jump: true }),
          () => ({ jump: true }),
          ({ player }) => player.grounded,
        ).seen.map(({ player }) => heightOf(player)),
      )
    expect(highest(moon())).toBeGreaterThan(highest(createGame(1)) * 1.5)
  })

  it("can be jumped over its first pits", () => {
    const [first] = MOON.pits
    const start = { ...place(moon(), first.left - 40), goons: [] }
    const { now } = until(start, jump, ({ player }) => player.x > first.right)
    expect(now.player.hp).toBe(HEARTS.hard)
  })
})

describe("the way to the great pit", () => {
  const { tells } = MOON
  const start = { ...moon(), goons: [] }
  /** All that he says up there, and whether he got to its end. */
  const heard = (seed: number) => {
    const { seen } = until(
      moon(seed),
      (game) => ({ ...botInput(game), isInvincible: true }),
      ({ flight }) => isAfloat(flight!),
    )
    return seen.flatMap((game, index) => {
      const { said } = game.talk
      const isLast = seen[index + 1]?.talk.said?.since !== said?.since
      if (!said || !isLast) return []
      const isWhole = game.step - said.since >= stepsFor(said.text) - 1
      return [{ text: said.text, isWhole }]
    })
  }

  it.each([1, 2, 3])("has room for all of his jokes, seed %i", (seed) => {
    const whole = heard(seed).filter(({ isWhole }) => isWhole)
    expect(whole.map(({ text }) => text)).toEqual(
      expect.arrayContaining([
        ...SCRIPT.moon,
        ...SCRIPT.bowls,
        ...SCRIPT.tooGood,
      ]),
    )
  })

  it("has something to bounce on that throws one higher than a jump", () => {
    const soft = MOON.ledges.find(({ bounces }) => bounces)!
    const over = place(start, (soft.left + soft.right) / 2)
    const highest = (from: Game) =>
      Math.max(
        ...until(
          from,
          () => ({}),
          ({ step }) => step - from.step > 2 * STEPS_PER_SECOND,
        ).seen.map(({ player }) => heightOf(player)),
      )
    const dropped = { ...over.player, y: soft.y - 10, grounded: false }
    expect(highest({ ...over, player: dropped })).toBeGreaterThan(
      heightOf(soft) * 3,
    )
  })

  it("has him say that it is too high while somebody is", () => {
    const high = tells.tooHigh + 50
    const there = place(start, tells.tooGood + 1)
    const said = (y: number) => {
      const player = { ...there.player, y, vy: -5, grounded: false }
      const game = { ...there, player, beats: 2, talk: SILENCE }
      const next = until(game, nothing, ({ step }) => step > game.step + 1).now
      return next.talk.said?.text
    }
    expect(said(GROUND_Y - high)).toBe(SCRIPT.tooGood[0])
    expect(said(GROUND_Y - 100)).toBeUndefined()
  })

  it("has bad guys that stay up on what they stand on", () => {
    const high = MOON.goons.find((each) => "floor" in each)!
    let game = moon()
    game = {
      ...game,
      player: createPlayer(high.min - 200),
      goons: game.goons.filter(({ min }) => min === high.min),
    }
    for (let i = 0; i < 300; i += 1) {
      game = stepGame(game, NO_INPUT)
      expect(game.goons[0].y).toBeLessThan(GROUND_Y)
    }
  })

  it("has stars to pop", () => {
    const [star] = start.stars
    const player = { ...start.player, x: star.x, y: star.y + 40 }
    const next = stepGame({ ...start, player }, NO_INPUT)
    expect(next.events).toContain("pop")
  })

  it("has nothing to stand on in the way of who goes up", () => {
    const { left, right } = MOON.column
    const inTheWay = MOON.ledges.filter(
      (each) => each.right > left && each.left < right,
    )
    expect(inTheWay).toEqual([])
  })
})

describe("over the great pit", () => {
  it("has Waldo take away gravity, and goes up and up", () => {
    const start = afloat()
    expect(start.talk.said?.text).toBe(SCRIPT.noGravity[0])
    const { seen } = until(
      start,
      nothing,
      ({ player }) => heightOf(player) > PAGE_HEIGHT * 5,
      safe,
    )
    seen.slice(60).forEach((game, index) => {
      expect(game.player.y).toBeLessThan(seen[index + 59].player.y)
    })
  })

  it("lets him finish that before he says that it is forever", () => {
    const { seen } = until(
      { ...afloat(), goons: [] },
      () => ({ shoot: true, down: true }),
      ({ player }) => heightOf(player) > PAGE_HEIGHT * 2.5,
      safe,
    )
    const texts = seen.map(({ talk }) => talk.said?.text)
    expect(texts).toContain(SCRIPT.forever[0])
  })

  it("is the same for who only runs off the edge", () => {
    const start = place(moon(), MOON.great.left - 60)
    until(
      start,
      () => ({ right: true }),
      ({ flight }) => isAfloat(flight!),
    )
  })

  it("is for some time, but not forever", () => {
    const { seen } = fallen()
    const up = seen.filter(({ flight }) => flight!.mood === "up").length
    expect(up).toBeGreaterThan(15 * STEPS_PER_SECOND)
    expect(up).toBeLessThan(MINUTE)
  })

  it("is steered with the gun, which pushes one away from where it shoots", () => {
    const start = { ...afloat(), goons: [] }
    const after = (input: Partial<Input>) => {
      let game: Game = start
      for (let i = 0; i < STEPS_PER_SECOND / 2; i += 1) {
        game = stepGame(game, { ...NO_INPUT, ...input })
      }
      return game.player
    }
    const usual = after({})
    expect(after({ shoot: true, down: true }).y).toBeLessThan(usual.y)
    expect(after({ shoot: true, up: true }).y).toBeGreaterThan(start.player.y)
    expect(after({ shoot: true, left: true }).x).toBeGreaterThan(usual.x)
    expect(after({ shoot: true, right: true }).x).toBeLessThan(usual.x)
  })

  it("doesn't let one get below the ground", () => {
    let game: Game = { ...afloat(), goons: [] }
    for (let i = 0; i < 10 * STEPS_PER_SECOND; i += 1) {
      game = stepGame(game, { ...NO_INPUT, shoot: true, up: true })
      expect(heightOf(game.player)).toBeGreaterThanOrEqual(0)
    }
  })

  it("has every bad guy that is there come, and hurt who does nothing", () => {
    const { seen } = fallen()
    const met = new Set(
      seen.flatMap(({ goons }) =>
        goons.filter(({ floats }) => floats).map(({ min }) => min),
      ),
    )
    expect(met.size).toBe(MOON.floaters.length)
    expect(
      seen.some(({ fires }) => fires.some(({ kind }) => kind === "meteor")),
    ).toBe(true)
    until(afloat(), nothing, ({ player }) => player.hp < HEARTS.hard)
  })

  it("leaves nobody behind that was left far below", () => {
    const { now } = fallen()
    expect(now.goons.filter(({ floats }) => floats)).toEqual([])
  })

  it("lets one land behind the pit, wherever one falls", () => {
    for (const input of [{}, { left: true }, { right: true }]) {
      const { now } = until(
        afloat(),
        () => input,
        ({ flight }) => flight!.mood === "after",
        safe,
      )
      expect(now.player.x).toBeGreaterThan(MOON.great.right)
      expect(heightOf(now.player)).toBe(0)
      expect(now.terrain.right).toBe(MOON.right)
    }
  })

  it("goes on from high up for who dies there, and else from the ground", () => {
    const dieAt = (high: number) => {
      const there = until(
        afloat(),
        nothing,
        ({ player }) => heightOf(player) > high,
        safe,
      ).now
      const dead = { ...there, player: { ...there.player, hp: 0 } }
      const { now } = until(
        stepGame(dead, NO_INPUT),
        nothing,
        ({ phase }) => phase === "playing",
      )
      return now.player
    }
    expect(heightOf(dieAt(MOON.halfway + 500))).toBeGreaterThan(PAGE_HEIGHT)
    const early = dieAt(MOON.halfway - 1500)
    expect(early.grounded).toBe(true)
    expect(early.x).toBeLessThan(MOON.great.left)
  })
})

describe("the house of his dad", () => {
  const fight = () => atDuel(createGame(1), "house")
  /** Back on the ground, and near to it. */
  const nearly = (): Game => {
    const start = place(moon(), MOON.great.right + 60)
    const flight = { ...start.flight!, mood: "after" as const }
    const walks = { ...start, flight, goons: [] }
    // By now he has told all that came before.
    const isTold = ({ talk, beats }: Game) =>
      beats > 0 && !talk.said && talk.next.length === 0
    const told = until(walks, nothing, isTold, safe).now
    return { ...place(told, 6250), goons: [] }
  }

  it("gets up once somebody comes to it", () => {
    const near = until(
      nearly(),
      () => ({ right: true }),
      ({ duel }) => duel !== null,
      safe,
    ).now
    expect(near.player.x).toBeLessThan(MOON.door - 200)
    expect(near.goons).toEqual([])
  })

  it("lets Waldo say how many bathrooms it has first", () => {
    const { seen } = until(
      nearly(),
      () => ({ right: true }),
      ({ duel }) => duel !== null,
      safe,
    )
    const [line] = SCRIPT.mansion
    const said = seen.filter(({ talk }) => talk.said?.text === line)
    expect(said.length).toBeGreaterThanOrEqual(stepsFor(line))
    expect(seen.at(-1)!.talk.next).toEqual(SCRIPT.houseUp)
  })

  it("is where one begins again who dies there", () => {
    const start = fight()
    const dead = { ...start, player: { ...start.player, hp: 0 } }
    const { now } = until(
      stepGame(dead, NO_INPUT),
      nothing,
      ({ phase }) => phase === "playing",
    )
    expect(now.duel!.name).toBe("house")
    expect(now.player.x).toBeGreaterThan(MOON.arena.left)
    expect(now.goons).toEqual([])
  })

  it.each([1, 2, 3, 4, 5])("can be beaten with seed %s", (seed) => {
    const { now, seen } = until(
      atDuel(createGame(seed), "house"),
      botInput,
      ({ phase }) => phase === "won",
    )
    const { said, next } = now.talk
    expect([said?.text, ...next]).toContain(SCRIPT.nobody[0])
    expect(seen.some(({ player }) => player.isUpside)).toBe(true)
    expect(seen.some(({ terrain }) => terrain.pull === 0)).toBe(true)
  })
})
