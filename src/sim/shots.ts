import { boxAround, type Box } from "./box"
import { GROUND_Y } from "./terrain"

export type Weapon = "bullet" | "water"

const SPEED: Record<Weapon, number> = { bullet: 20, water: 17 }
const DROP: Record<Weapon, number> = { bullet: 0, water: 0.1 }
const LIFE = 85
const SHOT_SIZE = 20

export type Shot = Readonly<{
  kind: Weapon
  x: number
  y: number
  vx: number
  vy: number
  life: number
}>

export const fireShot = (
  kind: Weapon,
  from: Readonly<{ x: number; y: number }>,
  aim: Readonly<{ x: number; y: number }>,
): Shot => ({
  kind,
  ...from,
  vx: aim.x * SPEED[kind],
  vy: aim.y * SPEED[kind],
  life: LIFE,
})

export const stepShot = (shot: Shot): Shot => ({
  ...shot,
  x: shot.x + shot.vx,
  y: shot.y + shot.vy,
  vy: shot.vy + DROP[shot.kind],
  life: shot.y > GROUND_Y ? 0 : shot.life - 1,
})

export const shotBox = ({ x, y }: Shot): Box =>
  boxAround(x, y, SHOT_SIZE, SHOT_SIZE)

/**
 * What hurts the player from afar: the dragon's fire through the air or along
 * the ground, the ground that shakes, the tiger's stripes, and spiky balls.
 */
export type Fire = Readonly<{
  kind: "ball" | "ground" | "wave" | "stripe" | "spiky"
  x: number
  y: number
  vx: number
  vy: number
  life: number
}>

export const FIRE_SIZE: Readonly<Record<Fire["kind"], number>> = {
  ball: 34,
  ground: 44,
  wave: 40,
  stripe: 34,
  spiky: 32,
}
/** Those that stay on the ground, and how fast they are and how long they last. */
const ALONG = { ground: { speed: 8, life: 200 }, wave: { speed: 7, life: 62 } }
const THROUGH = { ball: 7, stripe: 8 }
const FIRE_LIFE = 260
const SPIKY_GRAVITY = 0.5

type Place = Readonly<{ x: number; y: number }>

export const spit = (
  kind: Exclude<Fire["kind"], "spiky">,
  from: Place,
  to: Place,
): Fire => {
  if (kind === "ground" || kind === "wave") {
    const { speed, life } = ALONG[kind]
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
  const speed = THROUGH[kind] / length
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

/** Bullets fly through what is only the ground that shakes. */
export const isSolid = ({ kind }: Fire): boolean => kind !== "wave"

/** Bullets break these. Fire needs water. */
export const isBrittle = ({ kind }: Fire): boolean =>
  kind === "stripe" || kind === "spiky"

export const stepFire = (fire: Fire): Fire => ({
  ...fire,
  x: fire.x + fire.vx,
  y: fire.y + fire.vy,
  vy: fire.vy + (fire.kind === "spiky" ? SPIKY_GRAVITY : 0),
  life: fire.y > GROUND_Y ? 0 : fire.life - 1,
})

/** A little smaller than it looks, so that a near miss is a miss. */
export const fireBox = ({ kind, x, y }: Fire): Box =>
  boxAround(x, y, FIRE_SIZE[kind] * 0.7, FIRE_SIZE[kind] * 0.7)
