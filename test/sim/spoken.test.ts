import { expect, it, vi } from "vitest"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { SCRIPT } from "@/src/sim/lines"

const { long } = vi.hoisted(() => ({ long: 3000 }))
vi.mock("@/src/sim/spoken.json", () => ({
  default: new Proxy({}, { get: () => long }),
}))

it("doesn't keep whoever waits at the lake for as long as he talks", () => {
  const start = createGame(1)
  let game: Game = {
    ...start,
    goons: [],
    player: { ...start.player, x: LEVEL.lakeX + 1 },
  }
  while (game.terrain.platforms.length === 0 && game.step < long / 2) {
    game = stepGame(game, NO_INPUT)
  }
  expect(game.step).toBeLessThan(long / 2)
  expect(game.talk.said?.text).toBe(SCRIPT.lake[0])
})
