import { boxAround, type Box } from "./box"
import {
  chimera,
  hang,
  pieceBox,
  STYLES,
  tallOf,
  type Mix,
  type Piece,
  type Style,
  type Swing,
} from "./chimera"
import type { Context, Cue, Duel, News } from "./duel"
import type { GameEvent } from "./game"
import { clamp } from "./shifter"
import { mix as blend, smooth as ease } from "./builder"
import { GROUND_Y, PAGE_WIDTH } from "./terrain"

/**
 * Four kids draw on one tiger, and the player decides who is winning. Shooting a part wears its drawing off, and the
 * next kid grabs it: always in the order Dash, Morgan, Juno, Benji, and their pencil is seen coming. Whoever has the most parts
 * wears the crown, turns the page into their kind of page, and picks the big attack:
 *   Dash dives: hardest to get away from, but sticks in the ground for long and is hurt double.
 *   Morgan hangs up a mobile: slow, but there is no opening, and the shapes stop bullets.
 *   Juno's paws: read high or low, quickly. The face hangs low then, and is hurt double.
 *   Benji's teeth: they have to be shot, which costs bullets. The belly is hurt double, from underneath.
 * After an attack the next kid takes a part from the winner. But whoever has three grabs a fourth, and then gets everything and does the ultimate.
 * What hurts has a red edge and red is where it will hurt; gold is where the tiger is hurt more. In every style.
 */

// ---- What can be tuned
const HP = 640
/** Waldo's eraser comes at the first, all four kids at once at the second. */
const ERASER_AT = 0.6,
  MESS_AT = 0.25
const HURT = { part: 1, soft: 2, ultimate: 2.5, erased: 6 }
/** Bullets until a drawing is worn off, and steps to draw a new one. */
export const WEAR = { calm: 11, mess: 7 }
export const DRAWS = { calm: 40, mess: 26 }
export const SIZE = { calm: 0.78, mess: 1.6, little: 0.46 }
export const TIMES = {
  intro: 130,
  stand: 118,
  lateStand: 84,
  tell: 46,
  ultimateTell: 84,
  silence: 46,
  swell: 120,
  end: 330,
}
/** How much of an attack there is for a few parts, for more, and for all of them. */
const COUNT: Readonly<Record<Style, readonly [number, number, number]>> = {
  anime: [2, 3, 4],
  abstract: [2, 3, 4],
  real: [3, 4, 7],
  weird: [4, 6, 11],
}
export const DIVE = {
  rise: 26,
  follow: 16,
  lock: 32,
  fall: 11,
  pause: 26,
  stuck: 135,
  ultimateStuck: 210,
  top: 165,
  half: 132,
  deep: 178,
}
const SHOCK = { speed: 10, width: 34, height: 40 }
const BOB = {
  lower: 54,
  turn: 0.0205,
  radius: 42,
  life: 380,
  amp: 0.56,
  long: 516,
  short: 330,
  passAmp: 0.95,
  passTurn: 0.026,
}
export const PAW = {
  wind: 46,
  speed: 15.5,
  every: 78,
  ultimateEvery: 60,
  low: 536,
  high: 480,
  height: 80,
  highHeight: 76,
  width: 150,
}
const TOOTH = {
  born: 36,
  hp: 3,
  speed: 4.1,
  hop: -7.5,
  fall: 0.62,
  every: 26,
  ultimateEvery: 21,
  life: 330,
  width: 46,
  height: 42,
}
export const METEOR = { mark: 46, fall: 12, after: 12, half: 42 }
export const STAR = { waits: 38, speed: 8, size: 24 }
const BLOCK = { born: 34, speed: 5.4, size: 44 }
export const SLASH = { mark: 46, cut: 9, width: 84, height: 130 }
const EYE = { born: 34, speed: 4.4, hop: -12, fall: 0.5, size: 36, hp: 2 }
export const ERASER = {
  follow: 66,
  speed: 7.6,
  lock: 42,
  fall: 8,
  rub: 28,
  lift: 18,
  half: 72,
  sway: 62,
  height: 120,
  times: 3,
}
/** In the mess the kids take turns this quickly, and quicker near the end. */
const TURNS = { mess: 118, last: 92, lastAt: 0.1 }
/** A turn of waiting is worth this many parts. */
const PUSHES = 0.8
/** How high the middle of its body is over the ground, at size 1. */
export const BELLY = 265
const BELLY_MESS = 310
/** After this many steps a kid has mended one bullet's worth. So one has to go for a part, not hit a bit of everything. */
const MENDS = 34
/** With this many parts a kid grabs more on their own. */
const GREEDY = 3
/** So that the small things never become a wall. */
const SMALL_AT_ONCE = 2

export const PARTS = ["head", "front", "hind", "tail", "body"] as const
export type PartId = (typeof PARTS)[number]
/** `next` is who draws on it now. Below 0, `at` is how long it stays isRubbed out first. */
type Part = Readonly<{
  owner: Style
  wear: number
  next: Style | null
  at: number
}>
type Kind =
  | "star"
  | "block"
  | "slash"
  | "eye"
  | "shock"
  | "bob"
  | "paw"
  | "tooth"
  | "meteor"
  | "eraser"
/** `a` and `b` mean something else for each kind: see `stepThing`. */
export type Thing = Readonly<{
  id: number
  kind: Kind
  t: number
  x: number
  y: number
  vx: number
  vy: number
  hp: number
  a: number
  b: number
}>
type Dive = Readonly<{
  left: number
  stage: "rise" | "hang" | "fall" | "stuck"
  at: number
  x: number
  from: number
}>
type Mood =
  "intro" | "stand" | "tell" | "attack" | "eraser" | "swell" | "mess" | "end"
export type War = Readonly<{
  hp: number
  mood: Mood
  t: number
  x: number
  isTurned: boolean
  clock: number
  look: number
  parts: Readonly<Record<PartId, Part>>
  /** Who wears the crown, since when, who had it before, whose turns there were in the mess, and who attacks now, how strongly from 0 to 2. */
  boss: Style
  since: number
  was: Style
  turns: readonly Style[]
  kid: Style
  power: number
  spawned: number
  attacks: number
  dive: Dive | null
  things: readonly Thing[]
  ids: number
  isRubbed: boolean
  ow: number
  /** Whether Waldo has rubbed out some of the tiger. */
  isSorry: boolean
}>

const smooth = (t: number) => ease(clamp(t, 0, 1))
export const after = (style: Style, by = 1) =>
  STYLES[(STYLES.indexOf(style) + by) % 4]
const drawnBy = (owner: Style): Part => ({ owner, wear: 0, next: null, at: 0 })

export const countOf = (parts: War["parts"], style: Style) =>
  PARTS.filter((id) => parts[id].owner === style).length
/** The crown only moves if somebody has more than whoever wears it. If two have, the one who drew the head gets it. */
const crowned = (s: War): War => {
  const most = Math.max(...STYLES.map((style) => countOf(s.parts, style)))
  if (countOf(s.parts, s.boss) === most) return s
  const { owner } = s.parts.head
  return {
    ...s,
    boss:
      countOf(s.parts, owner) === most
        ? owner
        : STYLES.find((style) => countOf(s.parts, style) === most)!,
    since: s.clock,
    was: s.boss,
  }
}

// ---- Where the tiger is
export const mixOf = ({ parts: p }: War): Mix => ({
  head: p.head.owner,
  body: p.body.owner,
  front: p.front.owner,
  hind: p.hind.owner,
  tail: p.tail.owner,
})
const isUltimate = (s: War) =>
  (s.mood === "attack" || s.mood === "tell") && s.power === 2
export const isMess = (s: War) =>
  s.mood === "mess" || s.mood === "swell" || s.mood === "end"
const sizeOf = (s: War) => {
  if (s.mood === "mess") return SIZE.mess * (1 + 0.025 * Math.sin(s.clock / 9))
  if (s.mood === "end") return SIZE.mess
  if (s.mood === "swell") {
    const t = clamp((s.t - TIMES.silence) / TIMES.swell, 0, 1)
    return (
      blend(SIZE.calm, SIZE.mess, smooth(t)) *
      (1 + 0.09 * Math.sin(t * 26) * (t < 1 ? 1 : 0))
    )
  }
  return SIZE.calm
}
type Pose = Readonly<{
  x: number
  y: number
  size: number
  turn: number
  swing: Swing
}>
export const poseOf = (s: War): Pose => {
  const size = sizeOf(s),
    t = s.clock,
    up = GROUND_Y - Math.min(BELLY * size, BELLY_MESS)
  const still = {
    x: s.x,
    y: up + Math.sin(t / 13) * 4,
    size,
    turn: 0,
    swing: { tail: Math.sin(t / 15) * 0.25, head: Math.sin(t / 19) * 0.05 },
  }
  if (s.dive) {
    const { stage, at, x, from } = s.dive,
      deep = GROUND_Y - DIVE.deep,
      down = -Math.PI / 2
    const kick = Math.sin(t / 2.5) * 0.4,
      legs = {
        nearFront: kick,
        farFront: -kick,
        nearHind: -kick,
        farHind: kick,
        tail: kick,
      }
    if (stage === "rise") {
      const u = smooth(at / DIVE.rise)
      return {
        x: from,
        y: blend(up, DIVE.top, u),
        size,
        turn: 0,
        swing: { nearFront: 0.6, farFront: 0.6, nearHind: -0.6, farHind: -0.6 },
      }
    }
    // Like a cannonball, turning head down.
    if (stage === "hang")
      return {
        x: x + Math.sin(at * 1.6) * 3,
        y: DIVE.top,
        size,
        turn: down * smooth((at - DIVE.follow) / 20),
        swing: { nearFront: 0.9, farFront: 1, nearHind: -0.8, farHind: -0.9 },
      }
    if (stage === "fall")
      return {
        x,
        y: blend(DIVE.top, deep, (at / DIVE.fall) ** 2),
        size,
        turn: down,
        swing: { nearFront: -0.7, farFront: -0.7, nearHind: 0.4, farHind: 0.4 },
      }
    return {
      x: x + Math.sin(at) * 4 * Math.max(0, 1 - at / 14),
      y: deep,
      size,
      turn: down + Math.sin(t / 7) * 0.05,
      swing: legs,
    }
  }
  if (s.mood === "tell") {
    const shake = Math.sin(t * 1.5) * 4
    return {
      ...still,
      x: s.x + shake,
      y: up + 22 * smooth(s.t / 20),
      size,
      swing: {
        ...still.swing,
        head: s.kid === "real" ? -0.25 : 0.3 * smooth(s.t / 20),
      },
    }
  }
  if (s.mood === "attack" && s.kid === "real")
    return {
      ...still,
      y: up + 26,
      turn: -0.12,
      swing: { ...still.swing, nearFront: 0.5 + Math.sin(t / 5) * 0.3 },
    }
  // The ultimate of the mobile: the tiger itself hangs in it.
  if (s.mood === "attack" && s.kid === "abstract" && s.power === 2) {
    const u = smooth(s.t / 40)
    return {
      ...still,
      x: s.x + Math.sin(s.t / 48) * 190 * u,
      y: blend(up, 300, u),
      turn: Math.sin(s.t / 48 + 1.3) * 0.25 * u,
    }
  }
  if (s.mood === "attack" && s.kid === "weird")
    return {
      ...still,
      y: up + Math.abs(Math.sin(t / 6)) * -12,
      swing: { ...still.swing, head: Math.sin(t / 5) * 0.2 },
    }
  if (s.mood === "eraser")
    return { ...still, x: s.x + Math.sin(t * 2) * 2.5, y: up + 18 }
  return still
}
/** Every kid draws legs of another length. They are stretched to the ground, so there is always room under the belly. */
export const onFeet = (shapes: readonly Piece[]): Piece[] =>
  shapes.map((shape) => {
    if (!/Front|Hind/.test(shape.part)) return shape
    const tall = tallOf(shape),
      top = shape.y - tall / 2,
      k = clamp((GROUND_Y + 6 - top) / tall, 0.6, 3)
    return { ...shape, size: shape.size * k, y: top + (tall * k) / 2 }
  })
export const shapesOf = (s: War, mix = mixOf(s)): Piece[] => {
  const { x, y, size, turn, swing } = poseOf(s),
    shapes = chimera(mix, x, y, size, { isTurned: s.isTurned, turn, swing })
  return isMess(s) || (!s.dive && y > 330) ? onFeet(shapes) : shapes
}
export const idOf = ({ part }: Piece): PartId =>
  part === "nearFront" || part === "farFront"
    ? "front"
    : part === "nearHind" || part === "farHind"
      ? "hind"
      : part === "head" || part === "tail"
        ? part
        : "body"
/** In the mess each kid also draws a head of their own on it. */
const MORE = [
  { x: 0.1, y: -0.24, turn: -0.1, size: 0.56 },
  { x: 0.44, y: -0.2, turn: 0.14, size: 0.6 },
  { x: 0.7, y: 0.06, turn: 0.3, size: 0.52 },
] as const
export const moreHeads = (s: War): Piece[] => {
  if (!isMess(s) || (s.mood === "swell" && s.t < TIMES.silence)) return []
  const { x, y, size } = poseOf(s),
    way = s.isTurned ? -1 : 1,
    grown = s.mood === "swell" ? smooth((s.t - TIMES.silence - 20) / 90) : 1
  return STYLES.filter((style) => style !== s.parts.head.owner).map(
    (style, i) => {
      const at = MORE[i],
        mine =
          s.mood === "mess" && s.kid === style && s.t < 60
            ? 1.15 + 0.06 * Math.sin(s.clock)
            : 1
      return hang(
        style,
        "head",
        x + way * at.x * 300 * size,
        y + at.y * 300 * size,
        size * at.size * grown * mine,
        {
          isTurned: s.isTurned,
          turn: at.turn + Math.sin(s.clock / 11 + i * 2) * 0.12,
        },
      )
    },
  )
}
/** Where it is hurt more now. */
export const isSoft = (s: War, id: PartId) => {
  if (s.mood !== "attack") return false
  if (s.dive) return s.dive.stage === "stuck" && s.dive.left === 0
  return (
    s.power === 2 ||
    (s.kid === "real" && id === "head") ||
    (s.kid === "weird" && id === "body")
  )
}

// ---- The things that fly around
const spawn = (s: War, kind: Kind, more: Partial<Thing>): War => ({
  ...s,
  ids: s.ids + 1,
  things: [
    ...s.things,
    {
      id: s.ids,
      kind,
      t: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      hp: 1,
      a: 0,
      b: 0,
      ...more,
    },
  ],
})
const SMALL: Readonly<Record<Style, Kind>> = {
  anime: "star",
  abstract: "block",
  real: "slash",
  weird: "eye",
}
const isSmall = ({ kind }: Thing) => Object.values(SMALL).includes(kind)
/** Whoever has finished a part shows off with it at once. */
const showOff = (
  s: War,
  id: PartId,
  style: Style,
  { player }: Context,
): War => {
  const most =
    s.mood === "stand"
      ? SMALL_AT_ONCE
      : s.mood === "mess" || (s.mood === "attack" && s.isRubbed)
        ? 1
        : 0
  if (s.things.filter(isSmall).length >= most) return s
  const from = shapesOf(s).find((shape) => idOf(shape) === id)!
  const dir = player.x < from.x ? -1 : 1
  const y = clamp(from.y, 120, 520)
  if (style === "real")
    return spawn(s, "slash", {
      x: player.x,
      y: Math.min(player.y, GROUND_Y) - 50,
    })
  return spawn(s, SMALL[style], {
    x: from.x,
    y,
    vx: dir,
    hp: style === "weird" ? EYE.hp : 1,
  })
}
const bobAt = (one: Thing) => {
  // Held back at one end until it is let go. Then `vx` is how far it swings, and `vy` how quickly.
  const down =
      smooth(one.t / (BOB.lower - 14)) *
      (1 - smooth((one.t - BOB.lower - one.hp) / 30)),
    angle = one.vx * Math.cos(Math.max(0, one.t - BOB.lower) * one.vy),
    long = one.b * down
  return { x: one.a + Math.sin(angle) * long, y: Math.cos(angle) * long - 30 }
}
const stepThing = (one: Thing, { player }: Context): Thing | null => {
  const t = one.t + 1,
    now = { ...one, t },
    floor = (half: number) => GROUND_Y - half
  const isOut = now.x < -120 || now.x > 1400 || now.y > 760 || now.y < -200
  switch (one.kind) {
    case "star": {
      if (t < STAR.waits) return now
      if (t === STAR.waits) {
        const dx = player.x - one.x,
          dy = player.y - 40 - one.y,
          far = Math.hypot(dx, dy) || 1
        return {
          ...now,
          vx: (dx / far) * STAR.speed,
          vy: (dy / far) * STAR.speed,
        }
      }
      return isOut || one.y > GROUND_Y
        ? null
        : { ...now, x: one.x + one.vx, y: one.y + one.vy }
    }
    case "block":
      return isOut
        ? null
        : t < BLOCK.born
          ? {
              ...now,
              y: blend(one.y, floor(BLOCK.size / 2), (t / BLOCK.born) ** 2),
            }
          : {
              ...now,
              y: floor(BLOCK.size / 2),
              x: one.x + one.vx * BLOCK.speed,
            }
    case "slash":
      return t > SLASH.mark + SLASH.cut + 12 ? null : now
    case "eye": {
      const vy = one.vy + EYE.fall,
        y = one.y + vy,
        lands = y >= floor(EYE.size / 2)
      return isOut || one.hp <= 0
        ? null
        : {
            ...now,
            x: one.x + one.vx * EYE.speed,
            y: lands ? floor(EYE.size / 2) : y,
            vy: lands ? EYE.hop : vy,
          }
    }
    case "shock":
      return isOut ? null : { ...now, x: one.x + one.vx * SHOCK.speed }
    case "bob":
      return t > BOB.lower + one.hp + 30 ? null : { ...now, ...bobAt(now) }
    case "paw":
      return isOut
        ? null
        : { ...now, x: t < PAW.wind ? one.x : one.x + one.vx * PAW.speed }
    case "tooth": {
      if (one.hp <= 0 || t > TOOTH.life) return null
      const vy = one.vy + TOOTH.fall,
        y = one.y + vy,
        lands = y >= floor(TOOTH.height / 2)
      // They turn around only when they touch the ground, so that they can be jumped.
      return {
        ...now,
        x: clamp(
          one.x + one.vx * (t < TOOTH.born ? one.a : TOOTH.speed),
          20,
          1260,
        ),
        y: lands ? floor(TOOTH.height / 2) : y,
        vy: lands ? TOOTH.hop : vy,
        vx: lands ? (player.x < one.x ? -1 : 1) : one.vx,
      }
    }
    case "meteor":
      return t > METEOR.mark + METEOR.fall + METEOR.after ? null : now
    case "eraser": {
      const down = ERASER.follow + ERASER.lock
      if (t < ERASER.follow)
        return {
          ...now,
          x: one.x + clamp(player.x - one.x, -ERASER.speed, ERASER.speed),
          a: one.x,
        }
      return t > down + ERASER.fall + ERASER.rub + ERASER.lift
        ? null
        : t < down + ERASER.fall
          ? { ...now, a: one.x }
          : {
              ...now,
              a:
                one.x +
                Math.sin((t - down - ERASER.fall) / 4.5) *
                  ERASER.sway *
                  (t < down + ERASER.fall + ERASER.rub ? 1 : 0),
            }
    }
  }
}
export const eraserLift = ({ t }: Thing) => {
  const down = ERASER.follow + ERASER.lock
  return t < down
    ? 1
    : t < down + ERASER.fall
      ? 1 - ((t - down) / ERASER.fall) ** 2
      : t < down + ERASER.fall + ERASER.rub
        ? 0
        : smooth((t - down - ERASER.fall - ERASER.rub) / ERASER.lift)
}
export const meteorY = ({ t }: Thing) =>
  blend(-60, GROUND_Y - 30, clamp((t - METEOR.mark) / METEOR.fall, 0, 1))
/** What it is now, and whether it hurts. */
const thingBox = (one: Thing): { box: Box; live: boolean } | null => {
  const { kind, t, x, y } = one
  switch (kind) {
    case "star":
      return {
        box: boxAround(x, y, STAR.size, STAR.size),
        live: t > STAR.waits,
      }
    case "block":
      return {
        box: boxAround(x, y, BLOCK.size - 6, BLOCK.size - 6),
        live: t >= BLOCK.born,
      }
    case "slash":
      return {
        box: boxAround(x, y, SLASH.width, SLASH.height),
        live: t >= SLASH.mark && t < SLASH.mark + SLASH.cut,
      }
    case "eye":
      return { box: boxAround(x, y, EYE.size, EYE.size), live: t >= EYE.born }
    case "shock":
      return {
        box: boxAround(
          x,
          GROUND_Y - SHOCK.height / 2,
          SHOCK.width,
          SHOCK.height,
        ),
        live: true,
      }
    case "bob":
      return {
        box: boxAround(x, y, BOB.radius * 1.66, BOB.radius * 1.66),
        live: t >= BOB.lower && t < BOB.lower + one.hp,
      }
    case "paw":
      return {
        box: boxAround(
          x,
          one.a ? PAW.high : PAW.low,
          PAW.width,
          one.a ? PAW.highHeight : PAW.height,
        ),
        live: t >= PAW.wind,
      }
    case "tooth":
      return {
        box: boxAround(x, y, TOOTH.width, TOOTH.height),
        live: t >= TOOTH.born,
      }
    case "meteor":
      return {
        box: boxAround(x, meteorY(one), METEOR.half * 2 - 14, 70),
        live: t >= METEOR.mark && t < METEOR.mark + METEOR.fall + 4,
      }
    case "eraser": {
      const lift = eraserLift(one),
        down = ERASER.follow + ERASER.lock
      return {
        box: boxAround(
          one.a,
          GROUND_Y - ERASER.height / 2 - lift * 460,
          ERASER.half * 2 - 12,
          ERASER.height,
        ),
        live: t >= down && t < down + ERASER.fall + ERASER.rub,
      }
    }
  }
}

// ---- What the kids do
const paw = (s: War, high: boolean, dir: number) =>
  spawn(s, "paw", { x: dir > 0 ? 34 : 1246, vx: dir, a: high ? 1 : 0 })
const tooth = (s: War, x: number, y: number, dir: number, far: number) =>
  spawn(s, "tooth", { x, y, vx: dir, vy: -9, a: far, hp: TOOTH.hp })
/** The four pendulums. The third is short: it is in the way of jumps and bullets. */
const BOBS = [
  { x: 330, long: BOB.long, side: -1 },
  { x: 950, long: BOB.long, side: -1 },
  { x: PAGE_WIDTH / 2, long: BOB.short, side: 1 },
  { x: PAGE_WIDTH / 2, long: BOB.long, side: 1 },
] as const
export const headOf = (s: War) => shapesOf(s).at(-1)!

const stand = (s: War, { player }: Context): War => ({
  ...s,
  mood: "stand",
  t: 0,
  dive: null,
  isTurned: player.x > s.x,
  things: s.things.filter(isSmall),
})
const grab = (s: War, id: PartId, next: Style, at = 0): War =>
  s.parts[id].next
    ? s
    : { ...s, parts: { ...s.parts, [id]: { ...s.parts[id], next, at } } }
const attackOver = (s: War, context: Context): War => {
  const done = stand(s, context)
  // Whoever had everything is worn out, and the others take it all back.
  if (s.power === 2)
    return PARTS.reduce(
      (now, id, i) =>
        i === 4 ? now : grab(now, id, after(s.kid, (i % 3) + 1)),
      { ...done, parts: { ...done.parts, body: drawnBy(s.kid) } },
    )
  // With three parts nobody can stop them: they grab a fourth, and next time it is all theirs. Else whoever is second takes one away.
  const has = countOf(s.parts, s.kid),
    rivals = [1, 2, 3]
      .map((by) => after(s.kid, by))
      .toSorted((a, b) => countOf(s.parts, b) - countOf(s.parts, a))
  const id = PARTS.find(
    (one) =>
      !s.parts[one].next && (s.parts[one].owner === s.kid) !== has >= GREEDY,
  )
  return id ? grab(done, id, has >= GREEDY ? s.kid : rivals[0]) : done
}
const stepDive = (s: War, dive: Dive, context: Context): War => {
  const at = dive.at + 1,
    go = (more: Partial<Dive>): War => ({
      ...s,
      dive: { ...dive, at, ...more },
    })
  if (dive.stage === "rise")
    return at < DIVE.rise ? go({}) : go({ stage: "hang", at: 0, x: dive.from })
  if (dive.stage === "hang") {
    // It slides over the player, and then stays there until it falls.
    if (at <= DIVE.follow)
      return go({
        x: blend(
          dive.from,
          clamp(context.player.x, 130, 1150),
          smooth(at / DIVE.follow),
        ),
      })
    return at < DIVE.follow + DIVE.lock ? go({}) : go({ stage: "fall", at: 0 })
  }
  if (dive.stage === "fall") {
    if (at < DIVE.fall) return go({})
    const hit = go({ stage: "stuck", at: 0, left: dive.left - 1 })
    return [-1, 1].reduce(
      (now, dir) => spawn(now, "shock", { x: dive.x + dir * 90, vx: dir }),
      hit,
    )
  }
  if (dive.left > 0)
    return at < DIVE.pause ? go({}) : go({ stage: "rise", at: 0, from: dive.x })
  return at < (s.power === 2 ? DIVE.ultimateStuck : DIVE.stuck)
    ? go({})
    : attackOver({ ...s, x: clamp(dive.x, 380, 900) }, context)
}
const stepAttack = (s: War, context: Context): War => {
  if (s.dive) return stepDive(s, s.dive, context)
  const count = COUNT[s.kid][s.power],
    { roll, player } = context
  let now = s
  if (s.kid === "abstract") {
    if (s.t === 1)
      now = BOBS.slice(0, count).reduce(
        (all, { x, long, side }) =>
          spawn(all, "bob", {
            a: x,
            b: long,
            vx: BOB.amp * side,
            vy: BOB.turn,
            hp: BOB.life,
          }),
        { ...s, spawned: count },
      )
  } else if (s.kid === "real") {
    const every = s.power === 2 ? PAW.ultimateEvery : PAW.every
    if (s.spawned < count && s.t % every === 1)
      now = {
        ...paw(s, roll(2) === 0, s.spawned % 2 ? 1 : -1),
        spawned: s.spawned + 1,
      }
  } else if (
    s.spawned < count &&
    s.t % (s.power === 2 ? TOOTH.ultimateEvery : TOOTH.every) === 1
  ) {
    const { x, y } = poseOf(s),
      dir = player.x < x ? -1 : 1
    now = {
      ...tooth(s, x, y, s.spawned % 3 === 2 ? -dir : dir, 2 + roll(4)),
      spawned: s.spawned + 1,
    }
  }
  return now.spawned >= count && !now.things.some((one) => !isSmall(one))
    ? attackOver(now, context)
    : now
}
/** One quick turn of a kid while all four draw at once. */
const quick = (s: War, kid: Style, { player, roll }: Context): War => {
  const now: War = {
      ...s,
      kid,
      turns: [kid, ...s.turns].slice(0, 4),
      was: s.kid,
      since: s.clock,
      t: 0,
      attacks: s.attacks + 1,
    },
    side = player.x < PAGE_WIDTH / 2 ? 1 : -1
  if (kid === "anime")
    return [0, 1, 2].reduce(
      (all, i) =>
        spawn(all, "meteor", {
          x: clamp(player.x + [0, -210, 210][i], 50, 1230),
          t: -i * 13,
        }),
      now,
    )
  if (kid === "abstract")
    return spawn(now, "bob", {
      a: PAGE_WIDTH / 2,
      b: BOB.long + 20,
      vx: BOB.passAmp * side,
      vy: BOB.passTurn,
      hp: Math.round(Math.PI / BOB.passTurn),
    })
  if (kid === "real") return paw(now, roll(2) === 0, -side)
  return [0, 1].reduce(
    (all, i) =>
      tooth(all, PAGE_WIDTH / 2 + side * (120 + i * 120), 300, side, 2 + i * 2),
    now,
  )
}

// ---- One step
const stepParts = (s: War, context: Context): War => {
  let now = s
  const long = isMess(s) ? DRAWS.mess : DRAWS.calm
  for (const id of PARTS) {
    const part = now.parts[id]
    if (!part.next) {
      if (part.wear > 0 && s.clock % MENDS === 0)
        now = {
          ...now,
          parts: { ...now.parts, [id]: { ...part, wear: part.wear - 1 } },
        }
      continue
    }
    if (part.at + 1 < long) {
      now = {
        ...now,
        parts: { ...now.parts, [id]: { ...part, at: part.at + 1 } },
      }
      continue
    }
    now = crowned({ ...now, parts: { ...now.parts, [id]: drawnBy(part.next) } })
    now = showOff(now, id, part.next, context)
  }
  return now
}
const step = (before: War, context: Context): War => {
  const { player } = context
  let s: War = {
    ...before,
    t: before.t + 1,
    clock: before.clock + 1,
    look: player.x,
    ow: Math.max(0, before.ow - 1),
    things: before.things.flatMap((one) => stepThing(one, context) ?? []),
  }
  if (s.mood === "end") return s
  if (s.hp <= 0) return { ...s, mood: "end", t: 0, things: [], dive: null }
  if (s.mood === "intro") return s.t >= TIMES.intro ? stand(s, context) : s
  s = stepParts(s, context)
  if (s.mood === "stand") {
    if (s.hp <= HP * MESS_AT && s.isRubbed)
      return { ...s, mood: "swell", t: 0, things: [] }
    if (s.hp <= HP * ERASER_AT && !s.isRubbed)
      return {
        ...s,
        mood: "eraser",
        t: 0,
        spawned: 0,
        things: [],
        isRubbed: true,
      }
    // Back to the middle, so that both of its ends can be reached.
    s = { ...s, x: s.x + clamp(PAGE_WIDTH / 2 - s.x, -4, 4) }
    if (s.t < (s.isRubbed ? TIMES.lateStand : TIMES.stand)) return s
    const count = countOf(s.parts, s.boss),
      power = count >= 4 ? 2 : count === 3 || s.isRubbed ? 1 : 0
    const next: War = { ...s, mood: "tell", t: 0, kid: s.boss, power }
    return power < 2
      ? next
      : {
          ...next,
          parts: Object.fromEntries(
            PARTS.map((id) => [
              id,
              s.parts[id].owner === s.boss
                ? { ...s.parts[id], next: null, wear: 0 }
                : { ...s.parts[id], next: s.boss, at: 0 },
            ]),
          ) as War["parts"],
        }
  }
  if (s.mood === "tell")
    return s.t < (s.power === 2 ? TIMES.ultimateTell : TIMES.tell)
      ? s
      : {
          ...s,
          mood: "attack",
          t: 0,
          spawned: 0,
          attacks: s.attacks + 1,
          dive:
            s.kid === "anime"
              ? {
                  left: COUNT.anime[s.power],
                  stage: "rise",
                  at: 0,
                  x: s.x,
                  from: s.x,
                }
              : null,
        }
  if (s.mood === "attack") return stepAttack(s, context)
  if (s.mood === "eraser") {
    const rubber = s.things.find(({ kind }) => kind === "eraser")
    if (!rubber)
      return s.spawned >= ERASER.times
        ? stand(s, context)
        : {
            ...spawn(s, "eraser", { x: player.x, a: player.x }),
            spawned: s.spawned + 1,
          }
    if (rubber.t !== ERASER.follow + ERASER.lock + ERASER.fall) return s
    // Whatever is in its way is isRubbed out, and whoever is quickest draws on the empty place.
    const under = new Set(
      shapesOf(s)
        .filter((shape) => {
          const box = pieceBox(shape)
          return (
            box.left < rubber.x + ERASER.half &&
            box.left + box.width > rubber.x - ERASER.half
          )
        })
        .map(idOf),
    )
    if (under.size === 0) return s
    return [...under].reduce(
      (now, id) => ({
        ...now,
        ow: 20,
        hp: Math.max(1, now.hp - HURT.erased),
        parts: {
          ...now.parts,
          [id]: {
            ...now.parts[id],
            wear: 0,
            next: after(now.parts[id].owner),
            at: -46,
          },
        },
      }),
      { ...s, isSorry: true },
    )
  }
  if (s.mood === "swell") {
    if (s.t === TIMES.silence)
      s = PARTS.reduce(
        (now, id, i) => grab(now, id, after(now.parts[id].owner, 1 + (i % 3))),
        s,
      )
    return {
      ...s,
      x: s.x + clamp((s.isTurned ? 560 : 720) - s.x, -3, 3),
      ...(s.t >= TIMES.silence + TIMES.swell
        ? { mood: "mess" as const, t: 60, spawned: 0 }
        : {}),
    }
  }
  if (s.t < (s.hp < HP * TURNS.lastAt ? TURNS.last : TURNS.mess)) return s
  // Whoever has many parts goes often, but nobody twice in a row, and whoever has waited pushes in.
  const wants = (style: Style) => {
    const ago = s.turns.indexOf(style)
    return ago === 0
      ? -1
      : countOf(s.parts, style) + (ago < 0 ? 4 : ago) * PUSHES
  }
  return quick(s, STYLES.toSorted((a, b) => wants(b) - wants(a))[0], context)
}

const hit = (s: War, id: string): War => {
  if (id.startsWith("t")) {
    const which = Number(id.slice(1))
    if (!Number.isNaN(which))
      return {
        ...s,
        things: s.things.map((one) =>
          one.id === which && (one.kind === "tooth" || one.kind === "eye")
            ? { ...one, hp: one.hp - 1 }
            : one,
        ),
      }
  }
  if (s.mood === "end") return s
  if (id === "more") return { ...s, hp: s.hp - HURT.part, ow: 4 }
  const which = id as PartId,
    part = s.parts[which],
    worn = part.wear + 1
  const harm = isSoft(s, which)
    ? s.power === 2
      ? HURT.ultimate
      : HURT.soft
    : HURT.part
  const now = { ...s, hp: Math.max(isMess(s) ? 0 : 1, s.hp - harm), ow: 4 }
  // Nothing can be taken from somebody in the middle of their ultimate.
  if (part.next || isUltimate(s)) return now
  return {
    ...now,
    parts: {
      ...s.parts,
      [which]:
        worn >= (isMess(s) ? WEAR.mess : WEAR.calm)
          ? { ...part, wear: worn, next: after(part.owner), at: 0 }
          : { ...part, wear: worn },
    },
  }
}
const targets = (s: War) => {
  if (s.mood === "intro" || s.mood === "end") return []
  const small = s.things.flatMap((one) => {
    const at =
      one.kind === "tooth" || one.kind === "eye" || one.kind === "bob"
        ? thingBox(one)
        : null
    return at && at.box.top + at.box.height > 0
      ? [{ id: `t${one.id}`, box: at.box }]
      : []
  })
  const tiger = shapesOf(s).map((shape) => ({
    id: idOf(shape) as string,
    box: pieceBox(shape),
  }))
  return [
    ...small,
    ...tiger.toSorted(
      (a, b) => Number(a.id === "body") - Number(b.id === "body"),
    ),
    ...moreHeads(s).map((shape) => ({ id: "more", box: pieceBox(shape) })),
  ]
}
const hazards = (s: War): Box[] => {
  if (s.mood === "end") return []
  const tiger =
    s.dive &&
    (s.dive.stage === "fall" || (s.dive.stage === "stuck" && s.dive.at < 4))
      ? [boxAround(s.dive.x, poseOf(s).y, DIVE.half * 2, 330)]
      : []
  return [
    ...tiger,
    ...s.things.flatMap((one) => {
      const at = thingBox(one)
      return at?.live ? [at.box] : []
    }),
  ]
}

/** What was not so before, and is now. */
const news = (before: War, after: War): News => {
  const events: GameEvent[] = []
  const isNow = (check: (s: War) => boolean) => check(after) && !check(before)
  const owned = (s: War) => PARTS.map((id) => s.parts[id].owner).join()
  const drawing = (s: War) =>
    PARTS.filter((id) => s.parts[id].next && s.parts[id].at >= 0).length
  const fresh = after.things.filter(({ id }) => id >= before.ids)
  const reaches = (kind: Kind, t: number) =>
    after.things.some((one) => one.kind === kind && one.t === t)
  if (
    drawing(after) > drawing(before) ||
    isNow(({ mood, t }) => mood === "intro" && t > 14)
  )
    events.push("scribble")
  if (
    after.boss !== before.boss ||
    isNow(({ mood, power }) => mood === "tell" && power === 2)
  )
    events.push("evolve")
  if (isNow(({ mood }) => mood === "tell"))
    events.push(
      after.kid === "real"
        ? "growl"
        : after.kid === "abstract"
          ? "creak"
          : after.kid === "weird"
            ? "gurgle"
            : "charge",
    )
  if (isNow(({ dive }) => dive?.stage === "rise")) events.push("zip")
  if (isNow(({ dive }) => dive?.stage === "fall")) events.push("beam")
  if (isNow(({ dive }) => dive?.stage === "stuck")) events.push("crash")
  if (reaches("paw", PAW.wind)) events.push("roar")
  if (reaches("slash", SLASH.mark)) events.push("chomp")
  if (reaches("meteor", METEOR.mark + METEOR.fall)) events.push("slam")
  if (fresh.some(({ kind }) => kind === "tooth" || kind === "eye"))
    events.push("pop")
  if (fresh.some(({ kind }) => kind === "star" || kind === "block"))
    events.push("throw")
  if (reaches("eraser", ERASER.follow + ERASER.lock + ERASER.fall))
    events.push("slam", "rustle")
  if (isNow(({ mood, t }) => mood === "swell" && t > TIMES.silence))
    events.push("inhale")
  if (isNow(({ mood }) => mood === "mess")) events.push("roar")
  if (isNow(({ mood, t }) => mood === "end" && t > 60))
    events.push("bleugh", "crash")
  if (isNow(({ mood, t }) => mood === "end" && t > 128)) events.push("scribble")
  const beat = isNow(({ clock }) => clock > 3)
    ? "all"
    : isNow(({ mood, power }) => mood === "tell" && power === 2)
      ? "whole"
      : isNow(({ mood }) => mood === "eraser")
        ? "rubOut"
        : isNow(({ isSorry }) => isSorry)
          ? "rubbedOut"
          : isNow(({ mood, t }) => mood === "swell" && t >= TIMES.silence)
            ? "bigger"
            : isNow(({ mood, t }) => mood === "end" && t >= 60)
              ? "broke"
              : isNow(({ mood, t }) => mood === "end" && t >= 215)
                ? "fridge"
                : after.clock > TIMES.intro + 60 &&
                    owned(after) !== owned(before)
                  ? "grabbing"
                  : undefined
  return { events, beat }
}

const SILENT: Cue = { lead: null, wild: 0 }
const cue = (s: War): Cue => {
  const { mood, t, dive, power } = s
  if (mood === "end") return t < 128 ? SILENT : { lead: "all", wild: 0.15 }
  if (mood === "intro") return { lead: "all", wild: 0.5 }
  if (mood === "swell") {
    return t < TIMES.silence ? SILENT : { lead: "all", wild: 0.9 }
  }
  if (mood === "mess") return { lead: "all", wild: 1 }
  if (mood === "eraser") return s.isSorry ? { lead: "all", wild: 0.7 } : SILENT
  // Nobody dares to play while it hangs there.
  if (dive?.stage === "hang" && dive.at > DIVE.follow) return SILENT
  const isBusy = mood === "attack" || mood === "tell"
  const extra = (s.isRubbed ? 0.2 : 0) + (mood === "attack" ? 0.1 : 0)
  return {
    lead: isBusy ? s.kid : s.boss,
    wild: Math.min(1, 0.2 + power * 0.2 + extra),
  }
}

export const WAR: Duel<War> = {
  create: () => ({
    hp: HP,
    mood: "intro",
    t: 0,
    x: 800,
    isTurned: false,
    clock: 0,
    look: 260,
    parts: {
      head: drawnBy("anime"),
      front: drawnBy("real"),
      hind: drawnBy("weird"),
      tail: drawnBy("anime"),
      body: drawnBy("abstract"),
    },
    boss: "anime",
    since: 0,
    was: "anime",
    turns: [],
    kid: "anime",
    power: 0,
    spawned: 0,
    attacks: 0,
    dive: null,
    things: [],
    ids: 0,
    isRubbed: false,
    ow: 0,
    isSorry: false,
  }),
  step,
  hazards,
  targets,
  hit,
  // It isn't over before all four have made up.
  health: (s) =>
    s.mood === "end"
      ? s.t >= TIMES.end
        ? 0
        : 0.001
      : Math.max(0.001, s.hp / HP),
  land: () => ({ pits: [], platforms: [] }),
  news,
  cue,
}
