import { boxAround, type Box } from "./box"
import { spit, throwAt, type Fire } from "./shots"
import { GROUND_Y } from "./terrain"

/** It does something when somebody is this near. */
const SIGHT = 640
const HURT_STEPS = 7
const GRAVITY = 0.7

type Kind = "hopper" | "thrower" | "strong" | "bird"

const KINDS: Readonly<
  Record<Kind, { hp: number; knock: number; width: number; height: number }>
> = {
  hopper: { hp: 4, knock: 10, width: 42, height: 56 },
  thrower: { hp: 4, knock: 10, width: 42, height: 56 },
  strong: { hp: 18, knock: 2, width: 84, height: 100 },
  bird: { hp: 3, knock: 14, width: 54, height: 38 },
}

const HOP = { rest: 16, ready: 14, up: 10.5, along: 5.5 }
const THROW = { rest: 50, ready: 30, flight: 48, afraid: 190, run: 4.2 }
const SLAM = { walk: 45, ready: 34, up: 15, stuck: 50, speed: 1.8 }
const BIRD = { high: GROUND_Y - 270, wait: 85, ready: 26, dive: 62 }

export type Goon = Readonly<{
  kind: Kind
  /** The middle of the feet. */
  x: number
  y: number
  vx: number
  vy: number
  min: number
  max: number
  hp: number
  mood: "rest" | "ready" | "act"
  /** Steps in this mood. */
  since: number
  /** Where a dive began, and where it is aimed. */
  from: number
  to: number
  /** Steps for which it still feels that it was hit. */
  hurt: number
  facing: 1 | -1
}>

export const createGoon = (
  place: Readonly<{ kind: Kind; x: number; min: number; max: number }>,
): Goon => ({
  ...place,
  y: place.kind === "bird" ? BIRD.high : GROUND_Y,
  vx: 0,
  vy: 0,
  hp: KINDS[place.kind].hp,
  mood: "rest",
  since: 0,
  from: place.x,
  to: place.x,
  hurt: 0,
  facing: -1,
})

export const goonBox = ({ kind, x, y }: Goon): Box => {
  const { width, height } = KINDS[kind]
  return boxAround(x, y - height / 2, width, height)
}

const inside = ({ min, max }: Goon, x: number) =>
  Math.max(min, Math.min(max, x))

/** A shot that flies by `vx` knocks it that way. */
export const hitGoon = (goon: Goon, vx: number): Goon => ({
  ...goon,
  hp: goon.hp - 1,
  hurt: HURT_STEPS,
  x: inside(goon, goon.x + Math.sign(Math.round(vx)) * KINDS[goon.kind].knock),
})

const turn = (goon: Goon, mood: Goon["mood"]): Goon => ({
  ...goon,
  mood,
  since: 0,
  vx: 0,
  vy: 0,
})

/** Goes on through the air. It has landed if it is on the ground. */
const fly = (goon: Goon): Goon => {
  const vy = goon.vy + GRAVITY
  return {
    ...goon,
    vy,
    x: inside(goon, goon.x + goon.vx),
    y: Math.min(GROUND_Y, goon.y + vy),
  }
}

export const stepGoon = (
  before: Goon,
  player: Readonly<{ x: number; y: number }>,
): { goon: Goon; fires: Fire[] } => {
  const only = (goon: Goon) => ({ goon, fires: [] as Fire[] })
  const away = Math.abs(player.x - before.x)
  const isUp = before.y < GROUND_Y
  if (away > SIGHT && !isUp) return only({ ...before, hurt: 0 })
  if (before.kind === "bird" && away > SIGHT) return only(before)

  const hurt = Math.max(0, before.hurt - 1)
  // Whoever stands there and is small enough stops for it.
  if (before.hurt > 0 && !isUp && before.kind !== "strong") {
    return only({ ...before, hurt })
  }
  const side = player.x < before.x ? -1 : 1
  const goon: Goon = {
    ...before,
    hurt,
    since: before.since + 1,
    facing: before.mood === "act" ? before.facing : side,
  }
  const { since, mood } = goon

  switch (goon.kind) {
    case "hopper": {
      if (mood === "rest") {
        return only(since < HOP.rest ? goon : turn(goon, "ready"))
      }
      if (mood === "ready") {
        return only(
          since < HOP.ready
            ? goon
            : { ...turn(goon, "act"), vx: side * HOP.along, vy: -HOP.up },
        )
      }
      const next = fly(goon)
      return only(next.y === GROUND_Y ? turn(next, "rest") : next)
    }

    case "thrower": {
      if (away < THROW.afraid) {
        const x = inside(goon, goon.x - side * THROW.run)
        // It looks where it runs, and in a corner it can only throw.
        if (x !== goon.x) {
          return only({ ...goon, x, mood: "act", facing: side < 0 ? 1 : -1 })
        }
      }
      if (mood === "act") return only(turn(goon, "ready"))
      if (mood === "rest") {
        return only(since < THROW.rest ? goon : turn(goon, "ready"))
      }
      if (since < THROW.ready) return only(goon)
      const hand = { x: goon.x, y: goon.y - 66 }
      return {
        goon: turn(goon, "rest"),
        fires: [throwAt(hand, { x: player.x, y: GROUND_Y }, THROW.flight)],
      }
    }

    case "strong": {
      if (mood === "rest") {
        const x = inside(goon, goon.x + side * SLAM.speed)
        return only(since < SLAM.walk ? { ...goon, x } : turn(goon, "ready"))
      }
      if (mood === "ready") {
        if (since < SLAM.ready) return only(goon)
        const flight = (2 * SLAM.up) / GRAVITY
        const vx = Math.max(-9, Math.min(9, (player.x - goon.x) / flight))
        return only({ ...turn(goon, "act"), vx, vy: -SLAM.up })
      }
      if (goon.y === GROUND_Y && since > 1) {
        return only(since < SLAM.stuck ? goon : turn(goon, "rest"))
      }
      const next = fly(goon)
      if (next.y < GROUND_Y) return only(next)
      return {
        goon: { ...next, since: 1, vx: 0, vy: 0 },
        fires: ([-1, 1] as const).map((way) =>
          spit("wave", next, { x: next.x + way, y: GROUND_Y }),
        ),
      }
    }

    case "bird": {
      if (mood === "act") {
        const part = since / BIRD.dive
        if (part >= 1) return only({ ...turn(goon, "rest"), y: BIRD.high })
        const low = GROUND_Y - 30
        return only({
          ...goon,
          x: inside(goon, goon.from + (goon.to - goon.from) * part),
          y: BIRD.high + (low - BIRD.high) * Math.sin(part * Math.PI),
        })
      }
      if (mood === "ready") {
        if (since < BIRD.ready) return only(goon)
        // It goes through where the player is now, and on to the other side.
        const to = goon.x + (player.x - goon.x) * 2
        return only({ ...turn(goon, "act"), from: goon.x, to })
      }
      const ahead = player.x - side * 170
      return only(
        since < BIRD.wait
          ? {
              ...goon,
              x: inside(goon, goon.x + (ahead - goon.x) * 0.03),
              y: BIRD.high + Math.sin(since / 9) * 12,
            }
          : turn(goon, "ready"),
      )
    }
  }
}
