import { boxAround, type Box } from "./box"
import type { Duel, News, Target } from "./duel"
import type { GameEvent } from "./game"
import { GROUND_Y } from "./terrain"

/*
 * Benji's tiger as large as a house, on six legs. Shoot the legs from under one side, and
 * it falls to that side. Which one is up to the player: on its face its eye is in reach,
 * but all that lives in its mouth falls out. On its bottom there is little to gain, but it
 * is quiet. Then Waldo gives it legs on its back too, so that it can't fall over: now it
 * rolls over and walks on upside down, with its eye hanging where anybody can shoot it.
 */

// Numbers to tune.
const HP = 400
/** Before and after it has legs on both sides. */
const LEG_HP = 18
const NEW_LEG_HP = 8
/** The side that was shot at lately gives way faster, and the other recovers: whoever goes for one side gets it. */
const WANTED_SIDE = 2
const HEAL_EVERY = 16
/** What one hit adds to what "lately" means: after some eight hits it has changed its mind. */
const FOCUS = 0.12
/** How far it leans when one side is all gone, and how much it wobbles then. */
const LEAN = { most: 0.2, wobble: 0.035 }
/** From this lean on it knows where it will land. */
export const AFRAID = 0.055
const LOOSE_HP = 5
/** More than these would be a crowd: the oldest runs off the page. */
const LOOSE_MOST = 2
/** What a bullet does. */
const EYE = {
  high: 1,
  faceDown: 4,
  bottomDown: 2,
  hanging: 2,
  dizzy: 4,
  stuck: 4,
}
/** Its skin too, for a moment after it rolled over: rolling it pays. */
const DIZZY_SKIN = 2
/** With a stomach ache it is sore all over: the reward for shooting both lodgers back in. */
const STOMACH_ACHE = 3
const BODY_Y = 215
export const FEET = [-235, -145, -55, 55, 145, 235] as const
/** It stays this far from the edges, so that whoever is in a corner has room there. */
const ROOM = { left: 480, right: 800 }
/** It may fall further than it walks: it gets up nearer the middle again. */
const ROOM_TO_FALL = { left: 385, right: 895 }
/** Upside down its eye hangs beside it, and has to stay on the page. */
const ROOM_OVER = { left: 500, right: 780 }
/** Whoever is this near an edge is in a corner. */
const CORNER = 260
const isCornered = (x: number) => Math.min(x, 1280 - x) < CORNER
const SHOE = { width: 78, height: 96 }
const REST = { first: 36, second: 16 }
export const STOMP = {
  up: 24,
  hold: 32,
  slam: 6,
  after: 8,
  height: 165,
  reach: 230,
  follow: 15,
}
export const MARCH = {
  beats: 4,
  up: 36,
  drop: 7,
  after: 6,
  stride: 92,
  height: 130,
}
export const LICK = {
  ready: 44,
  speed: 15,
  far: 520,
  curl: 20,
  width: 96,
  height: 44,
}
export const PEEK = { open: 100, hp: 2, sore: 2, choke: 100 }
/** At the end of its roll it kisses the ground and is stuck for `hold`: harmless, and sore. */
export const WRECK = {
  ready: 46,
  speed: 16,
  hold: 54,
  back: 10,
  far: 470,
  size: 104,
  y: 520,
  stuckY: 462,
}
export const SPEW = {
  ready: 40,
  every: 9,
  count: 9,
  after: 50,
  rise: 26,
  mark: 38,
  spread: 110,
}
/** Long enough to run out from under it, from anywhere. */
export const TEETER = 92
/** It hurts where its body is drawn, from when it comes down fast. */
export const FALL = { steps: 17, hurtsFrom: 9, reach: 220, dust: 235 }
/** Its body for what it falls on, cut in slices: a little smaller than it looks. */
const SLICES = {
  at: [-180, -108, -36, 36, 108, 180],
  half: 34,
  high: 74,
  head: 118,
}
const DOWN = { face: 125, bottom: 100 }
export const RISE = 46
const DIZZY = 64
/** It squats while Waldo draws, so that its new legs fit on the page. */
export const CHEAT = { reel: 46, each: 17, after: 40, squat: 92 }
/** The legs that Waldo drew on its other side, short enough for the page. */
const TOP_LEG = { drawn: 165, long: 158, rolling: 365 }
export const END = { drop: 17, steps: 165 }
export const LOOSE = {
  wake: 42,
  crouch: 34,
  leap: 32,
  hops: 5,
  high: 135,
  far: 240,
  run: 10,
}
export const LODGER = {
  teethHp: 7,
  flyerHp: 6,
  noseHp: 9,
  wake: 34,
  teethSpeed: 7.5,
  flyerReady: 64,
  flyerSpeed: 9,
  flyerY: 508,
  swell: 66,
  snotSpeed: 8,
}

type Side = -1 | 1
type Mood =
  | "rest"
  | "stomp"
  | "march"
  | "lick"
  | "lodgers"
  | "choke"
  | "wreck"
  | "spew"
  | "teeter"
  | "fall"
  | "down"
  | "rise"
  | "dizzy"
  | "cheat"
  | "end"
export type Kind = "teeth" | "flyer" | "nose" | "snot" | "drop"
/** `x` is where its shoe is, `up` how high above the ground. */
type Leg = Readonly<{ hp: number; x: number; up: number; ache: number }>
export type Loose = Readonly<{
  id: number
  slot: number
  x: number
  up: number
  hp: number
  t: number
  hop: number
  from: number
  to: number
  flat: number
  isLeaving: boolean
}>
type Critter = Readonly<{
  id: number
  kind: Kind
  x: number
  y: number
  vx: number
  vy: number
  t: number
  hp: number
  isGrounded: boolean
}>
type Peeker = Readonly<{ kind: Kind; hp: number }>
export type Toppler = Readonly<{
  hp: number
  clock: number
  mood: Mood
  t: number
  last: Mood
  x: number
  /** Whether the drawing is mirrored, and whether it stands on its back. Together they say where its head is. */
  isFlipped: boolean
  isOver: boolean
  isCheated: boolean
  legs: readonly Leg[]
  loose: readonly Loose[]
  critters: readonly Critter[]
  peekers: readonly Peeker[]
  side: Side
  leg: number
  times: number
  /** The side that the player shoots at lately, from -1 to 1. */
  focus: number
  /** The moves it has shown, this way up: first each once. */
  shown: readonly Mood[]
  /** Where its body was when it had enough. */
  wasAt: Readonly<{ x: number; y: number; turn: number }>
  /** Where its body is after the fall, and how far its head has flown or its tongue has gone. */
  landing: number
  reach: number
  ache: number
  nextId: number
}>

export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) =>
  a + (b - a) * clamp(t, 0, 1)
export const ease = (t: number) => {
  const c = clamp(t, 0, 1)
  return c * c * (3 - 2 * c)
}
const sideOf = (slot: number): Side => (slot < 3 ? -1 : 1)
const roomOf = (s: Toppler) => (s.isOver ? ROOM_OVER : ROOM)
/** The side that its head is at. */
export const frontOf = (s: Toppler): Side => (s.isFlipped !== s.isOver ? 1 : -1)
const isFalling = ({ mood }: Toppler) => mood === "teeter" || mood === "fall"
const home = (s: Toppler, slot: number) => s.x + FEET[slot]
const freshLegs = (x: number, hp = LEG_HP): Leg[] =>
  FEET.map((foot) => ({ hp, x: x + foot, up: 0, ache: 0 }))
const go = (s: Toppler, mood: Mood, more: Partial<Toppler> = {}): Toppler => ({
  ...s,
  mood,
  t: 0,
  last: s.mood === "rest" ? s.last : s.mood,
  reach: 0,
  ...more,
})

const create = (): Toppler => ({
  hp: HP,
  clock: 0,
  mood: "rest",
  t: -40,
  last: "rest",
  x: 800,
  isFlipped: false,
  isOver: false,
  isCheated: false,
  legs: freshLegs(800),
  loose: [],
  critters: [],
  peekers: [],
  side: -1,
  leg: 0,
  times: 0,
  focus: 0,
  shown: [],
  wasAt: { x: 800, y: 215, turn: 0 },
  landing: 0,
  reach: 0,
  ache: 0,
  nextId: 1,
})

// Where its parts are.
const strength = (s: Toppler, side: Side) =>
  s.legs.reduce(
    (sum, l, i) => sum + (sideOf(i) === side ? Math.max(0, l.hp) : 0),
    0,
  )
/** Where it is about to fall, from -1 to 1: to where its legs are weaker. */
const tips = (s: Toppler) =>
  clamp(
    (strength(s, -1) - strength(s, 1)) /
      (3 * (s.isCheated ? NEW_LEG_HP : LEG_HP)),
    -1,
    1,
  )
/** It leans to where legs are weak, and wobbles more the further it leans, so that one sees which way it will go. */
export const lean = (s: Toppler) =>
  tips(s) * (LEAN.most + Math.sin(s.clock / 4) * LEAN.wobble)
/** Its body: the middle, and how far it has turned. */
export const bodyAt = (s: Toppler): { x: number; y: number; turn: number } => {
  const base = s.isOver ? Math.PI : 0,
    bob = Math.sin(s.clock / 13) * 4,
    side = s.side
  if (s.mood === "teeter") {
    const k = s.t / TEETER
    return {
      x: s.x + side * 34 * k,
      y: BODY_Y + 8 * k,
      turn: base + side * (0.14 + 0.16 * k + Math.sin(s.t / 3.2) * 0.05),
    }
  }
  if (s.mood === "fall") {
    const k = (s.t / FALL.steps) ** 2
    if (s.isCheated)
      return {
        x: mix(s.x + side * 34, s.landing, k),
        y: BODY_Y + Math.sin(k * Math.PI) * 110,
        turn: base + side * mix(0.3, Math.PI, k),
      }
    return {
      x: mix(s.x + side * 34, s.landing, k),
      y: mix(BODY_Y, 478, k),
      turn: side * 0.3,
    }
  }
  if (s.mood === "down")
    return {
      x: s.landing,
      y: 478 + Math.max(0, 10 - s.t) * Math.sin(s.t * 1.4),
      turn: side * 0.3,
    }
  if (s.mood === "rise") {
    const k = ease(s.t / RISE)
    return {
      x: mix(s.landing, s.x, k),
      y: mix(478, BODY_Y, k),
      turn: side * 0.3 * (1 - k),
    }
  }
  if (s.mood === "end") {
    const k = Math.min(1, s.t / END.drop) ** 2
    return {
      x: s.wasAt.x,
      y: mix(s.wasAt.y, s.isOver ? 466 : 484, k),
      turn: mix(s.wasAt.turn, base, k),
    }
  }
  const cheating = CHEAT.reel + CHEAT.each * 6 + CHEAT.after
  const squat =
    s.mood === "cheat"
      ? CHEAT.squat *
        ease((s.t - 12) / 26) *
        (1 - ease((s.t - cheating + 22) / 20))
      : 0
  const shake =
    s.mood === "cheat" && s.t < CHEAT.reel ? Math.sin(s.t * 1.1) * 0.05 : 0
  const crouch =
    s.mood === "spew"
      ? s.t < SPEW.ready
        ? 34 * ease(s.t / SPEW.ready)
        : -14
      : 0
  return {
    x: s.x,
    y: BODY_Y + bob + crouch + squat,
    turn:
      base +
      lean(s) +
      shake +
      (s.mood === "dizzy" ? Math.sin(s.t / 6) * 0.05 : 0),
  }
}
/** A place on its body, as in the drawing where it looks to the left. */
export const on = (s: Toppler, lx: number, ly: number, body = bodyAt(s)) => {
  const x = s.isFlipped ? -lx : lx,
    c = Math.cos(body.turn),
    n = Math.sin(body.turn)
  return { x: body.x + x * c - ly * n, y: body.y + x * n + ly * c }
}
const HANG_Y = 456
export const headAt = (s: Toppler): { x: number; y: number; turn: number } => {
  const body = bodyAt(s),
    neck = on(s, -232, -12, body),
    front = frontOf(s)
  if (s.mood === "teeter" || s.mood === "fall") {
    const hung = s.isOver ? 1 - (s.mood === "fall" ? s.t / FALL.steps : 0) : 0
    return {
      x: neck.x,
      y: Math.min(488, mix(neck.y, HANG_Y, hung)),
      turn: body.turn,
    }
  }
  if (s.mood === "end")
    return {
      x: s.isOver ? s.wasAt.x + front * 250 : neck.x,
      y: s.isOver ? mix(HANG_Y, 500, s.t / END.drop) : Math.min(480, neck.y),
      turn: body.turn,
    }
  if (s.mood === "down" && s.side === front)
    return { x: neck.x, y: 488, turn: body.turn }
  if (!s.isOver)
    return {
      x: neck.x,
      y: neck.y,
      turn: body.turn + Math.sin(s.clock / 19) * 0.05,
    }
  const x = s.x + front * 250,
    hang = s.mood === "dizzy" ? ease(s.t / 26) : 1
  if (s.mood === "wreck") {
    const back = ease(s.t / WRECK.ready)
    if (s.t < WRECK.ready)
      return {
        x: x - s.side * 78 * back + Math.sin(s.t * 1.3) * 4 * back,
        y: HANG_Y - 60 * back,
        turn: Math.PI + s.side * 0.5 * back,
      }
    if (s.times > 0) {
      const far = x + s.side * s.reach,
        back = s.t - s.times < WRECK.hold ? 1 : clamp(s.reach / 260, 0, 1)
      return {
        x: far,
        y: mix(HANG_Y, WRECK.stuckY, back),
        turn: Math.PI * (1 - back),
      }
    }
    const k = clamp(s.reach / 90, 0, 1)
    return {
      x: x + s.side * (s.reach - 78 * (1 - k)),
      y: mix(HANG_Y - 60, WRECK.y, k),
      turn: Math.PI + (s.side * s.reach) / 74,
    }
  }
  return {
    x: x + Math.sin(s.clock / 17) * 10 * hang,
    y: mix(neck.y, HANG_Y, hang),
    turn: Math.PI + Math.sin(s.clock / 17) * 0.08,
  }
}
export const mouthAt = (s: Toppler) => on(s, 5, 26)
const PEEKING = [-62, 74] as const
export const peekerAt = (s: Toppler, i: number) => ({
  x: mouthAt(s).x + PEEKING[i],
  y:
    mouthAt(s).y +
    78 * ease(Math.min(s.t, 14) / 14) +
    Math.sin(s.clock / 5 + i * 2) * 4,
})

// What comes out of it.
const critter = (
  s: Toppler,
  kind: Kind,
  x: number,
  y: number,
  vx: number,
  vy: number,
): Toppler => {
  const hp =
    kind === "teeth"
      ? LODGER.teethHp
      : kind === "flyer"
        ? LODGER.flyerHp
        : kind === "nose"
          ? LODGER.noseHp
          : 1
  return {
    ...s,
    nextId: s.nextId + 1,
    critters: [
      ...s.critters,
      { id: s.nextId, kind, x, y, vx, vy, t: 0, hp, isGrounded: false },
    ],
  }
}
export const HALF: Record<Kind, number> = {
  teeth: 27,
  flyer: 24,
  nose: 32,
  snot: 21,
  drop: 23,
}
const stepCritter = (c: Critter, playerX: number): Critter | null => {
  const t = c.t + 1,
    now = { ...c, t }
  if (c.x < -80 || c.x > 1360) return null
  if (c.kind === "flyer") {
    // First to the far edge, so that it is seen before it crosses.
    if (t < LODGER.flyerReady)
      return {
        ...now,
        x: c.x + ((c.vx > 0 ? 45 : 1235) - c.x) * 0.075,
        y: c.y + (LODGER.flyerY - c.y) * 0.075,
      }
    return { ...now, x: c.x + c.vx, y: LODGER.flyerY }
  }
  if (c.kind === "drop") {
    const fallAt = SPEW.rise + SPEW.mark
    if (t < SPEW.rise) return { ...now, y: c.y - 17 }
    if (t < fallAt) return { ...now, x: c.vx, y: -40 }
    return c.y > GROUND_Y - 20
      ? null
      : { ...now, y: Math.min(GROUND_Y - 18, c.y + 19) }
  }
  if (!c.isGrounded) {
    const y = c.y + c.vy,
      floor = GROUND_Y - HALF[c.kind]
    if (y < floor)
      return { ...now, x: clamp(c.x + c.vx, 40, 1240), y, vy: c.vy + 0.6 }
    return {
      ...now,
      y: floor,
      vx:
        c.kind === "teeth"
          ? (playerX < c.x ? -1 : 1) * LODGER.teethSpeed
          : c.kind === "snot"
            ? c.vx
            : 0,
      vy: 0,
      t: 0,
      isGrounded: true,
    }
  }
  if (c.kind === "teeth")
    return t < LODGER.wake ? now : { ...now, x: c.x + c.vx }
  if (c.kind === "snot") return { ...now, x: c.x + c.vx }
  return t > LODGER.swell + 20 ? null : now
}
const stepLoose = (l: Loose, playerX: number): Loose | null => {
  if (l.flat > 0) return l.flat > 40 ? null : { ...l, flat: l.flat + 1 }
  const t = l.t + 1
  // It has a life of its own now, and hurts nobody anymore.
  if (l.isLeaving) {
    const x = l.x + (l.x < l.from ? -1 : 1) * LOOSE.run
    return x < -60 || x > 1340
      ? null
      : { ...l, t, x, up: Math.abs(Math.sin(t / 5)) * 34 }
  }
  if (l.hop < 0)
    return t < LOOSE.wake
      ? { ...l, t, up: Math.max(0, l.up - 6) }
      : { ...l, t: 0, hop: 0, up: 0 }
  // It gives up on whoever is in a corner.
  if (l.hop >= LOOSE.hops || (t === 1 && isCornered(playerX))) return leave(l)
  if (t === 1)
    return {
      ...l,
      t,
      from: l.x,
      to: clamp(
        playerX,
        Math.max(30, l.x - LOOSE.far),
        Math.min(1250, l.x + LOOSE.far),
      ),
    }
  if (t <= LOOSE.crouch) return { ...l, t }
  const k = (t - LOOSE.crouch) / LOOSE.leap
  if (k >= 1) return { ...l, t: 0, hop: l.hop + 1, x: l.to, up: 0 }
  return { ...l, t, x: mix(l.from, l.to, k), up: LOOSE.high * 4 * k * (1 - k) }
}
/** Off the page, to the nearer side: `from` is what it runs away from. */
const leave = (l: Loose): Loose => ({
  ...l,
  isLeaving: true,
  t: 0,
  from: l.x < 640 ? 9999 : -9999,
  to: l.x < 640 ? -9999 : 9999,
})
/** Only one leaps at a time: the others wait for their turn. */
const stepAllLoose = (
  loose: readonly Loose[],
  playerX: number,
  /** Not while the rest of them is about to come down. */
  mayLeap: boolean,
): Loose[] => {
  const ready = (l: Loose) =>
    !l.isLeaving && l.flat === 0 && l.hop >= 0 && l.hop < LOOSE.hops
  let busy = !mayLeap || loose.some((l) => ready(l) && l.t > 0)
  return loose.flatMap((l) => {
    if (ready(l) && l.t === 0) {
      if (busy) return [l]
      busy = true
    }
    return stepLoose(l, playerX) ?? []
  })
}

// What it does.
export const KINDS: readonly Kind[] = ["teeth", "flyer", "nose"]
const FIRST: readonly Mood[] = ["stomp", "lodgers", "lick", "march"],
  FIRST_OVER: readonly Mood[] = ["wreck", "spew", "march", "stomp"]
const isChased = ({ loose }: Toppler) =>
  loose.some(({ flat, isLeaving }) => flat === 0 && !isLeaving)
const choose = (
  s: Toppler,
  playerX: number,
  roll: (max: number) => number,
): Toppler => {
  const can: Mood[] = (
    s.isOver
      ? ["stomp", "wreck", "spew", "march"]
      : ["stomp", "lick", "lodgers", "march"]
  ) as Mood[]
  const left = can.filter(
    (m) =>
      m !== s.last &&
      // Legs and lodgers at once would leave no way out.
      !(m === "lodgers" && (s.critters.length > 0 || isChased(s))) &&
      !(m === "march" && s.legs.filter((l) => l.hp > 0).length < 4),
  )
  // First each move once, then by chance.
  const fresh = (s.isOver ? FIRST_OVER : FIRST).find(
    (m) => !s.shown.includes(m) && left.includes(m),
  )
  let mood = fresh ?? left[roll(left.length)]
  // It keeps close: whoever is far from its feet makes it come.
  if (
    !fresh &&
    Math.abs(playerX - s.x) > 420 &&
    s.last !== "march" &&
    left.includes("march")
  )
    mood = "march"
  s = { ...s, shown: [...s.shown, mood] }
  if (mood === "stomp")
    return aimStomp(
      go(s, "stomp", { times: s.isCheated ? 4 : s.shown.length > 1 ? 3 : 2 }),
      playerX,
    )
  if (mood === "march") {
    const to: Side = playerX < s.x ? -1 : 1
    // It never walks up to whoever is in a corner, but lets them out.
    const side = isCornered(playerX) ? (-to as Side) : to
    return go(s, "march", {
      side:
        s.x + side * 60 < roomOf(s).left || s.x + side * 60 > roomOf(s).right
          ? (-side as Side)
          : side,
      times: MARCH.beats,
    })
  }
  if (mood === "lick") return go(s, "lick", { side: playerX < s.x ? -1 : 1 })
  if (mood === "wreck")
    return go(s, "wreck", {
      side: playerX < s.x + frontOf(s) * 250 ? -1 : 1,
      times: 0,
    })
  if (mood === "lodgers") {
    const first = roll(KINDS.length),
      second = (first + 1 + roll(KINDS.length - 1)) % KINDS.length
    return go(s, "lodgers", {
      peekers: [first, second].map((k) => ({ kind: KINDS[k], hp: PEEK.hp })),
    })
  }
  return go(s, mood)
}
const aimStomp = (s: Toppler, playerX: number): Toppler => {
  let leg = -1
  s.legs.forEach((l, i) => {
    if (
      l.hp > 0 &&
      (leg < 0 ||
        Math.abs(home(s, i) - playerX) < Math.abs(home(s, leg) - playerX))
    )
      leg = i
  })
  return { ...s, leg }
}
const setLeg = (s: Toppler, slot: number, more: Partial<Leg>): Toppler => ({
  ...s,
  legs: s.legs.map((l, i) => (i === slot ? { ...l, ...more } : l)),
})
const settle = (s: Toppler, but = -1): Toppler => ({
  ...s,
  legs: s.legs.map((l, i) =>
    i === but
      ? l
      : {
          ...l,
          x: l.x + (home(s, i) - l.x) * 0.18,
          up: Math.max(0, l.up - 14),
        },
  ),
})

/** A place on its body or its legs when it has turned: x and y as if it stood straight. */
const turnedAt = (s: Toppler, x: number, y: number) => {
  const body = bodyAt(s),
    tilt = body.turn - (s.isOver ? Math.PI : 0),
    c = Math.cos(tilt),
    n = Math.sin(tilt)
  return { x: body.x + x * c - y * n, y: body.y + x * n + y * c }
}
export const topFoot = (s: Toppler, i: number) => {
  const long =
    s.mood === "fall"
      ? TOP_LEG.rolling * ease(s.t / 6 + 0.4)
      : s.mood === "cheat"
        ? TOP_LEG.drawn
        : TOP_LEG.long
  return {
    x:
      FEET[i] * 0.95 +
      (s.mood === "fall" ? 0 : Math.sin(s.clock / 9 + i * 1.7) * 14),
    y: -long - (s.mood === "fall" ? 0 : Math.sin(s.clock / 11 + i * 2.1) * 10),
  }
}
/** What it falls with: its body in slices, its head, and the legs that it will stand on. */
const falling = (s: Toppler): Box[] => {
  const { turn } = bodyAt(s),
    c = Math.abs(Math.cos(turn)),
    n = Math.abs(Math.sin(turn)),
    h = headAt(s)
  const slices = SLICES.at.map((lx) => {
    const p = on(s, lx, 0)
    return boxAround(
      p.x,
      p.y,
      2 * (SLICES.half * c + SLICES.high * n),
      2 * (SLICES.high * c + SLICES.half * n),
    )
  })
  const feet = s.isCheated
    ? FEET.map((_, i) => {
        const f = topFoot(s, i),
          p = turnedAt(s, f.x, f.y)
        return boxAround(p.x, Math.min(p.y, GROUND_Y) - 40, 60, 80)
      }).filter((b) => b.top > 330)
    : []
  return [...slices, boxAround(h.x, h.y, SLICES.head, SLICES.head), ...feet]
}
/** All that it will cover on the ground. The shadow shows it. */
export const landingZone = (s: Toppler) => {
  const down = falling({ ...s, mood: "fall", t: FALL.steps }).filter(
    (b) => b.top + b.height > GROUND_Y - 90,
  )
  const left = Math.max(0, Math.min(...down.map((b) => b.left))),
    right = Math.min(1280, Math.max(...down.map((b) => b.left + b.width)))
  return { left, width: right - left }
}
/** Its legs swing out wide as it rolls, but it hurts only where its shadow is. */
const fallingInShadow = (s: Toppler): Box[] => {
  const zone = landingZone(s)
  return falling(s).flatMap((box) => {
    const left = Math.max(box.left, zone.left)
    const right = Math.min(box.left + box.width, zone.left + zone.width)
    return right > left ? [{ ...box, left, width: right - left }] : []
  })
}
/** Where it will stand on its back, it has to land as well. */
const landingOf = (s: Toppler, side: Side) => {
  const room =
    s.isCheated || s.mood === "cheat"
      ? s.isOver
        ? ROOM
        : ROOM_OVER
      : ROOM_TO_FALL
  return clamp(s.x + side * FALL.reach, room.left, room.right)
}
const canFall: readonly Mood[] = [
  "rest",
  "stomp",
  "march",
  "lick",
  "lodgers",
  "choke",
  "wreck",
  "spew",
]
const startCheat = (s: Toppler) =>
  go(s, "cheat", { loose: [], critters: [], peekers: [], legs: s.legs })

const step: Duel<Toppler>["step"] = (before, { player, roll }) => {
  let s: Toppler = {
    ...before,
    clock: before.clock + 1,
    t: before.t + 1,
    ache: Math.max(0, before.ache - 1),
    legs: before.legs.map((l) => (l.ache > 0 ? { ...l, ache: l.ache - 1 } : l)),
    loose: stepAllLoose(before.loose, player.x, !isFalling(before)),
    critters: before.critters.flatMap((c) => stepCritter(c, player.x) ?? []),
  }
  for (const c of s.critters)
    if (c.kind === "nose" && c.isGrounded && c.t === LODGER.swell)
      for (const way of [-1, 1])
        s = critter(
          s,
          "snot",
          c.x + way * 30,
          GROUND_Y - 24,
          way * LODGER.snotSpeed,
          0,
        )

  if (s.hp <= 1 && s.mood !== "end")
    return go(s, "end", {
      wasAt: bodyAt(s),
      critters: [],
      peekers: [],
      loose: [],
    })
  // The side that is left alone recovers.
  if (canFall.includes(s.mood) && s.clock % HEAL_EVERY === 0 && s.focus !== 0) {
    const strong = s.focus < 0 ? 1 : -1,
      most = s.isCheated ? NEW_LEG_HP : LEG_HP
    s = {
      ...s,
      legs: s.legs.map((l, i) =>
        sideOf(i) === strong && l.hp > 0 && l.hp < most && l.ache === 0
          ? { ...l, hp: l.hp + 1 }
          : l,
      ),
    }
  }
  // On fresh legs it is all open again.
  if (["rise", "dizzy"].includes(s.mood)) s = { ...s, focus: 0 }
  if (canFall.includes(s.mood)) {
    if (!s.isCheated && s.hp <= HP / 2) return startCheat(s)
    for (const side of [-1, 1] as const)
      if (!s.legs.some((l, i) => l.hp > 0 && sideOf(i) === side))
        return go(s, "teeter", {
          side,
          peekers: [],
          landing: landingOf(s, side),
        })
  }
  const t = s.t
  switch (s.mood) {
    case "rest":
      return t >= (s.isCheated ? REST.second : REST.first)
        ? choose(s, player.x, roll)
        : settle(s)
    case "stomp": {
      const l = s.legs[s.leg]
      // It was shot off while it was in the air.
      if (!l || l.hp <= 0) return go(s, "rest")
      s = settle(s, s.leg)
      const held = STOMP.up + STOMP.hold
      if (t <= STOMP.up) {
        const to = clamp(
          player.x,
          home(s, s.leg) - STOMP.reach,
          home(s, s.leg) + STOMP.reach,
        )
        return setLeg(s, s.leg, {
          x: l.x + clamp(to - l.x, -STOMP.follow, STOMP.follow),
          up: STOMP.height * ease(t / STOMP.up),
        })
      }
      if (t <= held) return s
      if (t <= held + STOMP.slam)
        return setLeg(s, s.leg, {
          up: STOMP.height * (1 - ((t - held) / STOMP.slam) ** 2),
        })
      if (t < held + STOMP.slam + STOMP.after) return s
      return s.times > 1
        ? aimStomp({ ...s, t: 0, times: s.times - 1 }, player.x)
        : go(s, "rest")
    }
    case "march": {
      const beat = s.times % 2,
        all = MARCH.up + MARCH.drop
      if (t <= MARCH.up)
        s = {
          ...s,
          x: clamp(
            s.x + (s.side * MARCH.stride) / MARCH.up,
            roomOf(s).left,
            roomOf(s).right,
          ),
        }
      s = {
        ...s,
        legs: s.legs.map((l, i) =>
          i % 2 !== beat
            ? l
            : {
                ...l,
                x: l.x + (marchTo(s, i) - l.x) * 0.2,
                up:
                  t <= MARCH.up
                    ? MARCH.height * ease(t / (MARCH.up - 8))
                    : MARCH.height *
                      Math.max(0, 1 - ((t - MARCH.up) / MARCH.drop) ** 2),
              },
        ),
      }
      if (t < all + MARCH.after) return s
      return s.times > 1 ? { ...s, t: 0, times: s.times - 1 } : go(s, "rest")
    }
    case "lick": {
      s = settle(s)
      if (t <= LICK.ready) return s
      if (s.reach < LICK.far)
        return { ...s, reach: s.reach + LICK.speed, times: t }
      return t - s.times > LICK.curl ? go(s, "rest") : s
    }
    case "lodgers": {
      s = settle(s)
      const left = s.peekers.filter((p) => p.hp > 0)
      // Whoever shoots both back in gives it a stomach ache.
      if (left.length === 0) return go(s, "choke", { peekers: [] })
      if (t < PEEK.open) return s
      s.peekers.forEach((p, i) => {
        if (p.hp > 0) {
          const at = peekerAt(s, i)
          s = critter(
            s,
            p.kind,
            at.x,
            at.y,
            p.kind === "flyer"
              ? (player.x > 640 ? 1 : -1) * LODGER.flyerSpeed
              : (i ? 1 : -1) * 2,
            -5,
          )
        }
      })
      return go(s, "rest", { peekers: [] })
    }
    case "choke":
      return t >= PEEK.choke ? go(s, "rest") : settle(s)
    case "wreck": {
      s = settle(s)
      if (t <= WRECK.ready) return { ...s, times: 0 }
      const far =
        s.side > 0
          ? Math.min(WRECK.far, 1220 - s.x - frontOf(s) * 250)
          : Math.min(WRECK.far, s.x + frontOf(s) * 250 - 60)
      if (s.times === 0)
        return s.reach >= far
          ? { ...s, times: t }
          : { ...s, reach: Math.min(far, s.reach + WRECK.speed) }
      if (t - s.times < WRECK.hold) return s
      return s.reach <= WRECK.back
        ? go(s, "rest")
        : { ...s, reach: Math.max(0, s.reach - WRECK.back) }
    }
    case "spew": {
      s = settle(s)
      const n = (t - SPEW.ready) / SPEW.every
      if (n >= 0 && Number.isInteger(n) && n < SPEW.count) {
        // One in two comes down on the player, the others beside.
        const to =
          n % 2 === 0
            ? player.x
            : player.x + (roll(2) ? 1 : -1) * (SPEW.spread + roll(160))
        const m = mouthAt(s)
        // What would be beyond the edge of the page does fall there, and not on who is beside it.
        s = critter(s, "drop", m.x, m.y - 30, to, 0)
      }
      return t > SPEW.ready + SPEW.count * SPEW.every + SPEW.after
        ? go(s, "rest")
        : s
    }
    case "teeter":
      return t >= TEETER
        ? go(s, "fall")
        : {
            ...s,
            legs: s.legs.map((l) => ({ ...l, up: Math.max(0, l.up - 14) })),
          }
    case "fall": {
      const zone = landingZone(s)
      if (t === FALL.steps - 2)
        s = {
          ...s,
          loose: s.loose.map((l) =>
            l.x > zone.left && l.x < zone.left + zone.width
              ? { ...l, flat: 1 }
              : l,
          ),
        }
      if (t < FALL.steps) return s
      if (s.isCheated) {
        const room = s.isOver ? ROOM : ROOM_OVER,
          x = clamp(s.landing, room.left, room.right)
        return go(
          {
            ...s,
            x,
            isOver: !s.isOver,
            shown: s.isOver ? s.shown : [],
            legs: freshLegs(x, NEW_LEG_HP),
          },
          "dizzy",
        )
      }
      const onFace = s.side === frontOf(s)
      // On its face, they fall out of its mouth, to both sides. Nigel always does.
      if (onFace) {
        const first = 2 - roll(2),
          m = mouthAt(s)
        s = critter(
          critter(s, KINDS[first], m.x - 60, m.y - 40, -5, -11),
          KINDS[(first + 1) % 3],
          m.x + 60,
          m.y - 40,
          5,
          -11,
        )
        s = {
          ...s,
          critters: s.critters.map((c) =>
            c.kind === "flyer" && c.t === 0
              ? { ...c, vx: (player.x > 640 ? 1 : -1) * LODGER.flyerSpeed }
              : c,
          ),
        }
      }
      return go(s, "down")
    }
    case "down":
      return t >= (s.side === frontOf(s) ? DOWN.face : DOWN.bottom)
        ? go(s, "rise", {
            x: clamp(s.landing, roomOf(s).left, roomOf(s).right),
            legs: freshLegs(clamp(s.landing, roomOf(s).left, roomOf(s).right)),
          })
        : s
    case "rise":
      return t >= RISE ? go(s, "rest", { isFlipped: player.x > s.x }) : s
    case "dizzy":
      return t >= DIZZY ? go(s, "rest") : s
    case "cheat": {
      s = settle(s)
      if (t < CHEAT.reel + CHEAT.each * 6 + CHEAT.after) return s
      // All those legs make it top-heavy: over it goes at once, to where the player has weakened it most.
      const side: Side =
        tips(s) < 0 ? -1 : tips(s) > 0 ? 1 : player.x < s.x ? -1 : 1
      return go(s, "teeter", {
        isCheated: true,
        side,
        landing: landingOf(s, side),
      })
    }
    case "end":
      return t >= END.steps ? { ...s, hp: 0 } : s
  }
}
export const marchTo = (s: Toppler, slot: number) =>
  clamp(
    s.x + s.side * MARCH.stride * Math.max(0, 1 - s.t / MARCH.up),
    roomOf(s).left,
    roomOf(s).right,
  ) + FEET[slot]

// What hurts.
const footBox = (x: number, up: number): Box => ({
  left: x - SHOE.width / 2,
  top: GROUND_Y - up - SHOE.height,
  width: SHOE.width,
  height: SHOE.height,
})
const isStomping = (s: Toppler, slot: number) => {
  if (s.legs[slot].hp <= 0) return false
  if (s.mood === "stomp") {
    const held = STOMP.up + STOMP.hold
    return slot === s.leg && s.t > held && s.t <= held + STOMP.slam + 2
  }
  return (
    s.mood === "march" &&
    slot % 2 === s.times % 2 &&
    s.t > MARCH.up &&
    s.t <= MARCH.up + MARCH.drop + 2
  )
}
export const lickTip = (s: Toppler) => ({
  x: s.x + s.side * (20 + s.reach),
  y: GROUND_Y - 22,
})
const hazards = (s: Toppler): Box[] => {
  const all: Box[] = s.legs.flatMap((l, i) =>
    isStomping(s, i) ? [footBox(l.x, l.up)] : [],
  )
  if (s.mood === "lick" && s.t > LICK.ready && s.reach < LICK.far) {
    const tip = lickTip(s)
    all.push(boxAround(tip.x, tip.y, LICK.width, LICK.height))
  }
  if (
    s.mood === "wreck" &&
    s.t > WRECK.ready &&
    s.times === 0 &&
    s.reach > 40
  ) {
    const h = headAt(s)
    all.push(boxAround(h.x, h.y, WRECK.size, WRECK.size))
  }
  if (s.mood === "fall" && s.t >= FALL.hurtsFrom)
    all.push(...fallingInShadow(s))
  if (s.mood === "dizzy" && s.t < 4)
    all.push(...s.legs.map((l) => footBox(l.x, 0)))
  // As it teeters, everybody only wants to get away, its own legs too.
  for (const l of isFalling(s) ? [] : s.loose)
    if (l.hop >= 0 && l.flat === 0 && !l.isLeaving)
      all.push(boxAround(l.x, GROUND_Y - l.up - 40, 42, 76))
  for (const c of s.critters) {
    if (c.kind === "teeth" && c.isGrounded && c.t >= LODGER.wake)
      all.push(boxAround(c.x, c.y, 44, 42))
    if (c.kind === "flyer" && c.t >= LODGER.flyerReady)
      all.push(boxAround(c.x, c.y, 42, 34))
    if (c.kind === "snot") all.push(boxAround(c.x, c.y, 34, 34))
    if (c.kind === "drop" && c.t > SPEW.rise + SPEW.mark)
      all.push(boxAround(c.x, c.y, 38, 40))
  }
  return all
}

// What can be shot.
const targets: Duel<Toppler>["targets"] = (s) => {
  const all: Target[] = []
  if (s.mood === "end") return all
  for (const l of s.loose)
    if (l.flat === 0 && !l.isLeaving)
      all.push({
        id: `loose${l.id}`,
        box: boxAround(l.x, GROUND_Y - l.up - 50, 46, 100),
      })
  for (const c of s.critters)
    if (c.kind !== "snot" && c.kind !== "drop")
      all.push({
        id: `critter${c.id}`,
        box: boxAround(c.x, c.y, HALF[c.kind] * 2, HALF[c.kind] * 2),
      })
  if (s.mood === "lodgers")
    s.peekers.forEach((p, i) => {
      if (p.hp > 0) {
        const at = peekerAt(s, i)
        all.push({ id: `peek${i}`, box: boxAround(at.x, at.y, 74, 76) })
      }
    })
  const isStanding = !["fall", "down", "rise"].includes(s.mood)
  if (isStanding)
    s.legs.forEach((l, i) => {
      if (l.hp > 0)
        all.push({
          id: `leg${i}`,
          box: {
            left: l.x - 23,
            top: 330 - Math.min(40, l.up),
            width: 46,
            height: GROUND_Y - 330 - Math.max(0, l.up - 40),
          },
        })
    })
  const h = headAt(s),
    b = bodyAt(s)
  all.push({ id: "head", box: boxAround(h.x, h.y, 158, 158) })
  all.push({ id: "body", box: boxAround(b.x, b.y, 440, 170) })
  return all
}
export const isStuck = (s: Toppler) =>
  s.mood === "wreck" && s.times > 0 && s.t - s.times < WRECK.hold
const eyeWorth = (s: Toppler) =>
  s.mood === "down"
    ? s.side === frontOf(s)
      ? EYE.faceDown
      : EYE.bottomDown
    : s.mood === "dizzy"
      ? EYE.dizzy
      : isStuck(s)
        ? EYE.stuck
        : s.mood === "choke"
          ? STOMACH_ACHE
          : s.isOver
            ? EYE.hanging
            : EYE.high
const hit: Duel<Toppler>["hit"] = (s, id) => {
  const hurt = (by: number, more: Partial<Toppler> = {}): Toppler => ({
    ...s,
    hp: Math.max(1, s.hp - by),
    ...more,
  })
  if (id === "head") return hurt(eyeWorth(s), { ache: 5 })
  if (id === "body")
    return hurt(
      s.mood === "choke" ? STOMACH_ACHE : s.mood === "dizzy" ? DIZZY_SKIN : 1,
      { ache: 5 },
    )
  const n = Number(id.replace(/\D/g, ""))
  if (id.startsWith("loose"))
    return {
      ...s,
      loose: s.loose.flatMap((l) =>
        l.id !== n ? l : l.hp > 1 ? { ...l, hp: l.hp - 1 } : [],
      ),
    }
  if (id.startsWith("critter"))
    return {
      ...s,
      critters: s.critters.flatMap((c) =>
        c.id !== n ? c : c.hp > 1 ? { ...c, hp: c.hp - 1 } : [],
      ),
    }
  if (id.startsWith("peek"))
    return hurt(PEEK.sore, {
      peekers: s.peekers.map((p, i) => (i === n ? { ...p, hp: p.hp - 1 } : p)),
    })
  const l = s.legs[n]
  // While Waldo draws, it stands: its legs hurt, but don't come off.
  const focus = clamp(s.focus + sideOf(n) * FOCUS, -1, 1),
    by = focus * sideOf(n) > 0 ? WANTED_SIDE : 1
  const hp =
    s.mood === "cheat" || s.mood === "dizzy" || s.mood === "teeter"
      ? Math.max(1, l.hp - by)
      : l.hp - by
  const legs = s.legs.map((one, i) => (i === n ? { ...one, hp, ache: 6 } : one))
  if (hp > 0) return hurt(1, { legs, focus })
  const crowd = s.loose.filter((one) => one.flat === 0 && !one.isLeaving),
    oldest = crowd.length >= LOOSE_MOST ? crowd[0].id : -1
  return hurt(1, {
    legs,
    focus,
    nextId: s.nextId + 1,
    loose: [
      ...s.loose.map((one) => (one.id === oldest ? leave(one) : one)),
      {
        id: s.nextId,
        slot: n,
        x: l.x,
        up: l.up,
        hp: LOOSE_HP,
        t: 0,
        hop: -1,
        from: l.x,
        to: l.x,
        flat: 0,
        isLeaving: false,
      },
    ],
  })
}

const isLanding = (s: Toppler) =>
  s.legs.some((l, i) => isStomping(s, i) && l.up === 0)
/** What was not so before, and is now. */
const news = (before: Toppler, after: Toppler): News => {
  const events: GameEvent[] = []
  const isNow = (check: (s: Toppler) => boolean) =>
    check(after) && !check(before)
  const starts = (mood: Mood) => after.mood === mood && before.mood !== mood
  const count = (kinds: readonly Kind[]) =>
    after.critters.filter(
      (c) => c.id >= before.nextId && kinds.includes(c.kind),
    ).length
  if (isNow(isLanding)) events.push("slam")
  if (starts("teeter")) events.push("creak")
  if (starts("down") || starts("dizzy")) events.push("crash")
  if (
    starts("lodgers") ||
    (after.nextId > before.nextId &&
      after.loose.some((l) => l.id >= before.nextId))
  )
    events.push("pop")
  if (starts("choke")) events.push("gurgle")
  if (starts("end")) events.push("reel", "slam")
  if (isNow((s) => s.mood === "lick" && s.t > LICK.ready)) events.push("slurp")
  if (isNow((s) => s.mood === "wreck" && s.t > WRECK.ready)) events.push("zip")
  if (isNow(isStuck)) events.push("smack")
  if (count(["drop", "snot"]) > 0) events.push("spit")
  if (count(KINDS) > 0) events.push("throw")
  if (isNow((s) => s.loose.some((l) => l.flat > 0))) events.push("smack")
  const drawn = (s: Toppler) =>
    s.mood === "cheat" ? Math.floor((s.t - CHEAT.reel) / CHEAT.each) : -1
  if (
    after.mood === "cheat" &&
    drawn(after) > drawn(before) &&
    drawn(after) >= 0 &&
    drawn(after) < 6
  )
    events.push("scribble")
  const beat = starts("lodgers")
    ? "lodgers"
    : starts("down")
      ? "timber"
      : starts("cheat")
        ? "moreLegs"
        : starts("dizzy")
          ? "over"
          : // Nobody would try it by themselves. By then he has said what comes first.
            starts("lick") || (after.isOver && starts("march"))
            ? "under"
            : undefined
  return { events, beat }
}

export const TOPPLER: Duel<Toppler> = {
  create,
  // Whoever has seen it upside down doesn't have to do the first half again.
  again: ({ isCheated, mood }) =>
    isCheated || mood === "cheat"
      ? startCheat({ ...create(), t: 0, hp: HP / 2 })
      : create(),
  step,
  hazards,
  targets,
  hit,
  news,
  health: (s) => s.hp / HP,
  land: () => ({ pits: [], platforms: [] }),
}
