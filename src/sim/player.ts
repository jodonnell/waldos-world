import type { Box } from "./box"
import { NO_INPUT, type Input } from "./input"
import { flipY, GROUND_Y, LAVA_Y, type Pit, type Terrain } from "./terrain"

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
 * Where nothing pulls it down it goes up by itself, faster or not at all, and swims. It soon does
 * what is held, and soon stops: gliding on was too hard to steer.
 */
const AFLOAT = { up: 3.8, faster: 2.6, slower: 3.8, ease: 0.28 }
const KICK = 6
const SWIM = 6.2

const LAVA_BOUNCE = 21
export const MAX_HP = 3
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
  hp: number
  /** Steps for which nothing hurts it. */
  safe: number
  last: Input
}>

export const createPlayer = (x: number): Player => ({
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
  hp: MAX_HP,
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

/** The height that it lands on between two heights, if there is any. */
const landing = (x: number, from: number, to: number, terrain: Terrain) => {
  const under = terrain.platforms
    .filter(
      ({ left, right }) => x + HALF_WIDTH > left && x - HALF_WIDTH < right,
    )
    .map(({ y }) => y)
  if (!pitAt(x, terrain)) under.push(GROUND_Y)
  const reached = under.filter((y) => from <= y && to >= y)
  return reached.length > 0 ? Math.min(...reached) : undefined
}

/** Goes up and up. Nothing is there to stand on, so it can dash whenever it has rested. */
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
  const isStill = input.lock
  const { swim } = terrain
  const { ease } = AFLOAT
  const { up, faster, slower } = swim
    ? { up: 0, faster: SWIM, slower: SWIM }
    : AFLOAT
  const wanted =
    -up +
    (isStill ? 0 : Number(input.down) * slower - Number(input.up) * faster)
  vy += (wanted - vy) * ease
  if (pressed("jump")) vy = Math.min(vy, -up) - KICK
  vx += ((isStill ? 0 : direction * RUN_SPEED) - vx) * ease
  if (dashLeft > 0) vx = facing * DASH_SPEED
  return {
    ...before,
    x: clamp(
      before.x + vx,
      terrain.left + HALF_WIDTH,
      terrain.right - HALF_WIDTH,
    ),
    y: clamp(before.y + vy, swim?.top ?? -Infinity, swim?.bottom ?? Infinity),
    vx,
    vy,
    facing,
    // On the way up everything comes from above, so one only has to steer.
    aim: swim || isStill ? aimOf(input, facing, false) : { x: 0, y: -1 },
    grounded: false,
    ducking: false,
    inLava: false,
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
        // Just under it, so that it doesn't land on it again.
        top = y + 1
      } else {
        vy = -JUMP_SPEED
      }
    } else if (vy < 0 && !input.jump && before.last.jump) {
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
  grounded = landed !== undefined
  y = Math.min(landed ?? to, LAVA_Y)
  if (grounded) {
    vy = 0
    if (!dashing) canDash = true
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
    coyote,
    jumpBuffer,
    dashLeft,
    dashRest,
    canDash,
    safe: Math.max(0, before.safe - 1),
    last: input,
  }
}
