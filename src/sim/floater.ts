import type { Goon } from "./goon"
import { powerOf } from "./evolve"
import { hurl, type Fire } from "./shots"

/* What the bad guys do where nothing pulls them down: they float along with whoever is there. */

/** Then it has had enough, and stays behind. */
const STAY = 11 * 60
/** How well they keep up with whoever goes up. */
const KEEP_UP = 0.88

const BIRD = { rest: 70, ready: 30, dash: 48, speed: 12 }
const HOP = { rest: 42, ready: 16, act: 46, speed: 8 }
const THROW = { rest: 62, ready: 32, apart: 0.3, speed: 6.5 }
const STRONG = { rest: 80, ready: 42, act: 50, speed: 11 }
const JELLY = { every: 74, push: 6.2, stings: 2 }

type Place = Readonly<{ x: number; y: number }>
type Who = Place & Readonly<{ vy: number }>

const toward = (from: Place, to: Place, speed: number) => {
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return {
    vx: ((to.x - from.x) / long) * speed,
    vy: ((to.y - from.y) / long) * speed,
  }
}
/** Goes to a place as if on a rubber band. */
const drawn = (goon: Goon, to: Place, strength = 0.0035): Goon => ({
  ...goon,
  vx: (goon.vx + (to.x - goon.x) * strength) * 0.94,
  vy: (goon.vy + (to.y - goon.y) * strength) * 0.94,
})
const slower = (goon: Goon, by: number): Goon => ({
  ...goon,
  vx: goon.vx * by,
  vy: goon.vy * by,
})
const turn = (goon: Goon, mood: Goon["mood"]): Goon => ({
  ...goon,
  mood,
  since: 0,
})

const act = (goon: Goon, player: Who): { goon: Goon; fires: Fire[] } => {
  const only = (next: Goon) => ({ goon: next, fires: [] as Fire[] })
  const { mood, since, kind, min, max } = goon
  const power = powerOf(goon.form)
  const middle = (min + max) / 2
  const chest = { x: player.x, y: player.y - 40 }
  const side = goon.x < player.x ? -1 : 1
  switch (kind) {
    case "bird": {
      if (mood === "rest") {
        if (since >= BIRD.rest) return only(turn(goon, "ready"))
        const y = player.y - 210 + Math.sin(since / 9) * 26
        return only(drawn(goon, { x: player.x + side * 330, y }))
      }
      if (mood === "ready") {
        if (since < BIRD.ready) return only(slower(goon, 0.85))
        const dash = toward(goon, chest, BIRD.speed)
        return only({ ...turn(goon, "act"), ...dash })
      }
      return only(since < BIRD.dash ? goon : turn(goon, "rest"))
    }
    case "hopper": {
      if (mood === "rest") {
        return only(since < HOP.rest ? slower(goon, 0.95) : turn(goon, "ready"))
      }
      if (mood === "ready") {
        if (since < HOP.ready) return only(slower(goon, 0.8))
        const jump = toward(goon, chest, HOP.speed)
        return only({ ...turn(goon, "act"), ...jump })
      }
      return only(since < HOP.act ? slower(goon, 0.985) : turn(goon, "rest"))
    }
    case "thrower": {
      const far = player.x > middle ? min + 90 : max - 90
      const next = drawn(goon, { x: far, y: player.y - 250 }, 0.0025)
      if (mood !== "ready") {
        return only(since < THROW.rest ? next : turn(next, "ready"))
      }
      if (since < THROW.ready) return only(next)
      const hand = { x: goon.x, y: goon.y - 50 }
      const many = 1 + Math.min(2, power)
      const fires = Array.from({ length: many }, (_, index) =>
        hurl(hand, chest, THROW.speed, (index - (many - 1) / 2) * THROW.apart),
      )
      return { goon: turn(next, "rest"), fires }
    }
    case "strong": {
      if (mood === "rest") {
        if (since >= STRONG.rest) return only(turn(goon, "ready"))
        return only(drawn(goon, { x: player.x, y: player.y - 300 }, 0.002))
      }
      if (mood === "ready") {
        if (since < STRONG.ready) return only(slower(goon, 0.9))
        const charge = toward(goon, chest, STRONG.speed)
        return only({ ...turn(goon, "act"), ...charge })
      }
      return only(since < STRONG.act ? goon : turn(goon, "rest"))
    }
    case "jelly": {
      const next = slower(goon, 0.965)
      if (since < JELLY.every) return only(next)
      // It goes on in pushes, and not quite to where it wants to.
      const aside = { x: chest.x + side * 60, y: chest.y - 60 }
      const push = toward(goon, aside, JELLY.push)
      const fires =
        power < JELLY.stings
          ? []
          : [-1, 1].map((way) => hurl(goon, chest, 4.5, way * 0.5))
      return { goon: { ...turn(next, "rest"), ...push }, fires }
    }
  }
}

export const stepFloater = (
  before: Goon,
  player: Who,
): { goon: Goon; fires: Fire[] } => {
  const age = before.age + 1
  const goon: Goon = {
    ...before,
    age,
    since: before.since + 1,
    hurt: Math.max(0, before.hurt - 1),
    facing: player.x < before.x ? -1 : 1,
  }
  const isTired = age > STAY
  const { goon: next, fires } = isTired
    ? { goon: slower(goon, 0.97), fires: [] }
    : act(goon, player)
  // Only up: as everything falls again, they are left where they are.
  const along = isTired ? 0 : Math.min(0, player.vy) * KEEP_UP
  const x = next.x + next.vx
  const isAtWall = x < next.min || x > next.max
  return {
    goon: {
      ...next,
      x: Math.max(next.min, Math.min(next.max, x)),
      y: next.y + next.vy + along,
      vx: isAtWall ? -next.vx : next.vx,
    },
    fires,
  }
}
