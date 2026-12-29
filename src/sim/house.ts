import { boxAround, type Box } from "./box"
import type { Context, Duel, News, Target } from "./duel"
import { flipY, GROUND_Y, PAGE_WIDTH, ROOM_TO_SWIM } from "./terrain"

/*
 * Waldo's moon house, which stands up on its legs. All that it does is worked out as if it
 * stood on the ground: once the ceiling is the floor, everything is turned over at the end.
 */

export const HP = 330
/** With so much of it left, what comes next begins, and nobody gets there sooner. */
export const FROM = { ceiling: HP * 0.68, afloat: HP * 0.36 }
const LEAST = [HP * 0.55, HP * 0.22, 0]

/** From the ground to the bottom of the house. */
export const LEG = 130
/** It turns around a place this far above its bottom. */
export const PIVOT = 80
/** Where the middle of its top is, and how far up it goes. */
const TOWER = { y: -215, wide: 130, high: 230 }
const TIP = 345
const BASE = { y: -52, wide: 440, high: 100 }
/** In space it is seen from farther away. */
const FAR = 0.68
/** Where it stood when nobody knew yet that it could walk. */
export const HOME_X = 790

const RISE = 110
const REST = [36, 26, 26]
export const PUNCH = {
  up: 34,
  track: 54,
  hold: 68,
  slam: 76,
  stuck: 130,
  end: 158,
  /** The top of its way. */
  high: 120,
  speed: 9,
}
export const FIST = { x: 150, y: -165, wide: 84, high: 150 }
const LAMPS = { ready: 44, every: 17, many: 6, end: 175, speed: 5.6 }
export const HOP = { crouch: 36, air: 46, end: 104, high: 165, down: 26 }
export const FLOOD = {
  tubs: 26,
  land: 74,
  rise: 112,
  full: 165,
  drain: 390,
  dry: 432,
  end: 450,
}
const WATER = 62
const TUB = { half: 66, high: 84 }
/** One of them is in each corner, even if the house stands near to it. */
const TUB_SPOTS = [66, 320, 540, 740, 960, PAGE_WIDTH - 66]
const UNDER_IT = 270
export const WARN = 74
const TUMBLE = 16
const DIZZY = 175
const RIGHT = 46
const LIFT = 90
export const ORBIT = { out: 46, end: 280, near: 150, far: 300, turn: 0.021 }
const BURST = { ready: 44, every: 56, times: 3, end: 215, many: 14, gap: 4 }
const THROWN = { every: 36, many: 6, end: 265, speed: 3.6 }
export const RAM = { aim: 34, ready: 54, speed: 17 }
const BONK = 105
const WALLS = { left: 170, right: PAGE_WIDTH - 170, top: 250, bottom: 560 }
export const SIT = 100
/** Nobody is in before they were told that they can go in. */
const OPEN = SIT + 110
const GO_IN = 34
const WAVE = { speed: 6.5, half: 15, life: 120 }
const ACHE = 6
/** The knuckles are sore while they are stuck, and its head once it fell on it. */
const SORE = { fist: 2, head: 3 }

export type ThingKind = "lamp" | "duck" | "toilet" | "sofa" | "piano"
const THINGS: Readonly<Record<ThingKind, { hp: number; size: number }>> = {
  lamp: { hp: 1, size: 34 },
  duck: { hp: 2, size: 44 },
  toilet: { hp: 3, size: 84 },
  sofa: { hp: 4, size: 100 },
  piano: { hp: 5, size: 104 },
}
const FURNITURE = ["toilet", "sofa", "piano"] as const

const ON_LEGS = ["punch", "lamps", "hop", "flood"] as const
const IN_SPACE = ["orbit", "burst", "throw", "ram"] as const
type Move = (typeof ON_LEGS)[number] | (typeof IN_SPACE)[number]
type Mood =
  | Move
  | "rise"
  | "rest"
  | "warn"
  | "tumble"
  | "dizzy"
  | "right"
  | "lift"
  | "bonk"
  | "end"

type Thing = Readonly<{
  id: number
  kind: ThingKind
  x: number
  y: number
  vx: number
  vy: number
  hp: number
  age: number
}>
type Wave = Readonly<{ id: number; x: number; vx: number; age: number }>

export type House = Readonly<{
  hp: number
  mood: Mood
  /** Steps in this mood, and in all. */
  t: number
  clock: number
  /** On its feet, with its feet on the ceiling, and in space. */
  phase: 0 | 1 | 2
  /** The middle of its bottom. */
  x: number
  y: number
  turn: number
  size: number
  isFlipped: boolean
  /** Whether Waldo has drawn a ceiling. */
  hasCeiling: boolean
  /** What it hasn't done for a while, and how much it has done since the last turn. */
  bag: readonly Move[]
  done: number
  /** Which of its arms it uses, and where it aims. */
  arm: 1 | -1
  aim: number
  aimY: number
  /** Where it was when this began, and where it goes. */
  from: Readonly<{ x: number; y: number; turn: number }>
  to: number
  tubs: readonly number[]
  things: readonly Thing[]
  waves: readonly Wave[]
  made: number
  ache: number
  /** For how many steps somebody has been in the door. */
  inside: number
}>

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))
export const mix = (from: number, to: number, part: number) =>
  from + (to - from) * clamp(part, 0, 1)
export const ease = (part: number) => {
  const at = clamp(part, 0, 1)
  return at * at * (3 - 2 * at)
}

/** Where a place on the house is on the page. */
export const onHouse = (
  { x, y, turn, size }: Pick<House, "x" | "y" | "turn" | "size">,
  dx: number,
  dy: number,
) => {
  const [c, s] = [Math.cos(turn) * size, Math.sin(turn) * size]
  const down = dy + PIVOT
  return { x: x + dx * c - down * s, y: y - PIVOT + dx * s + down * c }
}

export const isInSpace = ({ phase, mood }: House) =>
  phase === 2 && mood !== "end"
/** Whether it lies on its head. */
export const isTurned = ({ mood }: House) =>
  mood === "tumble" || mood === "dizzy"

/** The tower that it hits with, with its dome down. */
export const fistAt = (s: House) => {
  const home = onHouse(s, s.arm * FIST.x, FIST.y)
  if (s.mood !== "punch") return { ...home, part: 0 }
  const { t } = s
  const low = GROUND_Y - FIST.high / 2
  if (t < PUNCH.hold) {
    const part = ease(t / PUNCH.up)
    const x = mix(home.x, s.aim, part)
    return { x, y: mix(home.y, PUNCH.high, part), part }
  }
  if (t < PUNCH.stuck) {
    const part = (t - PUNCH.hold) / (PUNCH.slam - PUNCH.hold)
    return { x: s.aim, y: mix(PUNCH.high, low, part * part), part: 1 }
  }
  const part = 1 - ease((t - PUNCH.stuck) / (PUNCH.end - PUNCH.stuck))
  return { x: mix(home.x, s.aim, part), y: mix(home.y, low, part), part }
}
const isStuck = ({ mood, t }: House) =>
  mood === "punch" && t >= PUNCH.slam && t < PUNCH.stuck

/** How high the water is, from 0 to 1. */
export const waterOf = ({ mood, t }: House) =>
  mood !== "flood"
    ? 0
    : t < FLOOD.drain
      ? ease((t - FLOOD.rise) / (FLOOD.full - FLOOD.rise))
      : 1 - ease((t - FLOOD.drain) / (FLOOD.dry - FLOOD.drain))
export const surfaceOf = (s: House) => GROUND_Y - WATER * waterOf(s)

/** They are thrown out of the door, one after the other. */
export const tubsOf = (s: House) =>
  s.mood === "flood"
    ? s.tubs.map((to, index) => {
        const long = FLOOD.land - FLOOD.tubs - index * 6
        const part = clamp((s.t - FLOOD.tubs - index * 6) / long, 0, 1)
        const x = mix(s.x, to, part)
        const y = mix(s.y, GROUND_Y, part) - Math.sin(part * Math.PI) * 190
        return { x, y, part }
      })
    : []

/** Where its other towers fly while it has let go of them. */
export const orbitsOf = (s: House) => {
  if (s.mood !== "orbit") return []
  const { out, end, near, far, turn } = ORBIT
  const open = Math.min(ease(s.t / out), ease((end - s.t) / out))
  const wide = mix(near, far, 0.5 - 0.5 * Math.cos((s.t / end) * Math.PI * 4))
  const middle = onHouse(s, 0, -PIVOT)
  return [0, 1, 2, 3].map((index) => {
    const angle = s.t * turn * s.arm + (index * Math.PI) / 2
    return {
      x: middle.x + Math.cos(angle) * wide * open,
      y: middle.y + Math.sin(angle) * wide * open,
      open,
      angle,
    }
  })
}

const create = (): House => ({
  hp: HP,
  mood: "rise",
  t: 0,
  clock: 0,
  phase: 0,
  x: HOME_X,
  y: GROUND_Y,
  turn: 0,
  size: 1,
  isFlipped: false,
  hasCeiling: false,
  bag: [],
  done: 0,
  arm: -1,
  aim: HOME_X,
  aimY: 0,
  from: { x: HOME_X, y: GROUND_Y, turn: 0 },
  to: HOME_X,
  tubs: [],
  things: [],
  waves: [],
  made: 0,
  ache: 0,
  inside: 0,
})

const STANDS = GROUND_Y - LEG

const begin = (s: House, mood: Mood): House => ({
  ...s,
  mood,
  t: 0,
  from: { x: s.x, y: s.y, turn: s.turn },
})

/** Whoever got that far begins there again. */
const again = (s: House): House => {
  const start = create()
  if (s.phase === 0) return start
  const stands = { ...start, y: STANDS }
  return s.phase === 1
    ? begin({ ...stands, hp: FROM.ceiling, phase: 1 }, "warn")
    : begin(
        { ...stands, hp: FROM.afloat, phase: 2, hasCeiling: s.hasCeiling },
        "lift",
      )
}

const add = (
  s: House,
  kind: ThingKind,
  from: Readonly<{ x: number; y: number }>,
  vx: number,
  vy: number,
): House => {
  const { hp } = THINGS[kind]
  const thing = { id: s.made, kind, ...from, vx, vy, hp, age: 0 }
  return { ...s, made: s.made + 1, things: [...s.things, thing] }
}
const throwTo = (
  s: House,
  kind: ThingKind,
  from: Readonly<{ x: number; y: number }>,
  to: Readonly<{ x: number; y: number }>,
  speed: number,
): House => {
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const [vx, vy] = [(to.x - from.x) / long, (to.y - from.y) / long]
  return add(s, kind, from, vx * speed, vy * speed)
}
const quake = (s: House, x: number): House => ({
  ...s,
  made: s.made + 2,
  waves: [
    ...s.waves,
    ...[-1, 1].map((way, index) => ({
      id: s.made + index,
      x: x + way * 30,
      vx: way * WAVE.speed,
      age: 0,
    })),
  ],
})

type Who = Readonly<{ x: number; y: number; isStanding: boolean }>
type Roll = Context["roll"]

/** Something that it hasn't done for a while. */
const next = (s: House, who: Who, roll: Roll): House => {
  if (s.phase === 0 && s.hp <= FROM.ceiling) {
    return begin({ ...s, phase: 1, done: 0, bag: [] }, "warn")
  }
  if (s.phase === 1 && s.hp <= FROM.afloat) return letGo(s)
  if (s.phase === 1 && s.done >= 2) return begin({ ...s, done: 0 }, "warn")
  const all: readonly Move[] = s.phase === 2 ? IN_SPACE : ON_LEGS
  const bag = s.bag.length > 0 ? s.bag : all
  const move = bag[roll(bag.length)]
  const ready = {
    ...s,
    done: s.done + 1,
    bag: bag.filter((each) => each !== move),
    arm: (who.x < s.x ? -1 : 1) as 1 | -1,
    aim: clamp(who.x, 60, PAGE_WIDTH - 60),
    to: s.x > PAGE_WIDTH / 2 ? 340 : 940,
    tubs: TUB_SPOTS.filter((x) => Math.abs(x - s.x) > UNDER_IT),
  }
  return begin(ready, move)
}

/** All of a sudden, what was above is below. */
const turnOver = (s: House): House =>
  begin(
    {
      ...s,
      isFlipped: !s.isFlipped,
      y: flipY(s.y - PIVOT) + PIVOT,
      turn: Math.PI,
      things: [],
      waves: [],
    },
    "tumble",
  )
/** Nobody gets gravity, not even the house. */
const letGo = (s: House): House => {
  const free = { ...s, phase: 2 as const, bag: [], things: [], waves: [] }
  return begin(
    s.isFlipped
      ? {
          ...free,
          isFlipped: false,
          y: flipY(s.y - PIVOT) + PIVOT,
          turn: s.turn + Math.PI,
        }
      : free,
    "lift",
  )
}

const rest = (s: House) => begin(s, "rest")

const drift = (s: House): House => {
  const to = {
    x: PAGE_WIDTH / 2 + Math.sin(s.clock / 97) * 290,
    y: 415 + Math.sin(s.clock / 61) * 60,
  }
  return {
    ...s,
    x: s.x + (to.x - s.x) * 0.03,
    y: s.y + (to.y - s.y) * 0.03,
    turn: Math.sin(s.clock / 43) * 0.12,
  }
}

const act = (s: House, who: Who, roll: Roll): House => {
  const { t } = s
  switch (s.mood) {
    case "rise": {
      const up = { ...s, y: mix(GROUND_Y, STANDS, ease((t - 40) / 50)) }
      return t >= RISE ? rest(up) : up
    }
    case "rest": {
      const still = s.phase === 2 ? drift(s) : s
      return t >= REST[s.phase] ? next(still, who, roll) : still
    }
    case "punch": {
      if (t < PUNCH.track) {
        const off = clamp(who.x - s.aim, -PUNCH.speed, PUNCH.speed)
        const aim = clamp(s.aim + off, 60, PAGE_WIDTH - 60)
        return { ...s, aim }
      }
      if (t === PUNCH.slam) return quake(s, s.aim)
      return t >= PUNCH.end ? rest(s) : s
    }
    case "lamps": {
      const since = t - LAMPS.ready
      if (t >= LAMPS.end) return rest(s)
      if (since < 0 || since % LAMPS.every !== 0) return s
      const index = since / LAMPS.every
      if (index >= LAMPS.many) return s
      const from = onHouse(s, index % 2 ? 34 : -34, TOWER.y + 30)
      return throwTo(s, "lamp", from, who, LAMPS.speed)
    }
    case "hop": {
      const { crouch, air, high, end, down } = HOP
      if (t <= crouch) return { ...s, y: STANDS + ease(t / crouch) * down }
      const part = clamp((t - crouch) / air, 0, 1)
      const lands = t === crouch + air
      const up = Math.sin(part * Math.PI) * high
      const bent = down * (1 - ease(part * 3))
      const at = {
        ...s,
        x: mix(s.from.x, s.to, part),
        y: STANDS + bent - up,
      }
      if (lands) return quake(at, at.x)
      return t >= end ? rest(at) : at
    }
    case "flood": {
      if (t >= FLOOD.end) return rest({ ...s, things: [] })
      const isDeep = t > FLOOD.full && t < FLOOD.drain - 70
      let now = s
      if (isDeep && t % 58 === 0) {
        const from = onHouse(s, t % 4 ? 34 : -34, TOWER.y + 30)
        now = throwTo(now, "lamp", from, who, LAMPS.speed * 0.85)
      }
      if (isDeep && t % 104 === 0) {
        const way = roll(2) ? 1 : -1
        const x = way > 0 ? -40 : PAGE_WIDTH + 40
        now = add(now, "duck", { x, y: surfaceOf(s) - 14 }, way * 3.4, 0)
      }
      return now
    }
    case "warn": {
      const drawn = t >= WARN / 2 ? { ...s, hasCeiling: true } : s
      return t >= WARN ? turnOver(drawn) : drawn
    }
    case "tumble": {
      // On its head it is this high.
      const y = GROUND_Y - (TIP - PIVOT * 2)
      const now = { ...s, y: mix(s.from.y, y, (t / TUMBLE) ** 2) }
      return t >= TUMBLE ? begin(now, "dizzy") : now
    }
    case "dizzy":
      if (t < DIZZY) return s
      return s.hp <= FROM.afloat ? letGo(s) : begin(s, "right")
    case "right": {
      const part = t / RIGHT
      const up = Math.sin(clamp(part, 0, 1) * Math.PI) * 70
      const now = {
        ...s,
        y: mix(s.from.y, STANDS, ease(part)) - up,
        turn: mix(Math.PI, 0, ease(part)),
      }
      return part >= 1 ? rest({ ...now, y: STANDS, turn: 0 }) : now
    }
    case "lift": {
      const part = ease(t / LIFT)
      const now = {
        ...s,
        x: mix(s.from.x, PAGE_WIDTH / 2, part),
        y: mix(s.from.y, 415, part),
        turn: mix(s.from.turn, 0, part),
        size: mix(1, FAR, part),
      }
      return t >= LIFT ? rest(now) : now
    }
    case "orbit":
      return t >= ORBIT.end ? rest(s) : drift(s)
    case "burst": {
      const since = t - BURST.ready
      const round = since / BURST.every
      if (t >= BURST.end) return rest(s)
      if (since < 0 || since % BURST.every !== 0 || round >= BURST.times) {
        return s
      }
      // There is always a way through, and never where it was.
      const gap = roll(BURST.many)
      const middle = onHouse(s, 0, TOWER.y)
      let now = s
      for (let i = 0; i < BURST.many - BURST.gap; i += 1) {
        const angle = ((gap + i) / BURST.many) * Math.PI * 2 + round * 0.2
        const [vx, vy] = [Math.cos(angle) * 4.2, Math.sin(angle) * 4.2]
        now = add(now, "lamp", middle, vx, vy)
      }
      return now
    }
    case "throw": {
      const now = drift(s)
      if (t >= THROWN.end) return rest(now)
      if (t % THROWN.every !== 0 || t / THROWN.every > THROWN.many) return now
      const kind = FURNITURE[roll(FURNITURE.length)]
      const side = roll(2) ? -60 : PAGE_WIDTH + 60
      const from = { x: side, y: 120 + roll(420) }
      return throwTo(now, kind, from, who, THROWN.speed)
    }
    case "ram": {
      if (t < RAM.ready) {
        const isAiming = t < RAM.aim
        return isAiming ? { ...s, aim: who.x, aimY: who.y } : s
      }
      const from = { x: s.from.x, y: s.from.y - PIVOT }
      const long = Math.hypot(s.aim - from.x, s.aimY - from.y) || 1
      const x = s.x + ((s.aim - from.x) / long) * RAM.speed
      const y = s.y + ((s.aimY - from.y) / long) * RAM.speed
      const { left, right, top, bottom } = WALLS
      const isAtWall = x < left || x > right || y < top || y > bottom
      const now = {
        ...s,
        x: clamp(x, left, right),
        y: clamp(y, top, bottom),
        turn: (s.aim < from.x ? -1 : 1) * 0.35,
      }
      return isAtWall ? begin(now, "bonk") : now
    }
    case "bonk":
      return t >= BONK ? rest(s) : { ...s, turn: s.turn * 0.97 }
    case "end": {
      const part = ease(t / (SIT * 0.7))
      const isIn = t > OPEN && Math.abs(who.x - s.x) < 46 && who.isStanding
      return {
        ...s,
        x: mix(s.from.x, HOME_X, part),
        y: mix(s.from.y, GROUND_Y, part),
        turn: mix(s.from.turn, 0, part),
        size: mix(s.size, 1, part),
        inside: isIn || s.inside > 0 ? s.inside + 1 : 0,
      }
    }
  }
}

const isSeen = ({ x, y }: Thing) =>
  x > -150 && x < PAGE_WIDTH + 150 && y > -150 && y < GROUND_Y + 10

const step = (before: House, { player, roll }: Context): House => {
  const s: House = {
    ...before,
    t: before.t + 1,
    clock: before.clock + 1,
    ache: Math.max(0, before.ache - 1),
    things: before.things
      .map((each) => ({
        ...each,
        x: each.x + each.vx,
        y: each.y + each.vy,
        age: each.age + 1,
      }))
      .filter((each) => isSeen(each) || (before.phase === 2 && each.age < 60)),
    waves: before.waves
      .map((each) => ({ ...each, x: each.x + each.vx, age: each.age + 1 }))
      .filter(({ age }) => age < WAVE.life),
  }
  if (s.hp <= 0 && s.mood !== "end") {
    return begin({ ...s, things: [], waves: [] }, "end")
  }
  // The middle of whoever plays, as the house sees it.
  const middle = player.y + (player.isUpside ? 40 : -40)
  const who = {
    x: player.x,
    y: s.isFlipped ? flipY(middle) : middle,
    isStanding: player.grounded,
  }
  return act(s, who, roll)
}

/** The boxes as if it stood on the ground, turned over if it doesn't. */
const asSeen = ({ isFlipped }: House, box: Box): Box =>
  isFlipped ? { ...box, top: flipY(box.top + box.height) } : box

const boxOn = (
  s: House,
  dy: number,
  wide: number,
  high: number,
  part = 1,
): Box => {
  const { x, y } = onHouse(s, 0, dy)
  const size = s.size * part
  return boxAround(x, y, wide * size, high * size)
}
const thingBox = ({ kind, x, y }: Thing, part: number) =>
  boxAround(x, y, THINGS[kind].size * part, THINGS[kind].size * part)

const hazards = (s: House): readonly Box[] => {
  if (s.mood === "end") return []
  const boxes: Box[] = [
    ...s.things.map((each) => thingBox(each, 0.7)),
    ...s.waves.map(({ x }) => boxAround(x, GROUND_Y - 14, WAVE.half * 2, 28)),
    ...orbitsOf(s)
      .filter(({ open }) => open > 0.5)
      .map(({ x, y }) => boxAround(x, y, 66, 66)),
  ]
  const isHarmless =
    isTurned(s) || ["rise", "right", "lift", "bonk"].includes(s.mood)
  if (!isHarmless) boxes.push(boxOn(s, BASE.y, BASE.wide, BASE.high, 0.8))
  if (s.mood === "ram" && s.t >= RAM.ready) {
    boxes.push(boxOn(s, TOWER.y + 40, TOWER.wide, TOWER.high, 0.7))
  }
  if (s.mood === "punch" && s.t > PUNCH.hold && s.t <= PUNCH.slam + 2) {
    const { x, y } = fistAt(s)
    boxes.push(boxAround(x, y, FIST.wide * 0.85, FIST.high))
  }
  const isComingDown =
    s.mood === "hop" &&
    s.t > HOP.crouch + HOP.air * 0.55 &&
    s.t <= HOP.crouch + HOP.air
  if (isComingDown) {
    for (const side of [-1, 1]) {
      boxes.push(boxAround(s.x + side * 112, s.y + LEG - 25, 50, 50))
    }
  }
  if (waterOf(s) > 0.3) {
    const top = surfaceOf(s) + 12
    boxes.push({ left: 0, top, width: PAGE_WIDTH, height: 200 })
  }
  return boxes.map((box) => asSeen(s, box))
}

const targets = (s: House): readonly Target[] => {
  if (s.mood === "end") return []
  const fist = fistAt(s)
  const all: Target[] = [
    ...s.things.map((each) => ({
      id: `thing${each.id}`,
      box: thingBox(each, 1.1),
    })),
    ...(fist.part > 0
      ? [{ id: "fist", box: boxAround(fist.x, fist.y, FIST.wide, FIST.high) }]
      : []),
    { id: "head", box: boxOn(s, TOWER.y, TOWER.wide, TOWER.high) },
    { id: "base", box: boxOn(s, BASE.y, BASE.wide, BASE.high) },
  ]
  return all.map(({ id, box }) => ({ id, box: asSeen(s, box) }))
}

const hit = (s: House, id: string): House => {
  if (s.mood === "end") return s
  if (id.startsWith("thing")) {
    const things = s.things
      .map((each) =>
        id === `thing${each.id}` ? { ...each, hp: each.hp - 1 } : each,
      )
      .filter(({ hp }) => hp > 0)
    return { ...s, things }
  }
  const isSore = s.mood === "dizzy" || s.mood === "bonk"
  const worth = isSore ? SORE.head : id === "fist" && isStuck(s) ? SORE.fist : 1
  return { ...s, hp: Math.max(LEAST[s.phase], s.hp - worth), ache: ACHE }
}

/** Who has the band while it is on the ground, on the ceiling and in space. */
const LEADS = ["anime", "abstract", "weird"] as const

const news = (before: House, after: House): News => {
  const isNew = before.mood !== after.mood
  const { mood, t } = after
  if (isNew && mood === "warn") {
    const beat = after.isFlipped ? "floorAgain" : "ceiling"
    return { events: ["scribble"], beat }
  }
  if (isNew && mood === "dizzy") return { events: ["crash"], beat: "onHead" }
  if (isNew && mood === "lift") {
    return { events: ["scribble"], beat: "nobodyGets" }
  }
  if (isNew && mood === "bonk") return { events: ["crash"] }
  if (isNew && mood === "flood") {
    return { events: ["gurgle"], beat: "bathrooms" }
  }
  if (isNew && mood === "throw") return { events: ["creak"], beat: "gold" }
  if (isNew && mood === "end") return { events: ["reel"] }
  if (mood === "end" && t === SIT) return { events: ["creak"], beat: "goIn" }
  if (mood === "rise" && t === 40) return { events: ["creak"] }
  if (mood === "flood" && t === FLOOD.rise) return { events: ["splash"] }
  if (after.waves.length > before.waves.length) return { events: ["slam"] }
  if (after.made > before.made) return { events: ["pop"] }
  return { events: [] }
}

export const faceAt = (s: House) => {
  const { x, y } = onHouse(s, 0, TOWER.y + 30)
  return { x, y: s.isFlipped ? flipY(y) : y }
}

export const HOUSE: Duel<House> = {
  create,
  again,
  step,
  hazards,
  targets,
  hit,
  // It is only over once somebody has gone in.
  health: (s) => (s.inside >= GO_IN ? 0 : Math.max(0.01, s.hp / HP)),
  land: (s) => ({
    pits: [],
    platforms: tubsOf(s)
      .filter(({ part }) => part === 1 && s.t < FLOOD.dry)
      .map(({ x }) => ({
        left: x - TUB.half,
        right: x + TUB.half,
        y: GROUND_Y - TUB.high,
      })),
    isFlipped: s.isFlipped,
    ...(isInSpace(s) && { pull: 0, swim: ROOM_TO_SWIM }),
  }),
  news,
  // Without gravity the notes slide about as well.
  cue: ({ phase, mood }) =>
    // Nobody is at home, and nobody plays.
    mood === "end"
      ? { lead: null, wild: 0 }
      : { lead: LEADS[phase], wild: (phase + 1) / 3 },
}
