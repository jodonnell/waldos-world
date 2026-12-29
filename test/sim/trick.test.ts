import { describe, expect, it } from "vitest"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { createPlayer, stepPlayer, type Player } from "@/src/sim/player"
import { GROUND_Y } from "@/src/sim/terrain"
import { createTrick, stepTrick, type Trick } from "@/src/sim/trick"

const PIT = { left: 2000, right: 2220 }

/** Runs at the pit and jumps at its edge. It may dash on the way down. */
const cross = (trick: Trick, dashes: boolean) => {
  let player: Player = createPlayer(PIT.left - 300)
  let now = trick
  for (let i = 0; i < 300; i += 1) {
    const input: Input = {
      ...NO_INPUT,
      right: true,
      jump: player.x > PIT.left - 10,
      dash: dashes && player.vy > 5,
    }
    player = stepPlayer(player, input, {
      left: 0,
      right: 10_000,
      pits: [now.pit],
      platforms: [],
    })
    now = stepTrick(now, player)
    if (player.inLava) return { crossed: false, trick: now }
    if (player.grounded && player.x > now.pit.right) break
  }
  return { crossed: player.y === GROUND_Y, trick: now }
}

describe("the lava that Waldo widens", () => {
  it("stays as it is until somebody jumps at it", () => {
    const near = createPlayer(PIT.left - 50)
    expect(stepTrick(createTrick(PIT), near).pit).toEqual(PIT)
  })

  it("looks like a jump would do, but gets wider on the way", () => {
    const { crossed, trick } = cross(createTrick(PIT), false)
    expect(crossed).toBe(false)
    expect(trick.pit.right).toBeGreaterThan(PIT.right)
  })

  it("would have been crossed by that jump, had he left it alone", () => {
    const honest: Trick = { ...createTrick(PIT), growth: 0 }
    expect(cross(honest, false).crossed).toBe(true)
  })

  it("can be crossed with a dash, also when it is wide already", () => {
    const first = cross(createTrick(PIT), true)
    expect(first.crossed).toBe(true)
    expect(cross(first.trick, true).crossed).toBe(true)
  })
})
