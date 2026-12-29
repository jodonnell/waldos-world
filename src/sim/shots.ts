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

/** What the dragon spits: a ball through the air, or a flame on the ground. */
export type Fire = Readonly<{
  kind: "ball" | "ground"
  x: number
  y: number
  vx: number
  vy: number
  life: number
}>

export const FIRE_SIZE = { ball: 34, ground: 44 }
const FIRE_LIFE = 260

export const spit = (
  kind: Fire["kind"],
  from: Readonly<{ x: number; y: number }>,
  to: Readonly<{ x: number; y: number }>,
): Fire => {
  if (kind === "ground") {
    const y = GROUND_Y - FIRE_SIZE.ground / 2
    return { kind, x: from.x, y, vx: to.x < from.x ? -8 : 8, vy: 0, life: 200 }
  }
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const speed = 7 / length
  return {
    kind,
    ...from,
    vx: (to.x - from.x) * speed,
    vy: (to.y - from.y) * speed,
    life: FIRE_LIFE,
  }
}

export const stepFire = (fire: Fire): Fire => ({
  ...fire,
  x: fire.x + fire.vx,
  y: fire.y + fire.vy,
  life: fire.y > GROUND_Y ? 0 : fire.life - 1,
})

/** A little smaller than it looks, so that a near miss is a miss. */
export const fireBox = ({ kind, x, y }: Fire): Box =>
  boxAround(x, y, FIRE_SIZE[kind] * 0.7, FIRE_SIZE[kind] * 0.7)
