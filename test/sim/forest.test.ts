import { describe, expect, it } from "vitest"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { createPlayer } from "@/src/sim/player"
import { GROUND_Y } from "@/src/sim/terrain"
import { botInput } from "./bot"

const nothing = () => NO_INPUT
const until = (
  game: Game,
  input: (game: Game) => Input,
  done: (game: Game) => boolean,
  most = 6000,
) => {
  let now = game
  for (let i = 0; !done(now); i += 1) {
    if (i > most) throw new Error("It never happened")
    now = stepGame(now, input(now))
  }
  return now
}
const at = (game: Game, x: number, y: number = GROUND_Y): Game => ({
  ...game,
  goons: [],
  player: { ...createPlayer(x), y },
})

describe("the forest", () => {
  it("has a star popped by whoever touches it, only once", () => {
    const start = createGame(1)
    const [star] = start.stars
    const next = stepGame(at(start, star.x, star.y + 40), NO_INPUT)
    expect(next.events).toContain("pop")
    expect(next.stars).not.toContainEqual(star)
    expect(next.stars).toHaveLength(start.stars.length - 1)
  })

  it("has a star popped by a shot", () => {
    const start = createGame(1)
    const [star] = start.stars
    const below = at(start, star.x - 150, star.y + 50)
    const hit = until(
      below,
      () => ({ ...NO_INPUT, shoot: true, lock: true }),
      ({ events }) => events.includes("pop"),
      60,
    )
    expect(hit.stars).toHaveLength(start.stars.length - 1)
  })

  it("has fish leap out of the lava, and back into it", () => {
    const [{ x }] = LEVEL.fish
    const start = at(createGame(1), LEVEL.pits[1].left - 100)
    const isUp = ({ fires }: Game) =>
      fires.some((each) => each.x === x && each.y < GROUND_Y - 100)
    const up = until(start, nothing, isUp, 600)
    until(up, nothing, ({ fires }) => fires.every((each) => each.x !== x), 200)
  })

  it("has bad guys that stay up on what they stand on", () => {
    const high = LEVEL.goons.find((each) => "floor" in each)!
    let game = createGame(1)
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

  it("has nobody who could be met between the last lava and the tiger", () => {
    const { right } = LEVEL.trick
    expect(LEVEL.goons.filter(({ max }) => max > right)).toEqual([])
    expect(LEVEL.pits.filter((pit) => pit.right > right)).toEqual([])
  })

  it.each([1, 2, 3])("can be crossed to the tiger, with seed %i", (seed) => {
    const there = until(createGame(seed), botInput, ({ beast }) => !!beast)
    expect(there.player.x).toBeGreaterThan(LEVEL.arena.left)
  })
})
