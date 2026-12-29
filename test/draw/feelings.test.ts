import { beforeEach, expect, it } from "vitest"
import { createFeelings } from "@/src/draw/feelings"
import { createTiger, type Beast } from "@/src/sim/beast"
import { createGame, type Game } from "@/src/sim/game"
import { STEPS_PER_SECOND } from "@/src/sim/pace"

let feelings: ReturnType<typeof createFeelings>
let game: Game
beforeEach(() => {
  feelings = createFeelings()
  game = createGame(1)
})
/** Lets it live through some steps, of which only the first is eventful. */
const live = (change: Partial<Game>, steps = 1) => {
  for (let i = 0; i < steps; i += 1) {
    game = { ...game, events: [], ...(i === 0 ? change : {}) }
    game = { ...game, step: game.step + 1 }
    feelings.see(game)
  }
  return feelings.now(game).kind
}
const tiger = (mood: Beast["mood"]) => ({ ...createTiger(500), mood })

it("is hurt for a moment, and then calm again", () => {
  expect(live({})).toBe("calm")
  expect(live({ events: ["hurt"] })).toBe("hurt")
  expect(live({}, 2 * STEPS_PER_SECOND)).toBe("calm")
})

it("is startled when Waldo changes something, and glad to hit", () => {
  expect(live({ events: ["scribble"] })).toBe("startled")
  live({}, 3 * STEPS_PER_SECOND)
  expect(live({ events: ["goonDown"] })).toBe("glad")
})

it("feels what is worse, even if something good comes after it", () => {
  live({ events: ["hurt"] })
  expect(live({ events: ["goonDown"] })).toBe("hurt")
})

it("is afraid of a tiger that hides, and doesn't look at a naked one", () => {
  expect(live({ beast: tiger("stalk") })).toBe("afraid")
  expect(live({ beast: tiger("bald") })).toBe("ashamed")
  expect(live({ beast: tiger("beam") })).toBe("bracing")
})

it("looks to where the danger is", () => {
  const { x } = game.player
  live({ beast: { ...tiger("prowl"), x: x + 300 } })
  expect(feelings.now(game).look.x).toBeGreaterThan(0)
  live({ beast: { ...tiger("prowl"), x: x - 300 } })
  expect(feelings.now(game).look.x).toBeLessThan(0)
})

it("gets bored when nothing happens for long, until something does", () => {
  expect(live({}, 8 * STEPS_PER_SECOND)).toBe("bored")
  expect(live({ player: { ...game.player, vx: 5 } })).toBe("calm")
})

it("cheers once it has won", () => {
  expect(live({ phase: "won" })).toBe("cheering")
})
