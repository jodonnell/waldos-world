import { describe, expect, it } from "vitest"
import { NO_INPUT, type Input } from "@/src/sim/input"
import {
  createPlayer,
  DASH_STEPS,
  HALF_WIDTH,
  playerBox,
  stepPlayer,
  type Player,
} from "@/src/sim/player"
import {
  CEILING_Y,
  GROUND_Y,
  LAVA_Y,
  ROOM_TO_SWIM,
  type Terrain,
} from "@/src/sim/terrain"

const FLAT: Terrain = { left: 0, right: 10_000, pits: [], platforms: [] }
const START = 1000

const hold = (...keys: (keyof Input)[]): Input => ({
  ...NO_INPUT,
  ...Object.fromEntries(keys.map((key) => [key, true])),
})

const run = (
  player: Player,
  input: Input,
  steps: number,
  terrain: Terrain = FLAT,
) => {
  let now = player
  for (let i = 0; i < steps; i += 1) now = stepPlayer(now, input, terrain)
  return now
}

/** Every step from a jump until the player lands. */
const jumpPath = (input: Input, terrain: Terrain = FLAT, held = Infinity) => {
  const path = [createPlayer(START)]
  do {
    const now = path.length > held ? { ...input, jump: false } : input
    path.push(stepPlayer(path[path.length - 1], now, terrain))
  } while (!path[path.length - 1].grounded && path.length < 1000)
  return path
}
const top = (path: Player[]) => Math.min(...path.map(({ y }) => y))

describe("running", () => {
  it("goes the way that is held, looks there, and stops when let go", () => {
    const right = run(createPlayer(START), hold("right"), 10)
    expect(right.x).toBeGreaterThan(START)
    expect(right.facing).toBe(1)
    const left = run(right, hold("left"), 20)
    expect(left.x).toBeLessThan(START)
    expect(left.facing).toBe(-1)
    expect(run(left, NO_INPUT, 10).x).toBe(left.x)
  })

  it("stays inside the walls", () => {
    expect(run(createPlayer(START), hold("left"), 1000).x).toBe(HALF_WIDTH)
  })
})

describe("jumping", () => {
  it("goes up and lands again, once for each press", () => {
    const path = jumpPath(hold("jump"))
    expect(top(path)).toBeLessThan(GROUND_Y)
    const landed = path[path.length - 1]
    expect(landed.y).toBe(GROUND_Y)
    expect(run(landed, hold("jump"), 5).grounded).toBe(true)
  })

  it("is lower when the button is let go early", () => {
    expect(top(jumpPath(hold("jump"), FLAT, 3))).toBeGreaterThan(
      top(jumpPath(hold("jump"))),
    )
  })

  it("still works just after running off an edge", () => {
    const terrain = { ...FLAT, pits: [{ left: START + 50, right: 5000 }] }
    let player = createPlayer(START)
    while (player.grounded) player = stepPlayer(player, hold("right"), terrain)
    expect(run(player, hold("right", "jump"), 1, terrain).vy).toBeLessThan(0)
  })

  it("remembers a press from just before landing", () => {
    const path = jumpPath(hold("jump"), FLAT, 10)
    const nearlyDown = path[path.length - 3]
    const pressed = stepPlayer(nearlyDown, hold("jump"), FLAT)
    expect(run(pressed, hold("jump"), 3).vy).toBeLessThan(0)
  })
})

describe("dashing", () => {
  it("is faster than running, and doesn't fall", () => {
    const path = jumpPath(hold("jump"))
    const up = path[Math.floor(path.length / 2)]
    const dashed = run(up, hold("dash"), DASH_STEPS)
    expect(dashed.y).toBe(up.y)
    expect(dashed.x - up.x).toBeGreaterThan(
      run(createPlayer(START), hold("right"), DASH_STEPS).x - START,
    )
  })

  it("works once in the air, and again after landing", () => {
    let player = run(createPlayer(START), hold("jump"), 5)
    let dashes = 0
    for (let i = 0; !player.grounded; i += 1) {
      const next = stepPlayer(player, i % 2 ? NO_INPUT : hold("dash"), FLAT)
      if (next.dashLeft > player.dashLeft) dashes += 1
      player = next
    }
    expect(dashes).toBe(1)
    player = run(player, NO_INPUT, 60)
    expect(stepPlayer(player, hold("dash"), FLAT).dashLeft).toBeGreaterThan(0)
  })
})

describe("aiming", () => {
  const aim = (...keys: (keyof Input)[]) =>
    run(createPlayer(START), hold(...keys), 1).aim

  it("goes eight ways, and forward when nothing is held", () => {
    expect(aim()).toEqual({ x: 1, y: 0 })
    expect(aim("up")).toEqual({ x: 0, y: -1 })
    expect(aim("right", "up").x).toBeCloseTo(Math.SQRT1_2)
    expect(aim("right", "up").y).toBeCloseTo(-Math.SQRT1_2)
    expect(aim("left")).toEqual({ x: -1, y: 0 })
  })

  it("stands still while locked, and can then aim down", () => {
    const locked = run(createPlayer(START), hold("lock", "left", "down"), 10)
    expect(locked.x).toBe(START)
    expect(locked.aim.x).toBeLessThan(0)
    expect(locked.aim.y).toBeGreaterThan(0)
  })

  it("ducks when down is held on the ground, and gets smaller", () => {
    const ducked = run(createPlayer(START), hold("down", "right"), 10)
    expect(ducked.ducking).toBe(true)
    expect(ducked.x).toBe(START)
    expect(ducked.aim).toEqual({ x: 1, y: 0 })
    expect(playerBox(ducked).height).toBeLessThan(
      playerBox(createPlayer(START)).height,
    )
  })
})

describe("terrain", () => {
  it("falls into a pit as far as the lava", () => {
    const terrain = {
      ...FLAT,
      pits: [{ left: START - 100, right: START + 100 }],
    }
    const player = run(createPlayer(START), NO_INPUT, 100, terrain)
    expect(player.y).toBe(LAVA_Y)
    expect(player.inLava).toBe(true)
  })

  const height = GROUND_Y - 100
  const terrain = {
    ...FLAT,
    platforms: [{ left: START - 100, right: START + 100, y: height }],
  }

  it("jumps up through a platform and lands on it", () => {
    const path = jumpPath(hold("jump"), terrain)
    expect(path[path.length - 1].y).toBe(height)
  })

  it("drops through a platform with down and jump", () => {
    const path = jumpPath(hold("jump"), terrain)
    const on = run(path[path.length - 1], NO_INPUT, 5, terrain)
    const dropped = run(on, hold("down", "jump"), 100, terrain)
    expect(dropped.y).toBe(GROUND_Y)
  })
})

describe("with the ceiling as the floor", () => {
  const TURNED: Terrain = { ...FLAT, isFlipped: true }
  const upThere = () => run(createPlayer(START), NO_INPUT, 200, TURNED)

  it("falls up, and stands there on its feet, all of it on the page", () => {
    const player = upThere()
    expect(player.grounded).toBe(true)
    expect(player.y).toBe(CEILING_Y)
    expect(playerBox(player).top).toBeGreaterThanOrEqual(CEILING_Y)
  })

  it("doesn't move as all turns over", () => {
    const before = createPlayer(START)
    const middle = (player: Player) => {
      const { top, height } = playerBox(player)
      return top + height / 2
    }
    const after = stepPlayer(before, NO_INPUT, TURNED)
    expect(Math.abs(middle(after) - middle(before))).toBeLessThan(5)
  })

  it("jumps down, and lands up there again", () => {
    const jumped = run(upThere(), hold("jump"), 10, TURNED)
    expect(jumped.y).toBeGreaterThan(CEILING_Y)
    expect(run(jumped, NO_INPUT, 200, TURNED).y).toBe(CEILING_Y)
  })

  it("still aims and runs to where one points", () => {
    const player = upThere()
    expect(run(player, hold("down"), 1, TURNED).aim.y).toBeGreaterThan(0)
    expect(run(player, hold("right"), 10, TURNED).x).toBeGreaterThan(START)
    expect(run(player, hold("up"), 1, TURNED).ducking).toBe(true)
  })

  it("stands on what is up there", () => {
    const y = GROUND_Y - 80
    const platforms = [{ left: START - 90, right: START + 90, y }]
    const terrain = { ...TURNED, platforms }
    const high = { ...upThere(), y: CEILING_Y + 200 }
    const player = run(high, NO_INPUT, 200, terrain)
    expect(player.y).toBe(CEILING_Y + 80)
  })
})

describe("where nothing pulls", () => {
  const SPACE: Terrain = { ...FLAT, pull: 0, swim: ROOM_TO_SWIM }
  const start = { ...createPlayer(START), y: 300, grounded: false }
  const shoot = (...keys: (keyof Input)[]): Input =>
    [...keys, "shoot" as const].reduce(
      (input, key) => ({ ...input, [key]: true }),
      NO_INPUT,
    )

  it("only aims with what is held, and stays where it is", () => {
    for (const key of ["left", "right", "up", "down"] as const) {
      const player = run(start, hold(key), 60, SPACE)
      expect([player.x, player.y]).toEqual([start.x, start.y])
    }
    expect(run(start, hold("up"), 1, SPACE).aim.y).toBeLessThan(0)
    expect(run(start, hold("left"), 1, SPACE).aim.x).toBeLessThan(0)
  })

  it("is pushed away from where it shoots", () => {
    expect(run(start, shoot("down"), 20, SPACE).y).toBeLessThan(start.y)
    expect(run(start, shoot("up"), 20, SPACE).y).toBeGreaterThan(start.y)
    expect(run(start, shoot("left"), 20, SPACE).x).toBeGreaterThan(start.x)
    expect(run(start, shoot("right"), 20, SPACE).x).toBeLessThan(start.x)
    const aside = run(start, shoot("down", "left"), 20, SPACE)
    expect(aside.x).toBeGreaterThan(start.x)
    expect(aside.y).toBeLessThan(start.y)
  })

  it("isn't pushed while it holds still to aim", () => {
    const player = run(start, shoot("down", "lock"), 60, SPACE)
    expect([player.x, player.y]).toEqual([start.x, start.y])
  })

  it("stops soon after one lets go", () => {
    for (const key of ["left", "down"] as const) {
      const going = run(start, shoot(key), 30, SPACE)
      const after = run(going, NO_INPUT, 60, SPACE)
      const far = Math.hypot(after.x - going.x, after.y - going.y)
      expect(far).toBeLessThan(HALF_WIDTH * 2)
    }
  })

  it("doesn't leave the page", () => {
    const { top, bottom } = ROOM_TO_SWIM
    expect(run(start, shoot("down"), 300, SPACE).y).toBe(top)
    expect(run(start, shoot("up"), 300, SPACE).y).toBe(bottom)
  })
})
