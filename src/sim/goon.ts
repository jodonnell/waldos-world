import { boxAround, type Box } from "./box"
import { GROUND_Y } from "./terrain"

const SPEED = 2
const HP = 4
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
  facing: 1 | -1
}>

export const createGoon = (
  place: Readonly<{ x: number; min: number; max: number }>,
): Goon => ({ ...place, hp: HP, walking: false, facing: -1 })

export const goonBox = ({ x }: Goon): Box =>
  boxAround(x, GROUND_Y - SIZE.height / 2, SIZE.width, SIZE.height)

export const stepGoon = (goon: Goon, playerX: number): Goon => {
  const distance = playerX - goon.x
  if (Math.abs(distance) > SIGHT) return { ...goon, walking: false }
  const facing = distance < 0 ? -1 : 1
  const x = Math.max(goon.min, Math.min(goon.max, goon.x + facing * SPEED))
  return { ...goon, x, facing, walking: x !== goon.x }
}
