import { boxAround, type Box } from "./box"
import { randomBelow } from "./random"
import { spit, type Fire, type Weapon } from "./shots"
import { GROUND_Y } from "./terrain"

const SIZE = {
  tiger: { width: 170, height: 90 },
  dragon: { width: 230, height: 120 },
}
/** Steps for which it still feels a hit. */
export const HURT_STEPS = 7
/** After so many hits, the tiger reels. */
const NERVE = 14
const REEL_STEPS = 38
const REEL_SPEED = 7

export const TIGER_HP = 45
export const DRAGON_HP = 50
/** How much water puts the dragon out. */
const HEAT = 16

export const DRAWN_STEPS = 110
const PROWL_STEPS = 48
const REST_STEPS = 40
const POUNCE_STEPS = 46
const POUNCE_GRAVITY = 0.8
const CHARGE_SPEED = 11

const HOVER_Y = GROUND_Y - 190
/** Low enough that only ducking gets under it. */
const SWOOP_Y = GROUND_Y - 120
const SWOOP_STEPS = 75
const SPIT_EVERY = 75
const SPITS = 4
const RISE_STEPS = 60
const DOUSED_STEPS = 240
/** How far it stays from the walls. */
const MARGIN = 190

type Mood =
  | "drawn"
  | "prowl"
  | "pounce"
  | "charge"
  | "rest"
  | "reeling"
  | "rising"
  | "hover"
  | "swoop"
  | "doused"
  | "beaten"

export type Beast = Readonly<{
  kind: "tiger" | "dragon"
  mood: Mood
  /** Steps in this mood. */
  since: number
  /** What the tiger is getting ready for, so that it can be seen. */
  plan: "pounce" | "charge"
  /** The middle. */
  x: number
  y: number
  vx: number
  vy: number
  /** Where it was when this mood began. */
  from: Readonly<{ x: number; y: number }>
  facing: 1 | -1
  hp: number
  heat: number
  hurt: number
  /** Hits that it still takes before it reels. */
  nerve: number
}>

type Place = Readonly<{ x: number; y: number }>
type Arena = Readonly<{ left: number; right: number }>

const standingY = (kind: Beast["kind"]) => GROUND_Y - SIZE[kind].height / 2

export const createTiger = (x: number): Beast => {
  const y = standingY("tiger")
  return {
    kind: "tiger",
    mood: "drawn",
    since: 0,
    plan: "pounce",
    x,
    y,
    vx: 0,
    vy: 0,
    from: { x, y },
    facing: -1,
    hp: TIGER_HP,
    heat: 0,
    hurt: 0,
    nerve: NERVE,
  }
}

export const createDragon = (x: number, facing: 1 | -1 = -1): Beast => ({
  ...createTiger(x),
  kind: "dragon",
  y: standingY("dragon"),
  facing,
  hp: DRAGON_HP,
  heat: HEAT,
})

export const beastBox = ({ kind, x, y }: Beast): Box =>
  boxAround(x, y, SIZE[kind].width, SIZE[kind].height)

/** Where touching it hurts: a little less than all of it. */
export const biteBox = ({ kind, x, y }: Beast): Box =>
  boxAround(x, y, SIZE[kind].width * 0.75, SIZE[kind].height * 0.8)

export const isDangerous = ({ mood }: Beast): boolean =>
  !["drawn", "reeling", "doused", "rising", "beaten"].includes(mood)

const turn = (beast: Beast, mood: Mood): Beast => ({
  ...beast,
  mood,
  since: 0,
  vx: 0,
  vy: 0,
  from: { x: beast.x, y: beast.y },
})

export const hitBeast = (beast: Beast, kind: Weapon): Beast => {
  if (beast.mood === "drawn" || beast.mood === "beaten") return beast
  if (beast.kind === "dragon" && beast.mood !== "doused") {
    if (kind === "bullet" || beast.mood === "rising") return beast
    const wet = { ...beast, heat: beast.heat - 1, hurt: HURT_STEPS }
    return wet.heat > 0 ? wet : turn(wet, "doused")
  }
  const hp = beast.hp - 1
  const nerve = Math.max(0, beast.nerve - 1)
  const hit = { ...beast, hp, nerve, hurt: HURT_STEPS }
  if (hp > 0) {
    // In the air it can't, so it does when it has landed and is hit again.
    const reels =
      beast.kind === "tiger" && nerve === 0 && beast.mood !== "pounce"
    return reels
      ? {
          ...turn({ ...hit, nerve: NERVE }, "reeling"),
          vx: -beast.facing * REEL_SPEED,
        }
      : hit
  }
  if (beast.kind === "tiger") return createDragon(beast.x, beast.facing)
  return turn(hit, "beaten")
}

const mix = (from: number, to: number, part: number) =>
  from + (to - from) * Math.min(1, part)

/** Slow at both ends. */
const ease = (part: number) => part * part * (3 - 2 * part)

export const stepBeast = (
  before: Beast,
  player: Place,
  arena: Arena,
  random: number,
): { beast: Beast; fires: Fire[]; random: number } => {
  const beast: Beast = {
    ...before,
    since: before.since + 1,
    hurt: Math.max(0, before.hurt - 1),
  }
  const { since } = beast
  const same = (next: Beast, fires: Fire[] = []) => ({
    beast: next,
    fires,
    random,
  })
  const towards = player.x < beast.x ? -1 : 1
  const half = SIZE[beast.kind].width / 2
  const inside = (x: number) =>
    Math.max(arena.left + half + 1, Math.min(arena.right - half - 1, x))

  switch (beast.mood) {
    case "drawn":
      if (since < DRAWN_STEPS) return same(beast)
      return same(turn(beast, beast.kind === "tiger" ? "prowl" : "rising"))

    case "prowl": {
      if (since === 1) {
        const drawn = randomBelow(random, 2)
        const plan = drawn.value === 0 ? "pounce" : "charge"
        return {
          beast: { ...beast, plan, facing: towards },
          fires: [],
          random: drawn.random,
        }
      }
      if (since < PROWL_STEPS) return same({ ...beast, facing: towards })
      const ready = turn(beast, beast.plan)
      if (beast.plan === "charge") {
        return same({ ...ready, vx: beast.facing * CHARGE_SPEED })
      }
      return same({
        ...ready,
        vx: (inside(player.x) - beast.x) / POUNCE_STEPS,
        vy: (-POUNCE_GRAVITY * POUNCE_STEPS) / 2,
      })
    }

    case "pounce": {
      const vy = beast.vy + POUNCE_GRAVITY
      const y = Math.min(standingY("tiger"), beast.y + vy)
      const next = { ...beast, x: inside(beast.x + beast.vx), y, vy }
      return same(y === standingY("tiger") ? turn(next, "rest") : next)
    }

    case "charge": {
      const to = beast.x + beast.vx
      const x = inside(to)
      return same(x === to ? { ...beast, x } : turn({ ...beast, x }, "rest"))
    }

    case "reeling": {
      const next = {
        ...beast,
        x: inside(beast.x + beast.vx),
        vx: beast.vx * 0.88,
      }
      return same(since < REEL_STEPS ? next : turn(next, "prowl"))
    }

    case "rest":
      return same(since < REST_STEPS ? beast : turn(beast, "prowl"))

    case "rising": {
      const home =
        player.x > (arena.left + arena.right) / 2
          ? arena.left + MARGIN
          : arena.right - MARGIN
      const part = ease(Math.min(1, since / RISE_STEPS))
      const next: Beast = {
        ...beast,
        x: mix(beast.from.x, home, part),
        y: mix(beast.from.y, HOVER_Y, part),
        facing: towards,
      }
      if (since < RISE_STEPS) return same(next)
      return same(turn({ ...next, heat: HEAT }, "hover"))
    }

    case "hover": {
      const y = HOVER_Y + Math.sin(since / 25) * 40
      const next: Beast = { ...beast, y, facing: towards }
      if (since % SPIT_EVERY !== 0) return same(next)
      const spits = since / SPIT_EVERY
      if (spits > SPITS) return same(turn(next, "swoop"))
      const mouth = { x: beast.x + towards * half * 0.8, y: y - 20 }
      const chest = { x: player.x, y: player.y - 40 }
      const kind = spits % 2 === 0 ? "ground" : "ball"
      return same(next, [spit(kind, mouth, chest)])
    }

    case "swoop": {
      const part = Math.min(1, since / SWOOP_STEPS)
      const to = arena.left + arena.right - beast.from.x
      const next: Beast = {
        ...beast,
        x: mix(beast.from.x, to, ease(part)),
        y: mix(beast.from.y, SWOOP_Y, Math.sin(part * Math.PI) * 1.4),
        facing: to < beast.from.x ? -1 : 1,
      }
      return same(part < 1 ? next : turn(next, "hover"))
    }

    case "doused": {
      const y = Math.min(standingY("dragon"), beast.y + since * 0.8)
      const next = { ...beast, y }
      return same(since < DOUSED_STEPS ? next : turn(next, "rising"))
    }

    case "beaten":
      return same({
        ...beast,
        y: Math.min(standingY("dragon"), beast.y + since * 0.8),
      })
  }
}
