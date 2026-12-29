import { Container, Sprite } from "pixi.js"
import { INHALE_STEPS, type Beast } from "@/src/sim/beast"
import { grown, sizeOf, type Seen } from "@/src/sim/evolve"
import type { Goon } from "@/src/sim/goon"
import { GROUND_Y } from "@/src/sim/terrain"
import { lot } from "./artists"
import { popOf, skeletonOf, type Drawings } from "./drawings"

type Foe = Goon | Beast
type Kind = Goon["kind"] | "dragon"
type Limb = Readonly<{ turn?: number; long?: number; x?: number; y?: number }>
/** How it holds itself, for one that looks to the right. */
type Pose = Readonly<{
  lift?: number
  squash?: number
  turn?: number
  parts?: Readonly<Record<string, Limb>>
}>

const RED = 0xff8f80
/** Up to this much of its first change it is still Waldo's own. */
export const WALDOS = 0.5
/** How often it changes hands for each time that it gets stronger. */
const HANDS = 1.4
const SMALL = ["hopper", "thrower", "strong", "bird"]
const isGoon = (foe: Foe): foe is Goon => SMALL.includes(foe.kind)

/** How often it has changed hands. Two of a kind don't do it at the same time. */
export const turnsOf = (name: string, foe: Foe, seen: Seen): number => {
  if (foe.kind === "tiger" || foe.mood === "drawn") return 0
  const much = grown(seen, foe.kind)
  if (much < WALDOS) return 0
  return 1 + Math.floor((much - WALDOS) * HANDS + lot(name))
}

const hopper = ({ y, mood, since, vy }: Goon, time: number): Pose => {
  if (y < GROUND_Y) {
    const wave = Math.sin(time * 0.7) * 0.2
    return {
      lift: -8,
      squash: 1.08,
      turn: vy * 0.018,
      parts: {
        legBack: { long: 1.35, turn: 0.15 },
        legFront: { long: 1.35, turn: -0.15 },
        armBack: { turn: 0.7 + wave },
        armFront: { turn: -0.7 - wave },
      },
    }
  }
  const down = mood === "ready" ? Math.min(1, since / 8) : 0
  return {
    squash: 1 - down * 0.24 + Math.sin(time * 0.3) * 0.02,
    parts: {
      armBack: { turn: -down * 0.7 + Math.sin(time * 0.2) * 0.12 },
      armFront: { turn: down * 0.7 - Math.sin(time * 0.2) * 0.12 },
    },
  }
}

const thrower = ({ mood, since }: Goon, time: number): Pose => {
  if (mood === "act") {
    const run = Math.sin(time * 0.7)
    return {
      turn: 0.12,
      lift: -Math.abs(run) * 5,
      parts: {
        legBack: { turn: run * 0.7 },
        legFront: { turn: -run * 0.7 },
        armBack: { turn: 0.6 + run * 0.3 },
        armFront: { turn: -0.9 - run * 0.3 },
      },
    }
  }
  if (mood === "ready") {
    const wound = Math.min(1, since / 24)
    return {
      turn: -0.12 * wound,
      parts: {
        armFront: { turn: -1.5 * wound },
        armBack: { turn: -0.3 * wound },
      },
    }
  }
  const thrown = Math.max(0, 1 - since / 14)
  return {
    turn: 0.18 * thrown,
    squash: 1 + Math.sin(time * 0.15) * 0.02,
    parts: {
      armFront: { turn: 0.9 * thrown + Math.sin(time * 0.15) * 0.08 },
    },
  }
}

const strong = ({ y, mood, since }: Goon, time: number): Pose => {
  if (mood === "rest") {
    const step = Math.sin(time * 0.28)
    return {
      turn: step * 0.035,
      parts: {
        legBack: { turn: step * 0.3, y: -Math.max(0, step) * 5 },
        legFront: { turn: -step * 0.3, y: -Math.max(0, -step) * 5 },
        armBack: { turn: step * 0.12 },
        armFront: { turn: step * 0.12 },
        head: { turn: -step * 0.05 },
      },
    }
  }
  if (mood === "ready") {
    const down = Math.min(1, since / 14)
    const shiver = Math.sin(time * 2) * 0.03 * down
    return {
      squash: 1 - 0.14 * down,
      parts: {
        armBack: { turn: -0.25 * down + shiver },
        armFront: { turn: 0.25 * down + shiver },
        head: { y: 4 * down },
      },
    }
  }
  if (y < GROUND_Y) {
    return {
      squash: 1.05,
      parts: {
        armBack: { turn: 0.25 },
        armFront: { turn: -0.25 },
        legBack: { turn: 0.25 },
        legFront: { turn: -0.25 },
      },
    }
  }
  // Its fists are in the ground.
  return {
    squash: 0.86 + Math.min(1, since / 40) * 0.06,
    parts: {
      armBack: { turn: -1.9 },
      armFront: { turn: 1.9 },
      head: { y: 6, turn: Math.sin(time * 0.2) * 0.05 },
    },
  }
}

const bird = ({ mood, since }: Goon, time: number): Pose => {
  if (mood === "act") {
    const flap = Math.sin(time * 0.3) * 0.12
    return {
      turn: 0.75 * Math.cos(Math.min(1, since / 62) * Math.PI),
      parts: {
        wingNear: { turn: -0.3 + flap },
        wingFar: { turn: -0.4 + flap },
      },
    }
  }
  const flap = Math.sin(time * (mood === "ready" ? 1.1 : 0.55))
  return {
    lift: -flap * 3,
    turn: mood === "ready" ? -0.25 : 0,
    parts: {
      wingNear: { turn: 0.35 + flap * 0.75 },
      wingFar: { turn: 0.25 + flap * 0.7 },
    },
  }
}

const dragon = ({ mood, vy, since }: Beast, time: number): Pose => {
  const flicker = {
    long: 1 + Math.sin(time * 0.9) * 0.09,
    turn: Math.sin(time * 0.5) * 0.03,
  }
  const still = {
    tail: { turn: Math.sin(time * 0.12) * 0.12 },
    head: { turn: Math.sin(time * 0.08) * 0.04 },
    fire: flicker,
  }
  if (mood === "doused" || mood === "beaten") {
    return {
      squash: 0.82,
      parts: {
        fire: { long: 0 },
        head: { turn: 0.3, y: 8 },
        wingNear: { turn: -0.7 },
        wingFar: { turn: -0.6 },
        tail: { turn: -0.35 },
      },
    }
  }
  const wings = (flap: number) => ({
    wingNear: { turn: flap * 0.6, long: 1 + flap * 0.12 },
    wingFar: { turn: flap * 0.55, long: 1 + flap * 0.12 },
  })
  if (mood === "inhale") {
    // It swells, and rears back further and further.
    const full = Math.min(1, since / INHALE_STEPS)
    const shiver = Math.sin(time * 2) * 0.03 * full
    return {
      lift: -8 * full,
      squash: 1 + full * 0.12,
      turn: -0.24 * full + shiver,
      parts: {
        ...still,
        ...wings(0.4 + full * 0.8),
        head: { turn: -0.3 * full + shiver, x: -12 * full },
        fire: { long: 1 + full * 0.8 },
      },
    }
  }
  if (mood === "breathe") {
    const shake = Math.sin(time * 2.4)
    return {
      turn: 0.04 + shake * 0.012,
      parts: {
        ...still,
        ...wings(Math.sin(time * 0.8) * 0.8),
        head: { turn: shake * 0.03, x: 4 },
        fire: { long: 1.7 + shake * 0.15 },
        legBack: { turn: 0.5 },
        legFront: { turn: 0.5 },
      },
    }
  }
  if (["hover", "swoop", "rising"].includes(mood)) {
    const flap = Math.sin(time * (mood === "swoop" ? 0.25 : 0.42))
    return {
      lift: -flap * 5,
      turn: Math.max(-0.3, Math.min(0.3, vy * 0.03)),
      parts: {
        ...still,
        ...wings(flap),
        legBack: { turn: 0.5 + flap * 0.08 },
        legFront: { turn: 0.45 - flap * 0.08 },
      },
    }
  }
  if (mood === "reeling" || mood === "dizzy") {
    return {
      turn: Math.sin(time * 0.3) * 0.1,
      parts: { ...still, head: { turn: Math.sin(time * 0.35) * 0.3 } },
    }
  }
  const run = Math.sin(time * 0.42)
  const isFast = mood === "charge" || mood === "pounce"
  return {
    squash: 1 + Math.sin(time * 0.2) * 0.015,
    lift: isFast ? -Math.abs(run) * 6 : 0,
    parts: {
      ...still,
      ...(mood === "prowl" ? { head: { turn: 0.18, y: 5 } } : {}),
      legBack: { turn: isFast ? run * 0.6 : 0 },
      legFront: { turn: isFast ? -run * 0.6 : 0 },
      wingNear: { turn: Math.sin(time * 0.1) * 0.08 },
      wingFar: { turn: Math.sin(time * 0.1) * 0.08 },
    },
  }
}

const poseOf = (foe: Foe, time: number): Pose => {
  if (!isGoon(foe)) return dragon(foe, time)
  return { hopper, thrower, strong, bird }[foe.kind](foe, time)
}

/** All of the bad guys that the kids have drawn, each by whoever happened to. */
export const createCreatures = (drawings: Drawings) => {
  const view = new Container()
  const all = new Map<string, ReturnType<typeof build>>()
  let shown = new Set<string>()

  const build = (kind: Kind) => {
    const { at, scale, joints } = skeletonOf(kind)
    const outer = new Container()
    const rig = new Container()
    const parts = Object.entries(joints).map(([part, [x, y]]) => {
      const holder = new Container()
      const sprite = new Sprite()
      holder.addChild(sprite)
      const home = { x: (x - at[0]) * scale, y: (y - at[1]) * scale }
      return { part, holder, sprite, home }
    })
    rig.addChild(...parts.map(({ holder }) => holder))
    outer.addChild(rig)
    view.addChild(outer)
    return { outer, rig, parts, look: "", since: 0 }
  }

  const show = (
    name: string,
    foe: Foe,
    at: Readonly<{ x: number; y: number }>,
    time: number,
    turns: number,
    pose: Pose = poseOf(foe, time),
  ) => {
    const kind = foe.kind as Kind
    const made = all.get(name) ?? build(kind)
    all.set(name, made)
    shown.add(name)
    const kid = drawings.artistOf(name, turns)
    const look = drawings.lookOf(kid)
    if (made.look !== look) {
      made.look = look
      made.since = time
      for (const { part, sprite } of made.parts) {
        drawings.dress(sprite, kid, kind, part)
      }
    }
    const { lift = 0, squash = 1, turn = 0, parts = {} } = pose
    const { outer, rig } = made
    const pop = popOf(time - made.since)
    const size = isGoon(foe) ? sizeOf(foe.form) : 1
    outer.position.set(at.x, at.y)
    outer.scale.set(foe.facing * size * pop, size * pop)
    // What is heavy isn't thrown back as much.
    const lean = kind === "strong" || kind === "dragon" ? 0.012 : 0.05
    rig.position.y = lift
    rig.rotation = turn - lean * foe.hurt
    // It keeps its size, however flat it is.
    rig.scale.set(1 / Math.sqrt(squash), squash)
    rig.tint = foe.hurt > 3 ? RED : 0xffffff
    for (const { part, holder, home } of made.parts) {
      const { turn = 0, long = 1, x = 0, y = 0 } = parts[part] ?? {}
      holder.position.set(home.x + x, home.y + y)
      holder.rotation = turn
      holder.scale.y = long
    }
    return made
  }

  return {
    view,
    show,
    /** One that flies off, turning around its middle. */
    toss(
      name: string,
      goon: Goon,
      at: Readonly<{ x: number; y: number; middle: number; turn: number }>,
      time: number,
      turns: number,
    ) {
      const { x, y, middle, turn } = at
      const swing = Math.sin(time * 0.8)
      const limbs = Object.keys(skeletonOf(goon.kind).joints)
        .filter((part) => part !== "body" && part !== "head")
        .map((part, index) => [part, { turn: index % 2 ? swing : -swing }])
      const pose = { parts: Object.fromEntries(limbs) }
      const { outer } = show(name, goon, { x, y }, time, turns, pose)
      outer.position.set(
        x - Math.sin(turn) * -middle,
        y + Math.cos(turn) * middle,
      )
      outer.rotation = turn
    },
    /** Takes away those that weren't shown since the last time. */
    sweep() {
      for (const [name, { outer }] of all) {
        if (shown.has(name)) continue
        outer.destroy({ children: true })
        all.delete(name)
      }
      shown = new Set()
    },
  }
}
