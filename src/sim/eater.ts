import { boxAround, type Box } from "./box"
import { GROUND_Y, PAGE_HEIGHT, PAGE_WIDTH } from "./terrain"
import type { GameEvent } from "./game"
import type { Context, Duel, News, Target } from "./duel"

/*
 * Benji's tiger is too big for the page. First the player is under it, among its legs.
 * Then it eats the player, who goes on in its mouth, where Gary lives.
 */

/** Until it eats you, and from inside it. */
const OUT_HP = 170
const IN_HP = 230
const HP = OUT_HP + IN_HP
/** Tongues, a stuck kiss and the dangly bit in the throat are sore. */
const SORE = 2

// Under it.
export const FEET = 8
const FOOT_GAP = 157
const FOOT_FIRST = 92
/** Between two shoes there is less room than a player is wide. */
const SHOE = { width: 132, height: 78 }
const LIFT = 235
const LIFT_STEPS = 14
/** How long feet hang in the air. The last time it stands on ONE leg, and there is further to run. */
export const HANG = [46, 40, 80]
export const SLAM = 6
const PLANTED = 16

const HEAD_HOME = { x: 210, y: 150 }
const HEAD_HALF = 136
/** It kisses where you will be if you run straight on: so many steps ahead. */
export const KISS = {
  follow: 46,
  lead: 32,
  pucker: 32,
  plunge: 7,
  hurts: 8,
  stuck: 62,
  back: 24,
  width: 168,
  high: 190,
}
/** When so much of its health outside is left you get one on the other cheek too, for which it looks so many steps less. */
const TWO_KISSES_AT = 0.45
const KISS_AGAIN = 14
/** The eye can't follow faster than this. */
const HEAD_SPEED = 15

export const LICK = {
  warn: 52,
  drop: 10,
  out: 12,
  back: 14,
  r: 40,
  edge: 50,
  top: 190,
  wait: 20,
}
/** And then it turns out to have two tongues. */
const TWO_TONGUES_AT = 0.52

export const TENANT = {
  hp: 3,
  r: 24,
  fall: 3,
  sway: 1.6,
  run: 5.5,
  count: 5,
  warn: 34,
  every: 22,
  rest: 24,
}

// Being eaten.
export const EATEN = { reel: 66, shut: 92, open: 124, end: 150 }

// In it.
export const TEETH = 10
const TOOTH = PAGE_WIDTH / TEETH
export const GUM_Y = 100
export const TOOTH_LONG = 130
export const JAW_SHUT = GROUND_Y - GUM_Y - TOOTH_LONG
const JAW_OPEN = -45
/** So many bullets knock one out: a little less than there is time for, if you believe in it. */
export const TOOTH_HP = 9
/** The first time the tooth above you is this loose already, so that you find out that they can be shot out. */
const LOOSE_HP = 4
const CHOMP = { warn: 104, again: 80, slam: 6, shut: 22, open: 22 }
/** A new tooth takes so long to grow, but before a bite they all hurry. */
export const GROW = 60
const HURRY = 3

export const GARY = {
  warn: 50,
  speed: 10.5,
  hp: 16,
  width: 124,
  height: 92,
  tumble: 40,
}
/** The second time his mother comes from the other side. */
const MUM_LATER = 48

export const SPIT = {
  warn: 90,
  flood: 250,
  drain: 30,
  bubbles: 44,
  leap: 52,
  high: 330,
  every: 80,
  last: 180,
}
export const MOLARS = [190, 490, 790, 1090]
export const MOLAR = { width: 136, y: 474 }
/** As wide as the molar, or one could stand beside it. */
const FISH = { width: 146, height: 62, hurts: 136 }

export const UVULA = { x: PAGE_WIDTH / 2, top: 215, bottom: 318, width: 62 }
const CHEEK = 34
export const REST = 18

// Being spat out again.
export const SPAT = { gag: 50, land: 30, end: 200 }

type Mood =
  | "rest"
  | "stomp"
  | "kiss"
  | "lick"
  | "tenants"
  | "eaten"
  | "chomp"
  | "gary"
  | "spit"
  | "spat"
export type Tenant = Readonly<{
  x: number
  y: number
  vx: number
  hp: number
  age: number
}>
export type Gary = Readonly<{
  x: number
  way: 1 | -1
  hp: number
  wait: number
  gone: number
}>
/** What falls and does no harm: teeth, and chips of them. */
type Falling = Readonly<{
  x: number
  y: number
  vx: number
  vy: number
  size: number
}>
export type Fish = Readonly<{ x: number; t: number }>
export type Eater = Readonly<{
  hp: number
  mood: Mood
  /** Steps in this mood, or in this beat of it. */
  t: number
  beat: number
  isInside: boolean
  /** How often it did each move. */
  seen: Readonly<Partial<Record<Mood, number>>>
  last: Mood
  /** The feet that are up. */
  up: readonly number[]
  head: Readonly<{ x: number; y: number }>
  sides: readonly (1 | -1)[]
  tenants: readonly Tenant[]
  /** `isOut`: knocked out for this bite, so it does not grow until the bite is over. */
  teeth: readonly Readonly<{ hp: number; grown: number; isOut: boolean }>[]
  garys: readonly Gary[]
  fish: readonly Fish[]
  ouch: number
  fallen: readonly Falling[]
  /** Where you are when it spits you out. */
  puddle: number
}>

const OUT: readonly Mood[] = ["stomp", "kiss", "lick", "tenants"]
const IN: readonly Mood[] = ["chomp", "gary", "spit"]

export const footX = (i: number) => FOOT_FIRST + i * FOOT_GAP
/** The middle of a tooth. */
export const toothX = (i: number) => (i + 0.5) * TOOTH
export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) =>
  a + (b - a) * clamp(t, 0, 1)
export const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 2
const toward = (from: number, to: number, by: number) =>
  from + clamp(to - from, -by, by)
const ALL = Array.from({ length: FEET }, (_, i) => i)

/** How high above the ground a foot is. */
export const lift = (s: Eater, i: number) => {
  if (s.mood !== "stomp" || !s.up.includes(i)) return 0
  const hang = HANG[s.beat]
  return s.t < hang
    ? LIFT * ease(s.t / LIFT_STEPS)
    : LIFT * Math.max(0, 1 - (s.t - hang) / SLAM)
}
const times = (s: Eater, mood: Mood) => s.seen[mood] ?? 0
const isAgain = (s: Eater, mood: Mood) => times(s, mood) > 1
/** How much of the health is left that it has outside. */
const outLeft = (s: Eater) => (s.hp - IN_HP) / OUT_HP
export const chompWarn = (s: Eater) => (s.beat === 0 ? CHOMP.warn : CHOMP.again)
/** How far down the upper jaw is. */
export const jaw = (s: Eater) => {
  if (s.mood !== "chomp") return 0
  const t = s.t - chompWarn(s)
  if (t < 0) return JAW_OPEN * ease(s.t / 30)
  if (t < CHOMP.slam) return mix(JAW_OPEN, JAW_SHUT, (t + 1) / CHOMP.slam)
  if (t < CHOMP.slam + CHOMP.shut) return JAW_SHUT
  return mix(JAW_SHUT, 0, (t - CHOMP.slam - CHOMP.shut) / CHOMP.open)
}
export const isBiting = (s: Eater) => {
  const t = s.t - chompWarn(s)
  return s.mood === "chomp" && t >= 0 && t < CHOMP.slam + CHOMP.shut
}
export const isThere = (tooth: Eater["teeth"][number]) =>
  tooth.hp > 0 && tooth.grown >= GROW
const isFlooded = (s: Eater) =>
  s.mood === "spit" && s.t >= SPIT.warn && s.t < SPIT.warn + SPIT.flood
/** Where the rolled up end of the tongue is, or null. */
export const roll = (
  s: Eater,
  side: 1 | -1,
): { x: number; y: number; flat: boolean } | null => {
  if (s.mood !== "lick") return null
  const t = s.t - LICK.warn,
    mid = PAGE_WIDTH / 2,
    start = mid + side * (s.sides.length > 1 ? 46 : 0),
    low = GROUND_Y - LICK.r
  if (t < 0) return { x: start, y: LICK.top + 30 * ease(s.t / 20), flat: false }
  if (t < LICK.drop)
    return { x: start, y: mix(LICK.top + 30, low, t / LICK.drop), flat: false }
  const far = mid - LICK.edge,
    out = Math.ceil(far / LICK.out),
    going = t - LICK.drop
  if (going < out)
    return {
      x: mid + side * Math.max(Math.abs(start - mid), going * LICK.out),
      y: low,
      flat: true,
    }
  const home = going - out - LICK.wait
  if (home < 0) return { x: mid + side * far, y: low, flat: true }
  const x = far - home * LICK.back
  return x > 0 ? { x: mid + side * x, y: low, flat: true } : null
}
export const fishY = (t: number) => {
  const at = (t - SPIT.bubbles) / SPIT.leap
  return at < 0
    ? PAGE_HEIGHT
    : GROUND_Y + 60 - (GROUND_Y + 60 - SPIT.high) * 4 * at * (1 - at)
}

const begin = (
  s: Eater,
  mood: Mood,
  { player, roll: chance }: Context,
): Eater => {
  const to: Eater = {
    ...s,
    mood,
    t: 0,
    beat: 0,
    last: mood === "rest" ? s.last : mood,
    seen: mood === "rest" ? s.seen : { ...s.seen, [mood]: times(s, mood) + 1 },
  }
  if (mood === "stomp") {
    const odd = chance(2)
    return { ...to, up: ALL.filter((i) => i % 2 === odd) }
  }
  if (mood === "lick") {
    const side = player.x < PAGE_WIDTH / 2 ? -1 : 1
    return {
      ...to,
      sides: outLeft(s) < TWO_TONGUES_AT ? [side, side === 1 ? -1 : 1] : [side],
    }
  }
  if (mood === "chomp")
    return withGap(
      times(to, mood) === 1 ? withLoose(to, player.x) : to,
      player.x,
      chance,
    )
  if (mood === "gary") {
    const way = player.x < PAGE_WIDTH / 2 ? -1 : 1
    const one: Gary = {
      x: way > 0 ? -60 : PAGE_WIDTH + 60,
      way,
      hp: GARY.hp,
      wait: GARY.warn,
      gone: 0,
    }
    const mum: Gary = {
      ...one,
      x: PAGE_WIDTH - one.x,
      way: way === 1 ? -1 : 1,
      wait: GARY.warn + MUM_LATER,
    }
    return { ...to, garys: isAgain(to, "gary") ? [one, mum] : [one] }
  }
  return to
}
const toothAt = (x: number) => clamp(Math.floor(x / TOOTH), 0, TEETH - 1)
const chip = (i: number, n: number): Falling => ({
  x: toothX(i) + (((n * 37) % 60) - 30),
  y: GUM_Y + TOOTH_LONG - 10,
  vx: ((n * 13) % 5) - 2,
  vy: -3,
  size: 0.2,
})
/** The tooth above the player is loose: it shows what shooting at teeth does. */
const withLoose = (s: Eater, x: number): Eater => {
  const here = toothAt(x)
  return {
    ...s,
    teeth: s.teeth.map((o, i) =>
      i === here ? { hp: LOOSE_HP, grown: GROW, isOut: false } : o,
    ),
    fallen: [...s.fallen, chip(here, 1), chip(here, 2), chip(here, 3)],
  }
}
/** One tooth falls out by itself, not too far to run to, and not where you are. */
const withGap = (s: Eater, x: number, chance: Context["roll"]): Eater => {
  const here = toothAt(x),
    there = s.teeth.map((_, i) => i).filter((i) => isThere(s.teeth[i]))
  const near = there.filter(
    (i) =>
      Math.abs(i - here) >= 2 &&
      Math.abs(i - here) <= (s.beat ? 3 : 4) &&
      i !== 4 &&
      i !== 5,
  )
  const free = near.length > 0 ? near : there
  if (free.length === 0) return s
  const gap = free[chance(free.length)]
  return {
    ...s,
    teeth: s.teeth.map((o, i) =>
      i === gap ? { hp: 0, grown: 0, isOut: true } : o,
    ),
    fallen: [
      ...s.fallen,
      { x: toothX(gap), y: GUM_Y + 60, vx: 2, vy: -4, size: 1 },
    ],
  }
}
/** First each move once, in the order that teaches best. After that by chance what was seen least, never the same twice. */
const choose = (s: Eater, context: Context): Mood => {
  const moves = s.isInside ? IN : OUT,
    fresh = moves.find((m) => times(s, m) === 0)
  if (fresh) return fresh
  // Nobody may miss his mother.
  if (s.isInside && times(s, "gary") === 1) return "gary"
  const free = moves.filter((m) => m !== s.last),
    least = Math.min(...free.map((m) => times(s, m)))
  const next = free.filter((m) => times(s, m) === least)
  return next[context.roll(next.length)]
}

const stepThings = (s: Eater, playerX: number): Eater => ({
  ...s,
  ouch: Math.max(0, s.ouch - 1),
  fallen: s.fallen
    .map((f) => ({ ...f, x: f.x + f.vx, y: f.y + f.vy, vy: f.vy + 0.7 }))
    .filter((f) => f.y < PAGE_HEIGHT + 80),
  tenants: s.tenants
    .map((e): Tenant => {
      const lands = GROUND_Y - TENANT.r
      return e.y < lands
        ? {
            ...e,
            age: e.age + 1,
            y: Math.min(lands, e.y + TENANT.fall),
            x: e.x + Math.cos(e.age / 16) * TENANT.sway,
            vx: e.x < playerX ? 1 : -1,
          }
        : { ...e, age: e.age + 1, x: e.x + e.vx * TENANT.run }
    })
    .filter((e) => e.x > -50 && e.x < PAGE_WIDTH + 50),
})

const step = (before: Eater, context: Context): Eater => {
  const { player, roll: chance } = context
  let s: Eater = stepThings({ ...before, t: before.t + 1 }, player.x)
  const rest = () => begin(s, "rest", context)
  if (!s.isInside && s.mood !== "eaten" && s.hp <= IN_HP)
    return { ...s, mood: "eaten", t: 0, up: [], tenants: [], sides: [] }
  // The last bit makes it sick. It goes on as a picture only: nothing hurts anymore.
  if (s.isInside && s.mood !== "spat" && s.hp <= 1)
    return { ...s, mood: "spat", t: 0, garys: [], fish: [] }
  if (s.mood !== "kiss" && !s.isInside)
    s = {
      ...s,
      head: {
        x: toward(s.head.x, HEAD_HOME.x, HEAD_SPEED),
        y: toward(s.head.y, HEAD_HOME.y, HEAD_SPEED),
      },
    }
  // New teeth grow all the time. Before it bites the old holes close quickly, so that only what you see now counts.
  if (s.isInside)
    s = {
      ...s,
      teeth: s.teeth.map((o) =>
        o.grown >= GROW || o.isOut
          ? o
          : {
              hp: TOOTH_HP,
              grown: Math.min(GROW, o.grown + (s.mood === "chomp" ? HURRY : 1)),
              isOut: false,
            },
      ),
    }

  switch (s.mood) {
    case "rest":
      return s.t < REST ? s : begin(s, choose(s, context), context)
    case "stomp": {
      if (s.t < HANG[s.beat] + SLAM + PLANTED) return s
      if (s.beat === HANG.length - 1) return { ...rest(), up: [] }
      const beat = s.beat + 1
      if (beat === 1)
        return { ...s, beat, t: 0, up: ALL.filter((i) => !s.up.includes(i)) }
      const here = clamp(
        Math.round((player.x - FOOT_FIRST) / FOOT_GAP),
        0,
        FEET - 1,
      )
      const free = ALL.filter(
          (i) => Math.abs(i - here) >= 1 && Math.abs(i - here) <= 3,
        ),
        stands = free[chance(free.length)]
      return { ...s, beat, t: 0, up: ALL.filter((i) => i !== stands) }
    }
    case "kiss": {
      const down = KISS.follow + KISS.pucker,
        stuck = down + KISS.plunge + KISS.stuck
      if (s.t < KISS.follow)
        return {
          ...s,
          head: {
            x: toward(
              s.head.x,
              clamp(player.x + player.vx * KISS.lead, 90, PAGE_WIDTH - 90),
              HEAD_SPEED,
            ),
            y: toward(s.head.y, 205, 8),
          },
        }
      if (s.t < down)
        return { ...s, head: { ...s.head, y: toward(s.head.y, 165, 2) } }
      if (s.t < stuck)
        return {
          ...s,
          head: {
            ...s.head,
            y: Math.min(GROUND_Y - HEAD_HALF, s.head.y + 280 / KISS.plunge),
          },
        }
      if (s.t < stuck + KISS.back)
        return {
          ...s,
          head: { ...s.head, y: toward(s.head.y, HEAD_HOME.y, 18) },
        }
      return s.beat === 0 && outLeft(s) < TWO_KISSES_AT
        ? { ...s, beat: 1, t: KISS_AGAIN }
        : rest()
    }
    case "lick":
      return s.t > LICK.warn + LICK.drop &&
        s.sides.every((side) => !roll(s, side))
        ? rest()
        : s
    case "tenants": {
      const at = s.t - TENANT.warn
      if (
        at >= 0 &&
        at % TENANT.every === 0 &&
        at / TENANT.every < TENANT.count
      )
        s = {
          ...s,
          tenants: [
            ...s.tenants,
            {
              x: PAGE_WIDTH / 2 + (chance(9) - 4) * 58,
              y: 190,
              vx: 0,
              hp: TENANT.hp,
              age: chance(60),
            },
          ],
        }
      return at > TENANT.every * TENANT.count + TENANT.rest ? rest() : s
    }
    case "eaten":
      return s.t < EATEN.end ? s : { ...rest(), isInside: true }
    case "chomp": {
      if (s.t < chompWarn(s) + CHOMP.slam + CHOMP.shut + CHOMP.open) return s
      const healed = {
        ...s,
        teeth: s.teeth.map((o) => ({ ...o, isOut: false })),
      }
      if (s.beat === 0 && isAgain(s, "chomp"))
        return withGap({ ...healed, beat: 1, t: 0 }, player.x, chance)
      return begin(healed, "rest", context)
    }
    case "gary": {
      const garys = s.garys
        .map((g): Gary =>
          g.gone > 0
            ? { ...g, gone: g.gone + 1 }
            : g.wait > 0
              ? { ...g, wait: g.wait - 1 }
              : { ...g, x: g.x + g.way * GARY.speed },
        )
        .filter(
          (g) => g.gone < GARY.tumble && g.x > -160 && g.x < PAGE_WIDTH + 160,
        )
      return garys.length > 0 ? { ...s, garys } : { ...rest(), garys }
    }
    case "spit": {
      if (s.t >= SPIT.warn + SPIT.flood + SPIT.drain)
        return { ...rest(), fish: [] }
      s = {
        ...s,
        fish: s.fish
          .map((f) => ({ ...f, t: f.t + 1 }))
          .filter((f) => f.t <= SPIT.bubbles + SPIT.leap),
      }
      const at = s.t - SPIT.warn + 20
      if (at < 0 || at % SPIT.every !== 0 || at > SPIT.last) return s
      const near = MOLARS.reduce(
        (best, x, i) =>
          Math.abs(x - player.x) < Math.abs(MOLARS[best] - player.x) ? i : best,
        0,
      )
      const jumps = [{ x: MOLARS[near], t: 0 }]
      if (isAgain(s, "spit")) {
        // A second one, but never so that there is no molar left to hop to.
        const others = MOLARS.map((_, i) => i).filter(
          (i) =>
            i !== near &&
            [near - 1, near + 1].some(
              (to) => to !== i && to >= 0 && to < MOLARS.length,
            ),
        )
        jumps.push({ x: MOLARS[others[chance(others.length)]], t: 0 })
      }
      return { ...s, fish: [...s.fish, ...jumps] }
    }
    case "spat":
      return s.t === SPAT.gag
        ? { ...s, puddle: player.x }
        : s.t >= SPAT.end
          ? { ...s, hp: 0 }
          : s
  }
}

const shoeBox = (s: Eater, i: number): Box => ({
  left: footX(i) - SHOE.width / 2,
  top: GROUND_Y - lift(s, i) - SHOE.height,
  width: SHOE.width,
  height: SHOE.height,
})
const garyBox = (g: Gary): Box => ({
  left: g.x - GARY.width / 2,
  top: GROUND_Y - GARY.height,
  width: GARY.width,
  height: GARY.height,
})
const toothBox = (s: Eater, i: number, inset: number): Box => ({
  left: i * TOOTH + inset,
  top: GUM_Y + jaw(s),
  width: TOOTH - inset * 2,
  height: TOOTH_LONG,
})

const hazards = (s: Eater): readonly Box[] => {
  const boxes: Box[] = s.tenants.map((e) =>
    boxAround(e.x, e.y, TENANT.r * 1.6, TENANT.r * 1.6),
  )
  if (
    s.mood === "stomp" &&
    s.t >= HANG[s.beat] &&
    s.t < HANG[s.beat] + SLAM + 4
  )
    boxes.push(...s.up.map((i) => shoeBox(s, i)))
  const plunge = s.t - KISS.follow - KISS.pucker
  if (s.mood === "kiss" && plunge >= 0 && plunge < KISS.plunge + KISS.hurts)
    boxes.push(
      boxAround(
        s.head.x,
        s.head.y + HEAD_HALF - KISS.high / 2,
        KISS.width,
        KISS.high,
      ),
    )
  if (s.mood === "lick" && s.t >= LICK.warn)
    for (const side of s.sides) {
      const end = roll(s, side)
      if (end) boxes.push(boxAround(end.x, end.y, LICK.r * 1.6, LICK.r * 1.6))
    }
  if (isBiting(s))
    s.teeth.forEach((o, i) => {
      if (isThere(o)) boxes.push(toothBox(s, i, 12))
    })
  if (s.mood === "gary")
    boxes.push(
      ...s.garys.filter((g) => g.gone === 0 && g.wait === 0).map(garyBox),
    )
  for (const f of s.fish)
    if (f.t >= SPIT.bubbles)
      boxes.push(boxAround(f.x, fishY(f.t), FISH.hurts, FISH.height * 0.8))
  return boxes
}

const targets = (s: Eater): readonly Target[] => {
  if (s.mood === "eaten" || s.mood === "spat") return []
  if (!s.isInside) {
    const ends = s.sides
      .map((side) => roll(s, side))
      .filter((end) => end !== null)
    return [
      ...s.tenants.map((e, i) => ({
        id: `tenant${i}`,
        box: boxAround(e.x, e.y, TENANT.r * 2, TENANT.r * 2),
      })),
      ...ends.map((end) => ({
        id: "tongue",
        box: boxAround(end.x, end.y, LICK.r * 2, LICK.r * 2),
      })),
      {
        id: isStuck(s) ? "stuck" : "head",
        box: boxAround(s.head.x, s.head.y + 20, 170, 210),
      },
      ...ALL.map((i) => ({
        id: "leg",
        box: {
          left: footX(i) - 26,
          top: 150,
          width: 56,
          height: Math.max(10, GROUND_Y - lift(s, i) - 150),
        },
      })),
      { id: "belly", box: { left: 220, top: -40, width: 840, height: 180 } },
    ]
  }
  return [
    ...s.garys.flatMap((g, i) =>
      g.gone === 0 && g.wait === 0 ? [{ id: `gary${i}`, box: garyBox(g) }] : [],
    ),
    ...(jaw(s) > 60
      ? []
      : [
          {
            id: "uvula",
            box: {
              left: UVULA.x - UVULA.width / 2,
              top: UVULA.top,
              width: UVULA.width,
              height: UVULA.bottom - UVULA.top,
            },
          },
        ]),
    ...s.teeth.flatMap((o, i) =>
      isThere(o) ? [{ id: `tooth${i}`, box: toothBox(s, i, 0) }] : [],
    ),
    {
      id: "gum",
      box: {
        left: 0,
        top: -60,
        width: PAGE_WIDTH,
        height: 60 + GUM_Y + jaw(s),
      },
    },
    {
      id: "cheek",
      box: { left: -60, top: 0, width: 60 + CHEEK, height: GROUND_Y },
    },
    {
      id: "cheek",
      box: { left: PAGE_WIDTH - CHEEK, top: 0, width: 90, height: GROUND_Y },
    },
  ]
}
export const isStuck = (s: Eater) => {
  const t = s.t - KISS.follow - KISS.pucker - KISS.plunge
  return s.mood === "kiss" && t >= 0 && t < KISS.stuck
}

const hit = (s: Eater, id: string): Eater => {
  // It may not skip being eaten, or being sick.
  const floor = s.isInside ? 1 : IN_HP
  const sore = (by: number): Eater => ({
    ...s,
    ouch: 6,
    hp: Math.max(floor, s.hp - by),
  })
  const nth = Number(/\d+$/.exec(id)?.[0] ?? -1)
  if (id.startsWith("tenant"))
    return {
      ...s,
      tenants: s.tenants.flatMap((e, i) =>
        i !== nth ? [e] : e.hp > 1 ? [{ ...e, hp: e.hp - 1 }] : [],
      ),
    }
  if (id.startsWith("gary"))
    return {
      ...s,
      garys: s.garys.map((g, i) =>
        i !== nth ? g : { ...g, hp: g.hp - 1, gone: g.hp <= 1 ? 1 : 0 },
      ),
    }
  if (id.startsWith("tooth")) {
    const falls = s.teeth[nth].hp <= 1
    return {
      ...sore(1),
      teeth: s.teeth.map((o, i) =>
        i !== nth
          ? o
          : falls
            ? { hp: 0, grown: 0, isOut: true }
            : { ...o, hp: o.hp - 1 },
      ),
      fallen: falls
        ? [
            ...s.fallen,
            {
              x: toothX(nth),
              y: GUM_Y + 60,
              vx: nth % 2 ? 2 : -2,
              vy: -5,
              size: 1,
            },
          ]
        : s.fallen.length < 14
          ? [
              ...s.fallen,
              { ...chip(nth, s.t), y: GUM_Y + jaw(s) + TOOTH_LONG - 10 },
            ]
          : s.fallen,
    }
  }
  return sore(id === "tongue" || id === "stuck" || id === "uvula" ? SORE : 1)
}

/** What was not so before, and is now. */
const news = (before: Eater, after: Eater): News => {
  const events: GameEvent[] = []
  const starts = (mood: Mood) => after.mood === mood && before.mood !== mood
  const isNow = (check: (s: Eater) => boolean) => check(after) && !check(before)
  const isFirst = (mood: Mood) => starts(mood) && times(after, mood) === 1
  if (isNow((s) => s.mood === "stomp" && s.t >= HANG[s.beat] + SLAM))
    events.push("slam")
  if (isNow(isStuck)) events.push("smack")
  if (isNow((s) => s.mood === "lick" && s.t >= LICK.warn)) events.push("slurp")
  if (starts("eaten")) events.push("reel")
  if (isNow((s) => s.mood === "eaten" && s.t >= EATEN.shut)) events.push("gulp")
  if (isNow((s) => s.mood === "chomp" && isBiting(s) && jaw(s) === JAW_SHUT))
    events.push("chomp")
  if (starts("spit")) events.push("gurgle")
  if (isNow((s) => s.fish.some(({ t }) => t >= SPIT.bubbles)))
    events.push("splash")
  if (isNow((s) => s.mood === "spat" && s.t >= SPAT.gag)) events.push("bleugh")
  if (after.tenants.length > before.tenants.length) events.push("pop")
  const beat = isNow((s) => s.mood === "eaten" && s.t >= 20)
    ? "eaten"
    : isFirst("chomp")
      ? "inside"
      : isFirst("gary")
        ? "gary"
        : starts("gary") && after.garys.length > 1
          ? "mum"
          : undefined
  return { events, beat }
}

export const EATER: Duel<Eater> = {
  create: () => ({
    hp: HP,
    mood: "rest",
    t: -30,
    beat: 0,
    isInside: false,
    seen: {},
    last: "rest",
    up: [],
    head: HEAD_HOME,
    sides: [],
    tenants: [],
    teeth: Array.from({ length: TEETH }, () => ({
      hp: TOOTH_HP,
      grown: GROW,
      isOut: false,
    })),
    garys: [],
    fish: [],
    ouch: 0,
    fallen: [],
    puddle: PAGE_WIDTH / 2,
  }),
  step,
  hazards,
  targets,
  hit,
  news,
  health: (s) => s.hp / HP,
  land: (s) => {
    const isStanding =
      s.mood === "spit" && s.t >= 44 && s.t < SPIT.warn + SPIT.flood + 6
    return {
      // Wider than the arena, or there would be ground left at the walls.
      pits: isFlooded(s) ? [{ left: -60, right: PAGE_WIDTH + 60 }] : [],
      platforms: isStanding
        ? MOLARS.map((x) => ({
            left: x - MOLAR.width / 2,
            right: x + MOLAR.width / 2,
            y: MOLAR.y,
          }))
        : [],
    }
  },
}
