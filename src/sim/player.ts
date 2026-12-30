import type { Box } from "./box"
import { NO_INPUT, type Input } from "./input"
import {
  flipY,
  GROUND_Y,
  LAVA_Y,
  type Pit,
  type Platform,
  type Terrain,
} from "./terrain"

export const HALF_WIDTH = 14
const HEIGHT = 80
const DUCKED_HEIGHT = 40

export const RUN_SPEED = 7
const GRAVITY = 0.85
const JUMP_SPEED = 17.5
/** What is left of the speed upward when jump is let go. */
const CUT_JUMP = 0.45
const MAX_FALL = 18

export const DASH_STEPS = 14
const DASH_SPEED = 18
const DASH_REST = 12

/** For so many steps after leaving an edge, a jump still works. */
const COYOTE_STEPS = 6
/** A jump pressed this many steps before landing still counts. */
const JUMP_BUFFER = 7

/**
 * Where nothing pulls it down it goes up by itself, but slowly. Only the gun gets it anywhere: it
 * pushes the other way for as long as it shoots.
 */
const AFLOAT = { up: 3, push: 7.5, ease: 0.24 }
const KICK = 6

const LAVA_BOUNCE = 21
/** How fast something soft throws it up. */
const BOUNCE = 23
/** How often one can be hurt in a life, by how hard it is. */
export const HEARTS = { easy: 10, normal: 5, hard: 3 } as const
export type Difficulty = keyof typeof HEARTS
const SAFE_STEPS = 100

export type Player = Readonly<{
  /** The middle, and the feet. */
  x: number
  y: number
  vx: number
  vy: number
  facing: 1 | -1
  aim: Readonly<{ x: number; y: number }>
  grounded: boolean
  ducking: boolean
  inLava: boolean
  coyote: number
  jumpBuffer: number
  dashLeft: number
  dashRest: number
  /** It dashes once in the air, and again after landing. */
  canDash: boolean
  /** Its feet are on the ceiling, and its head is below them. */
  isUpside: boolean
  /** Something has thrown it up, so that it makes no difference to let go of jump. */
  isThrown: boolean
  /** What it stands on, if that is something that can move. */
  on: number | null
  hp: number
  /** How many hearts it has when nothing has hurt it. */
  most: number
  /** Steps for which nothing hurts it. */
  safe: number
  last: Input
}>

export const createPlayer = (
  x: number,
  most: number = HEARTS.hard,
): Player => ({
  x,
  y: GROUND_Y,
  vx: 0,
  vy: 0,
  facing: 1,
  aim: { x: 1, y: 0 },
  grounded: true,
  ducking: false,
  inLava: false,
  coyote: COYOTE_STEPS,
  jumpBuffer: 0,
  dashLeft: 0,
  dashRest: 0,
  canDash: true,
  isUpside: false,
  isThrown: false,
  on: null,
  hp: most,
  most,
  safe: 0,
  last: NO_INPUT,
})

export const playerBox = ({ x, y, ducking, isUpside }: Player): Box => {
  const height = ducking ? DUCKED_HEIGHT : HEIGHT
  return {
    left: x - HALF_WIDTH,
    top: isUpside ? y : y - height,
    width: HALF_WIDTH * 2,
    height,
  }
}

/** It keeps its wounds, but nobody dies of a choice in the menu. */
export const withHearts = (player: Player, most: number): Player => {
  if (player.most === most) return player
  const hp = player.hp && Math.max(1, player.hp + most - player.most)
  return { ...player, hp, most }
}

export const hurt = (player: Player): Player => {
  if (player.safe > 0) return player
  const lost = player.last.isInvincible ? 0 : 1
  return { ...player, hp: Math.max(0, player.hp - lost), safe: SAFE_STEPS }
}

/** Lava hurts, and throws whoever fell in it back out, with a dash to use. */
export const burn = (player: Player): Player => ({
  ...hurt(player),
  vy: -LAVA_BOUNCE,
  inLava: false,
  dashLeft: 0,
  canDash: true,
})

/** The pit that nobody at `x` can stand over. */
const pitAt = (x: number, { pits }: Terrain): Pit | undefined =>
  pits.find(
    ({ left, right }) => x - HALF_WIDTH > left && x + HALF_WIDTH < right,
  )

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

const aimOf = (
  input: Input,
  facing: 1 | -1,
  grounded: boolean,
): Player["aim"] => {
  const x = Number(input.right) - Number(input.left)
  const down = input.down && (input.lock || !grounded)
  const y = Number(down) - Number(input.up)
  if (x === 0 && y === 0) return { x: facing, y: 0 }
  const length = Math.hypot(x, y)
  return { x: x / length, y: y / length }
}

/** What it lands on between two heights, if there is anything. */
const landing = (
  x: number,
  from: number,
  to: number,
  { platforms, ...terrain }: Terrain,
): Platform | undefined => {
  const under = platforms.filter(
    ({ left, right }) => x + HALF_WIDTH > left && x - HALF_WIDTH < right,
  )
  if (!pitAt(x, { platforms, ...terrain })) {
    under.push({ left: terrain.left, right: terrain.right, y: GROUND_Y })
  }
  return (
    under
      // One that comes up may have just passed its feet.
      .filter(({ y, dy = 0 }) => from <= y + Math.abs(dy) && to >= y)
      .reduce<Platform | undefined>(
        (best, each) => (best && best.y <= each.y ? best : each),
        undefined,
      )
  )
}

/** Nothing is there to stand on, so it can dash whenever it has rested. */
const floatOn = (before: Player, input: Input, terrain: Terrain): Player => {
  const pressed = (key: keyof Input) => input[key] && !before.last[key]
  const direction = Number(input.right) - Number(input.left)
  let { facing, vx, vy, dashLeft, dashRest } = before
  if (direction !== 0 && dashLeft === 0) facing = direction > 0 ? 1 : -1
  if (dashLeft > 0) dashLeft -= 1
  else if (dashRest > 0) dashRest -= 1
  if (pressed("dash") && dashLeft === 0 && dashRest === 0) {
    dashLeft = DASH_STEPS
    dashRest = DASH_REST
  }
  const { swim } = terrain
  const { push, ease } = AFLOAT
  const up = swim ? 0 : AFLOAT.up
  const aim = aimOf(input, facing, false)
  // Holding still, it shoots without being pushed.
  const pushed = input.shoot && !input.lock ? push : 0
  vx += (-aim.x * pushed - vx) * ease
  vy += (-aim.y * pushed - up - vy) * ease
  if (pressed("jump")) vy = Math.min(vy, -up) - KICK
  if (dashLeft > 0) vx = facing * DASH_SPEED
  return {
    ...before,
    x: clamp(
      before.x + vx,
      terrain.left + HALF_WIDTH,
      terrain.right - HALF_WIDTH,
    ),
    y: clamp(before.y + vy, swim?.top ?? -Infinity, swim?.bottom ?? GROUND_Y),
    vx,
    vy,
    facing,
    aim,
    grounded: false,
    ducking: false,
    inLava: false,
    isThrown: false,
    on: null,
    coyote: 0,
    jumpBuffer: 0,
    dashLeft,
    dashRest,
    canDash: true,
    safe: Math.max(0, before.safe - 1),
    last: input,
  }
}

/** As it would be if the ceiling were the ground, and the other way around. */
export const turned = (player: Player): Player => ({
  ...player,
  y: flipY(player.y),
  vy: -player.vy,
  aim: { x: player.aim.x, y: -player.aim.y },
  last: swapped(player.last),
})
const swapped = (input: Input): Input => ({
  ...input,
  up: input.down,
  down: input.up,
})

export const stepPlayer = (
  before: Player,
  input: Input,
  terrain: Terrain,
): Player => {
  const isUpside = terrain.isFlipped ?? false
  // It turns over where it is, so that its feet are where its head was.
  const player =
    isUpside === before.isUpside
      ? before
      : {
          ...before,
          isUpside,
          y: before.y + (isUpside ? -HEIGHT : HEIGHT),
          grounded: false,
          ducking: false,
          coyote: 0,
        }
  return isUpside
    ? turned(stepUpright(turned(player), swapped(input), terrain))
    : stepUpright(player, input, terrain)
}

const stepUpright = (
  before: Player,
  input: Input,
  terrain: Terrain,
): Player => {
  const { pull = 1 } = terrain
  if (pull === 0) return floatOn(before, input, terrain)
  const pressed = (key: keyof Input) => input[key] && !before.last[key]
  const direction = Number(input.right) - Number(input.left)
  let { x, y, vx, vy, facing, grounded, canDash, dashLeft, dashRest } = before

  if (direction !== 0 && dashLeft === 0) facing = direction > 0 ? 1 : -1
  let coyote = grounded ? COYOTE_STEPS : Math.max(0, before.coyote - 1)
  let jumpBuffer = pressed("jump")
    ? JUMP_BUFFER
    : Math.max(0, before.jumpBuffer - 1)

  if (dashLeft > 0) dashLeft -= 1
  else if (dashRest > 0) dashRest -= 1
  if (pressed("dash") && canDash && dashLeft === 0 && dashRest === 0) {
    dashLeft = DASH_STEPS
    dashRest = DASH_REST
    canDash = false
  }
  const dashing = dashLeft > 0

  let top = y
  const ducking = grounded && input.down && !input.lock && !dashing
  if (dashing) {
    vx = facing * DASH_SPEED
    vy = 0
  } else {
    const still = ducking || (input.lock && grounded)
    vx = still ? 0 : direction * RUN_SPEED
    if (jumpBuffer > 0 && coyote > 0) {
      jumpBuffer = 0
      coyote = 0
      const onPlatform = grounded && y !== GROUND_Y
      if (ducking && onPlatform) {
        // Well under it, so that it doesn't land on it again, even if it moves.
        top = y + 8
      } else {
        vy = -JUMP_SPEED
      }
    } else if (vy < 0 && !input.jump && before.last.jump && !before.isThrown) {
      vy *= CUT_JUMP
    }
    vy = Math.min(MAX_FALL * Math.max(1, pull), vy + GRAVITY * pull)
  }

  // Below the ground, the sides of the pit are walls.
  const inside = y > GROUND_Y ? pitAt(x, terrain) : undefined
  x = clamp(
    x + vx,
    (inside?.left ?? terrain.left) + HALF_WIDTH + (inside ? 1 : 0),
    (inside?.right ?? terrain.right) - HALF_WIDTH - (inside ? 1 : 0),
  )

  const to = top + vy
  const landed = vy >= 0 ? landing(x, top, to, terrain) : undefined
  grounded = landed !== undefined && !landed.bounces
  y = Math.min(landed?.y ?? to, LAVA_Y)
  if (grounded) vy = 0
  if (landed && !dashing) canDash = true
  if (landed?.bounces) vy = -BOUNCE
  const isThrown = landed ? !grounded : before.isThrown && vy < 0
  if (landed && grounded) {
    x += landed.dx ?? 0
    y = Math.min(y + (landed.dy ?? 0), LAVA_Y)
  }

  return {
    ...before,
    x,
    y,
    vx,
    vy,
    facing,
    aim: aimOf(input, facing, grounded),
    grounded,
    ducking: ducking && grounded,
    inLava: y >= LAVA_Y,
    isThrown,
    on: grounded ? (landed?.id ?? null) : null,
    coyote,
    jumpBuffer,
    dashLeft,
    dashRest,
    canDash,
    safe: Math.max(0, before.safe - 1),
    last: input,
  }
}
