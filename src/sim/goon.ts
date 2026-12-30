import { boxAround, type Box } from "./box"
import { powerOf, sizeOf } from "./evolve"
import { stepFloater } from "./floater"
import { spit, throwAt, type Fire } from "./shots"
import { GROUND_Y } from "./terrain"

/** It does something when somebody is this near. */
const SIGHT = 640
const HURT_STEPS = 7
const GRAVITY = 0.7

type Kind = "hopper" | "thrower" | "strong" | "bird" | "jelly"

const KINDS: Readonly<
  Record<Kind, { hp: number; knock: number; width: number; height: number }>
> = {
  hopper: { hp: 4, knock: 10, width: 42, height: 56 },
  thrower: { hp: 4, knock: 10, width: 42, height: 56 },
  strong: { hp: 18, knock: 2, width: 84, height: 100 },
  bird: { hp: 3, knock: 14, width: 54, height: 38 },
  jelly: { hp: 6, knock: 8, width: 70, height: 84 },
}

const HOP = { rest: 16, ready: 14, up: 10.5, along: 5.5 }
const THROW = {
  rest: 50,
  ready: 30,
  flight: 48,
  afraid: 190,
  run: 4.2,
  apart: 130,
}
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
  /** The height that it stands at, if that isn't the ground. */
  floor: number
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
  /** How often it has changed already, which makes it stronger. */
  form: number
  /** How often it has done the same again at once. */
  again: number
  /** Nothing pulls it down, and for how many steps that is so. */
  floats: boolean
  age: number
}>

export const createGoon = (
  place: Readonly<{
    kind: Kind
    x: number
    min: number
    max: number
    floor?: number
  }>,
  form = 0,
): Goon => ({
  ...place,
  floor: place.floor ?? GROUND_Y,
  y: place.kind === "bird" ? BIRD.high : (place.floor ?? GROUND_Y),
  vx: 0,
  vy: 0,
  hp: KINDS[place.kind].hp + powerOf(form),
  mood: "rest",
  since: 0,
  from: place.x,
  to: place.x,
  hurt: 0,
  facing: -1,
  form,
  again: 0,
  floats: false,
  age: 0,
})

/** Changes while it lives. */
export const evolve = (goon: Goon, form: number): Goon => ({
  ...goon,
  form,
  hp: goon.hp + powerOf(form) - powerOf(goon.form),
})

export const goonBox = ({ kind, x, y, form }: Goon): Box => {
  const size = sizeOf(form)
  const [width, height] = [KINDS[kind].width * size, KINDS[kind].height * size]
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
    y: Math.min(goon.floor, goon.y + vy),
  }
}

/** The ground shakes both ways from where it lands, but nothing else does. */
const shake = ({ x, y }: Goon): Fire[] =>
  y < GROUND_Y
    ? []
    : [-1, 1].map((way) => spit("wave", { x, y }, { x: x + way, y }))

export const stepGoon = (
  before: Goon,
  player: Readonly<{ x: number; y: number; vy: number }>,
): { goon: Goon; fires: Fire[] } => {
  if (before.floats) return stepFloater(before, player)
  const only = (goon: Goon) => ({ goon, fires: [] as Fire[] })
  const away = Math.abs(player.x - before.x)
  const isUp = before.y < before.floor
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
  const power = powerOf(goon.form)

  switch (goon.kind) {
    case "hopper": {
      if (mood === "rest") {
        const rest = power > 0 ? HOP.rest / 2 : HOP.rest
        return only(since < rest ? goon : turn(goon, "ready"))
      }
      if (mood === "ready") {
        return only(
          since < HOP.ready
            ? goon
            : { ...turn(goon, "act"), vx: side * HOP.along, vy: -HOP.up },
        )
      }
      const next = fly(goon)
      if (next.y === goon.floor) {
        return { goon: turn(next, "rest"), fires: power > 1 ? shake(next) : [] }
      }
      const isHighest = goon.vy < 0 && next.vy >= 0
      if (power < 3 || !isHighest) return only(next)
      const mouth = { x: next.x, y: next.y - 30 }
      const fire = throwAt(mouth, { x: player.x, y: GROUND_Y }, THROW.flight)
      return { goon: next, fires: [fire] }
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
        // Between two of them there is room enough to stand.
        fires: Array.from({ length: 1 + power }, (_, index) => {
          const x = player.x + (index - power / 2) * THROW.apart
          return throwAt(hand, { x, y: GROUND_Y }, THROW.flight)
        }),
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
      if (goon.y === goon.floor && since > 1) {
        if (goon.again < Math.min(2, power)) {
          return only({ ...turn(goon, "ready"), again: goon.again + 1 })
        }
        if (since < SLAM.stuck) return only(goon)
        return only({ ...turn(goon, "rest"), again: 0 })
      }
      const next = fly(goon)
      if (next.y < goon.floor) return only(next)
      return {
        goon: { ...next, since: 1, vx: 0, vy: 0 },
        fires: shake(next),
      }
    }

    case "bird": {
      if (mood === "act") {
        const part = since / BIRD.dive
        if (part >= 1) {
          const isAgain = power > 1 && goon.again === 0
          return only({
            ...turn(goon, isAgain ? "ready" : "rest"),
            y: BIRD.high,
            again: isAgain ? 1 : 0,
          })
        }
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
      if (since >= BIRD.wait) return only(turn(goon, "ready"))
      const ahead = player.x - side * 170
      const next = {
        ...goon,
        x: inside(goon, goon.x + (ahead - goon.x) * 0.03),
        y: BIRD.high + Math.sin(since / 9) * 12,
      }
      const drops = [30, 55].slice(0, power > 2 ? 2 : power)
      if (!drops.includes(since)) return only(next)
      const fire = throwAt(next, { x: player.x, y: GROUND_Y }, THROW.flight)
      return { goon: next, fires: [fire] }
    }

    // On the ground it can't do anything.
    case "jelly":
      return only(goon)
  }
}
