import { boxAround, type Box } from "./box"
import { GROUND_Y } from "./terrain"

const SPEED = 2
const HP = 4
const HURT_STEPS = 7
const KNOCK = 9
/** It comes when somebody is this near. */
const SIGHT = 700
const SIZE = { width: 40, height: 56 }

/** A bad guy, who walks at the player on his own bit of ground. */
export type Goon = Readonly<{
  x: number
  min: number
  max: number
  hp: number
  walking: boolean
  /** Steps for which he still feels that he was hit. */
  hurt: number
  facing: 1 | -1
}>

export const createGoon = (
  place: Readonly<{ x: number; min: number; max: number }>,
): Goon => ({ ...place, hp: HP, walking: false, hurt: 0, facing: -1 })

export const goonBox = ({ x }: Goon): Box =>
  boxAround(x, GROUND_Y - SIZE.height / 2, SIZE.width, SIZE.height)

const inside = ({ min, max }: Goon, x: number) =>
  Math.max(min, Math.min(max, x))

/** A shot that flies by `vx` knocks him that way. */
export const hitGoon = (goon: Goon, vx: number): Goon => ({
  ...goon,
  hp: goon.hp - 1,
  hurt: HURT_STEPS,
  x: inside(goon, goon.x + Math.sign(Math.round(vx)) * KNOCK),
})

export const stepGoon = (goon: Goon, playerX: number): Goon => {
  if (goon.hurt > 0) return { ...goon, hurt: goon.hurt - 1, walking: false }
  const distance = playerX - goon.x
  if (Math.abs(distance) > SIGHT) return { ...goon, walking: false }
  const facing = distance < 0 ? -1 : 1
  const x = inside(goon, goon.x + facing * SPEED)
  return { ...goon, x, facing, walking: x !== goon.x }
}
