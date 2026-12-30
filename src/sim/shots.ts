import { boxAround, type Box } from "./box"
import { GROUND_Y, LAVA_Y } from "./terrain"

const SPEED = 20
const LIFE = 85
const SHOT_SIZE = 20

export type Shot = Readonly<{
  x: number
  y: number
  vx: number
  vy: number
  life: number
}>

export const fireShot = (
  from: Readonly<{ x: number; y: number }>,
  aim: Readonly<{ x: number; y: number }>,
): Shot => ({
  ...from,
  vx: aim.x * SPEED,
  vy: aim.y * SPEED,
  life: LIFE,
})

export const stepShot = (shot: Shot): Shot => ({
  ...shot,
  x: shot.x + shot.vx,
  y: shot.y + shot.vy,
  life: shot.y > GROUND_Y ? 0 : shot.life - 1,
})

export const shotBox = ({ x, y }: Shot): Box =>
  boxAround(x, y, SHOT_SIZE, SHOT_SIZE)

/**
 * What hurts the player from afar: the ground that shakes, the tiger's stripes,
 * and spiky balls.
 */
export type Fire = Readonly<{
  kind: "wave" | "stripe" | "spiky" | "meteor" | "fish"
  x: number
  y: number
  vx: number
  vy: number
  life: number
  /** Nothing pulls it down. */
  floats?: boolean
}>

export const FIRE_SIZE: Readonly<Record<Fire["kind"], number>> = {
  wave: 40,
  stripe: 34,
  spiky: 32,
  meteor: 64,
  fish: 60,
}
/** What stays on the ground: how fast it is and how long it lasts. */
const WAVE = { speed: 7, life: 62 }
const STRIPE_SPEED = 8
const FIRE_LIFE = 260
const SPIKY_GRAVITY = 0.5

type Place = Readonly<{ x: number; y: number }>

export const spit = (kind: "wave" | "stripe", from: Place, to: Place): Fire => {
  if (kind === "wave") {
    const { speed, life } = WAVE
    const vx = to.x < from.x ? -speed : speed
    return {
      kind,
      x: from.x,
      y: GROUND_Y - FIRE_SIZE[kind] / 2,
      vx,
      vy: 0,
      life,
    }
  }
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const speed = STRIPE_SPEED / length
  return {
    kind,
    x: from.x,
    y: from.y,
    vx: (to.x - from.x) * speed,
    vy: (to.y - from.y) * speed,
    life: FIRE_LIFE,
  }
}

/** A spiky ball that comes down at a place after so many steps. */
export const throwAt = (from: Place, to: Place, steps: number): Fire => ({
  kind: "spiky",
  x: from.x,
  y: from.y,
  vx: (to.x - from.x) / steps,
  vy: (to.y - from.y) / steps - (SPIKY_GRAVITY * steps) / 2,
  life: FIRE_LIFE,
})

/** The same ball where nothing pulls it down, turned aside by so much. */
export const hurl = (
  from: Place,
  to: Place,
  speed: number,
  aside: number,
): Fire => {
  const angle = Math.atan2(to.y - from.y, to.x - from.x) + aside
  return {
    kind: "spiky",
    x: from.x,
    y: from.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: FIRE_LIFE,
    floats: true,
  }
}

const METEOR_SPEED = 2.4
export const meteor = ({ x, y }: Place, vx: number): Fire => ({
  kind: "meteor",
  x,
  y,
  vx,
  vy: METEOR_SPEED,
  life: FIRE_LIFE,
  floats: true,
})

/** It looks out of the lava for a while, so that one can see it coming, and then it leaps. */
const FISH = { looks: 40, leaps: 20, pull: 0.6, high: 14 }
const FISH_FLIGHT = (2 * FISH.leaps) / FISH.pull

export const leap = (x: number): Fire => ({
  kind: "fish",
  x,
  y: LAVA_Y,
  vx: 0,
  vy: 0,
  life: FISH.looks + FISH_FLIGHT + 2,
})
const stepFish = (fish: Fire): Fire => {
  const life = fish.life - 1
  if (life > FISH_FLIGHT) {
    return { ...fish, life, y: Math.max(LAVA_Y - FISH.high, fish.y - 1) }
  }
  const vy = life + 1 > FISH_FLIGHT ? -FISH.leaps : fish.vy + FISH.pull
  return { ...fish, life, vy, y: fish.y + vy }
}

/** Bullets break these, and fly through what is only the ground that shakes. */
export const isSolid = ({ kind }: Fire): boolean => kind !== "wave"

export const stepFire = (fire: Fire): Fire =>
  fire.kind === "fish"
    ? stepFish(fire)
    : {
        ...fire,
        x: fire.x + fire.vx,
        y: fire.y + fire.vy,
        vy:
          fire.vy + (fire.kind === "spiky" && !fire.floats ? SPIKY_GRAVITY : 0),
        life: fire.y > GROUND_Y ? 0 : fire.life - 1,
      }

/** A little smaller than it looks, so that a near miss is a miss. */
export const fireBox = ({ kind, x, y }: Fire): Box =>
  boxAround(x, y, FIRE_SIZE[kind] * 0.7, FIRE_SIZE[kind] * 0.7)
