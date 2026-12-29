import { describe, expect, it } from "vitest"
import { overlap } from "@/src/sim/box"
import { atDuel, createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { createPlayer, playerBox, type Player } from "@/src/sim/player"
import {
  BLOCK,
  FINISH,
  isLying,
  LOSES,
  RACE,
  WALL,
  type Race,
} from "@/src/sim/race"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { GROUND_Y } from "@/src/sim/terrain"
import { botInput } from "./bot"

const at = (x: number, more: Partial<Player> = {}): Player => ({
  ...createPlayer(x),
  ...more,
})
const hurts = (state: Race, player: Player) =>
  RACE.hazards(state).some((box) => overlap(box, playerBox(player)))
/** As high as one jumps. */
const LEAP = 180

type Way = Readonly<{ where?: Player; seed?: number; shot?: string }>
/** Goes on until something is so, and gives the state of each step. */
const until = (
  start: Race,
  done: (state: Race) => boolean,
  { where = at(400), seed = 1, shot }: Way = {},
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
    if (seen.length > 20_000) throw new Error(`still ${now.mood} ${now.leg}`)
    now = RACE.step(now, { player: where, roll })
    if (shot && seen.length % 4 === 0) {
      const target = RACE.targets(now).find(({ id }) => id === shot)
      if (target) now = RACE.hit(now, target.id)
    }
    seen.push(now)
  }
  return { now, seen }
}
const begun = until(RACE.create(), ({ mood }) => mood === "run").now
const second = until(begun, (s) => s.leg === 1 && s.mood === "run", {
  shot: "rival",
}).now
const third = until(second, (s) => s.leg === 2 && s.mood === "run", {
  shot: "rival",
}).now
const isOver = (s: Race) => RACE.health(s) === 0

describe("the race against Waldo", () => {
  it("hurts nobody before it has begun", () => {
    const { seen } = until(RACE.create(), ({ mood }) => mood === "run")
    for (const s of seen.slice(0, -1)) expect(RACE.hazards(s)).toEqual([])
  })

  it("goes by whoever stands still", () => {
    const { seen } = until(begun, ({ things }) =>
      things.some(({ kind, x }) => kind === "hurdle" && x < 400),
    )
    expect(seen.at(-1)!.far).toBeGreaterThan(begun.far)
    expect(seen.some((s) => hurts(s, at(400)))).toBe(true)
    expect(seen.some((s) => hurts(s, at(400, { y: GROUND_Y - 100 })))).toBe(
      false,
    )
  })

  it("has a wall that is too high, and always a block before it", () => {
    expect(WALL.high).toBeGreaterThan(LEAP)
    expect(WALL.high).toBeLessThan(LEAP + BLOCK.high)
    const { seen } = until(begun, ({ far }) => far > begun.far + 30_000, {
      seed: 2,
    })
    const walls = seen.filter(({ things }) =>
      things.some(({ kind, x }) => kind === "wall" && x < 500 && x >= 494),
    )
    expect(walls.length).toBeGreaterThan(0)
    for (const { things } of walls) {
      const block = things.findLast(
        ({ kind, x }) => kind === "block" && x < 494,
      )!
      expect(isLying(block)).toBe(true)
    }
  })

  it("costs Waldo some of his lead when his block is stood on, but once", () => {
    const { now } = until(begun, ({ things }) =>
      things.some(
        (each) => each.kind === "block" && isLying(each) && each.x < 380,
      ),
    )
    const up = at(400, { y: GROUND_Y - BLOCK.high })
    const context = { roll: () => 0 }
    const after = RACE.step(now, { ...context, player: up })
    expect(after.hp).toBe(now.hp - LOSES.block)
    expect(RACE.step(after, { ...context, player: up }).hp).toBe(after.hp)
    expect(RACE.step(now, { ...context, player: at(400) }).hp).toBe(now.hp)
  })

  it("throws javelins over whoever ducks", () => {
    const { seen } = until(begun, ({ far }) => far > begun.far + 20_000)
    const thrown = seen.map((s) => ({
      ...s,
      things: s.things.filter(({ kind }) => kind === "javelin"),
    }))
    expect(thrown.some((s) => hurts(s, at(400)))).toBe(true)
    expect(thrown.some((s) => hurts(s, at(400, { ducking: true })))).toBe(false)
  })

  it("is hurt twice as much once he has crashed his motorcycle", () => {
    const { now } = until(second, ({ ow }) => ow > 0)
    const lost = (s: Race) => s.hp - RACE.hit(s, "rival").hp
    expect(lost(now)).toBe(lost(second) * 2)
  })

  it("has a bridge over all of the lake", () => {
    const { now } = until(second, ({ things }) =>
      things.some(({ kind }) => kind === "bridge"),
    )
    const { pits, platforms } = RACE.land(now)
    const lake = pits[0]
    const ends = [
      { left: lake.left, right: lake.left },
      ...platforms,
      { left: lake.right, right: lake.right },
    ]
    // One gets that far in the time that a jump takes, while standing still.
    ends.slice(1).forEach(({ left }, i) => {
      expect(left - ends[i].right).toBeLessThan(200)
    })
  })

  it("only gets on to the next leg when he has lost his lead", () => {
    expect(until(begun, ({ far }) => far > 20_000).now.leg).toBe(0)
    let s = begun
    for (let i = 0; i < 2000; i += 1) s = RACE.hit(s, "rival")
    expect(RACE.health(s)).toBeGreaterThan(0.5)
  })

  it("begins at the same leg again for whoever dies in it", () => {
    for (const s of [second, third]) {
      const again = RACE.again!({ ...s, hp: s.hp - 20 })
      expect(again.leg).toBe(s.leg)
      expect(again.hp).toBe(s.hp)
      expect(again.things).toEqual([])
    }
  })

  it("stomps on where the player is, but tells so before", () => {
    const { seen } = until(third, ({ far }) => far > third.far + 9000)
    const stomps = seen.filter(({ gate }) => gate.act === "stomp")
    expect(stomps.some((s) => hurts(s, at(400)))).toBe(true)
    const early = seen.filter(({ gate }) => gate.t < 40 && gate.act !== "rest")
    expect(early.length).toBeGreaterThan(0)
    const without = early.map((s) => ({ ...s, things: [] }))
    expect(without.some((s) => hurts(s, at(400)))).toBe(false)
  })

  it("is won as the line comes down on the player", () => {
    const { seen, now } = until(third, isOver, { shot: "gate" })
    expect(now.mood).toBe("finish")
    expect(now.line).toBe(400)
    for (const s of seen.filter(({ mood }) => mood === "finish")) {
      expect(RACE.hazards(s)).toEqual([])
      expect(RACE.targets(s)).toEqual([])
    }
  })

  it("has Waldo say everything only once", () => {
    let game = atDuel(createGame(3), "race")
    const said: string[] = []
    while (game.phase !== "won" && game.step < 40_000) {
      const before = game.duel!.state as Race
      game = stepGame(game, botInput(game))
      const { beat } = RACE.news(before, game.duel!.state as Race)
      if (beat) said.push(beat)
    }
    expect(game.phase).toBe("won")
    expect(said[0]).toBe("course")
    expect(said.at(-1)).toBe("count")
  })
})

describe("the second level", () => {
  const press: Input = { ...NO_INPUT, jump: true }
  const untold = (game: Game) => game.talk.said || game.talk.next.length > 0
  const goOn = (start: Game) => {
    let game = stepGame({ ...start, phase: "won" }, NO_INPUT)
    while (untold(game)) game = stepGame(game, NO_INPUT)
    return stepGame(stepGame(game, NO_INPUT), press)
  }

  it("comes after the first, and the first again after it", () => {
    const next = goOn(createGame(1))
    expect(next.level).toBe(2)
    expect(next.duel?.name).toBe("race")
    const state: Race = { ...third, mood: "finish", t: FINISH.steps }
    const again = goOn({ ...next, duel: { name: "race", state } })
    expect(again.level).toBe(1)
    expect(again.duel).toBeNull()
  })
})
