import { describe, expect, it } from "vitest"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { ledgeAt, NOT_SUNK, sinkStep, type Ledge } from "@/src/sim/ledge"
import { createPlayer, stepPlayer, type Player } from "@/src/sim/player"
import { GROUND_Y, LAVA_Y, type Terrain } from "@/src/sim/terrain"

const LEDGE: Ledge = {
  look: "rock",
  left: 400,
  right: 600,
  y: GROUND_Y - 100,
}
const MIDDLE = 500
const PIT = { left: 0, right: 1000 }

const world = (ledge: Ledge, step: number, sunk = NOT_SUNK): Terrain => ({
  left: -1000,
  right: 2000,
  pits: [PIT],
  platforms: [ledgeAt(ledge, 0, step, sunk)],
})

/** Drops somebody on it, who then does something for so many steps. */
const ride = (ledge: Ledge, steps: number, input: Input = NO_INPUT) => {
  let player: Player = {
    ...createPlayer(MIDDLE),
    y: ledge.y - 10,
    grounded: false,
  }
  let sunk = NOT_SUNK
  const all: { player: Player; terrain: Terrain }[] = []
  for (let step = 0; step < steps; step += 1) {
    player = stepPlayer(player, input, world(ledge, step, sunk))
    sunk = sinkStep([ledge], sunk, player.on)
    all.push({ player, terrain: world(ledge, step + 1, sunk) })
  }
  return all
}

describe("something to stand on", () => {
  it("carries whoever stands on it wherever it goes", () => {
    const sways = { x: 90, y: 60, every: 200 }
    const all = ride({ ...LEDGE, sways }, 400).slice(20)
    const aside = all[0].player.x - all[0].terrain.platforms[0].left
    for (const { player, terrain } of all) {
      const [{ left, right, y }] = terrain.platforms
      expect(player.grounded).toBe(true)
      expect(player.y).toBeCloseTo(y)
      expect(player.x - left).toBeCloseTo(aside)
      expect(player.x).toBeLessThan(right)
    }
    const places = all.map(({ player }) => player.x)
    expect(Math.max(...places) - Math.min(...places)).toBeGreaterThan(sways.x)
  })

  it("can sink into the lava with whoever stays on it", () => {
    const all = ride({ ...LEDGE, sinks: true }, 300)
    expect(all.some(({ player }) => player.inLava)).toBe(true)
    expect(ride(LEDGE, 300).some(({ player }) => player.inLava)).toBe(false)
  })

  it("comes up again once nobody stands on it", () => {
    const ledge: Ledge = { ...LEDGE, sinks: true }
    let sunk = NOT_SUNK
    for (let i = 0; i < 30; i += 1) sunk = sinkStep([ledge], sunk, 0)
    expect(ledgeAt(ledge, 0, 0, sunk).y).toBeGreaterThan(ledge.y)
    for (let i = 0; i < 300; i += 1) sunk = sinkStep([ledge], sunk, null)
    expect(ledgeAt(ledge, 0, 0, sunk).y).toBe(ledge.y)
  })

  it("can throw whoever lands on it higher than a jump does", () => {
    const highest = (ledge: Ledge, input: Input) =>
      Math.min(...ride(ledge, 120, input).map(({ player }) => player.y))
    const bounced = highest({ ...LEDGE, bounces: true }, NO_INPUT)
    expect(bounced).toBeLessThan(highest(LEDGE, { ...NO_INPUT, jump: true }))
  })

  it("throws as high whether or not jump is let go on the way", () => {
    const ledge: Ledge = { ...LEDGE, bounces: true }
    const way = (letGo: number) => {
      let player: Player = {
        ...createPlayer(MIDDLE),
        y: ledge.y - 60,
        grounded: false,
        coyote: 0,
      }
      let top: number = LAVA_Y
      for (let step = 0; step < 60; step += 1) {
        const input = { ...NO_INPUT, jump: step < letGo }
        player = stepPlayer(player, input, world(ledge, step))
        top = Math.min(top, player.y)
      }
      return top
    }
    expect(way(20)).toBeCloseTo(way(0))
  })

  it("lets go of whoever ducks and jumps", () => {
    const all = ride({ ...LEDGE, sways: { y: 60, every: 200 } }, 30)
    let { player, terrain } = all.at(-1)!
    for (let step = 30; step < 60; step += 1) {
      const input = { ...NO_INPUT, down: true, jump: step > 32 }
      player = stepPlayer(player, input, terrain)
      terrain = world({ ...LEDGE, sways: { y: 60, every: 200 } }, step + 1)
    }
    expect(player.y).toBeGreaterThan(LEDGE.y + 60)
  })
})
