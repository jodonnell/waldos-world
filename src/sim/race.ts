import { boxAround, type Box } from "./box"
import { mix, part, smooth } from "./builder"
import type { Context, Cue, Duel, News } from "./duel"
import type { GameEvent } from "./game"
import type { SCRIPT } from "./lines"
import { clamp } from "./shifter"
import { GROUND_Y, PAGE_WIDTH, type Platform } from "./terrain"

/**
 * The World's Best Obstacle Course. Waldo races the player, in a lane of his own above it,
 * and cheats. He is never seen: he says that he is too fast for that, and there is only a
 * blur. The page goes by all by itself, so that whoever stands still runs along with it.
 *   1  Hurdles, lava and javelins. He takes what is in his way out of his lane, and it falls
 *      into the player's, who can't get over the high wall without it.
 *   2  He has a motorcycle, and it needs a bridge, which others can use as well.
 *   3  The finish line has got legs, and runs away.
 * Shooting him slows him down, and once he has lost his lead he thinks of something else.
 */

// ---- What can be tuned
/** How much it takes to be through with each leg of the race. */
const LEG_HP = [120, 140, 170]
const HP = LEG_HP.reduce((sum, each) => sum + each, 0)
/** What he loses of his lead whenever something of his is stood on. */
export const LOSES = { block: 16, bridge: 7 }
const SPEEDS = [6, 7.4, 6.6]
const READY = { set: 230, goes: 290, steps: 330 }
export const CHANGE = { turns: 60, steps: 130 }
/** Where things come into the page. */
const EDGE = PAGE_WIDTH + 90
/** The next ones come once the last of these is this far. */
const NEXT_AT = 660
const REST = 24

export const LANE_Y = 214
const HURDLE = { wide: 40, high: 64 }
export const WALL = { wide: 46, high: 214 }
export const BLOCK = { wide: 140, high: 92, from: 1080, tell: 46, fall: 12 }
export const JAVELIN = { x: 1210, y: GROUND_Y - 58, tell: 46, speed: 17 }
export const TIRE = { r: 36, speed: 4.4, hp: 4, high: 120, hop: 52 }
const BRIDGE = { wide: 240, thick: 22 }
export const SWOOP = { tell: 62, speed: 20, from: 1180, wide: 128, high: 62 }
const SWOOP_GOES = Math.ceil((SWOOP.from + 180) / SWOOP.speed)
/** So long he can't do anything after he has crashed, and is hurt twice as much. */
export const OW = 110

const HOMES = [900, 1190] as const
export const STOMP = { tell: 46, locks: 32, fall: 6, stay: 14, count: 4 }
export const STOMP_STEPS = STOMP.tell + STOMP.fall + STOMP.stay
export const KICK = { tell: 48, go: 46, back: 30 }
export const FLAGS = { tell: 48, fall: 10, lie: 12, count: 3, apart: 250 }
const FLAGS_STEPS = FLAGS.tell + FLAGS.fall + FLAGS.lie
const GATE_REST = 46

/** The end: it falls over, and he moves the line once more. */
export const FINISH = {
  falls: 70,
  says: 96,
  lands: 176,
  counts: 236,
  steps: 380,
}

type Kind =
  "hurdle" | "pit" | "wall" | "block" | "javelin" | "tire" | "hopper" | "bridge"
export type Thing = Readonly<{
  kind: Kind
  /** Its left edge, except for what is round or flies, which has its middle here. */
  x: number
  y: number
  wide: number
  /** Steps since it began to do what it does. */
  t: number
  hp: number
  /** Whether the player has stood on it. */
  isUsed: boolean
}>
type Act = "rest" | "stomp" | "kick" | "flags"
export type Gate = Readonly<{
  act: Act
  t: number
  /** Where its feet are, and how far they are up. */
  feet: readonly [number, number]
  up: readonly [number, number]
  aim: number
}>
export type Race = Readonly<{
  hp: number
  leg: number
  mood: "ready" | "run" | "change" | "finish"
  t: number
  /** Steps since it began, and how far the page has gone by. */
  time: number
  far: number
  things: readonly Thing[]
  rest: number
  /** What came last, so that it is something else each time. */
  last: number
  /** How long he has been riding through the player's lane, if he is. */
  swoop: number | null
  ow: number
  /** How long ago he took something out of his way. */
  erased: number
  gate: Gate
  /** Whether the player has stood on what is his, and on his bridge. */
  isClimbed: boolean
  isCrossed: boolean
  /** Where the line comes down in the end. */
  line: number
}>

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const thing = (kind: Kind, x: number, more: Partial<Thing> = {}): Thing => ({
  kind,
  x: EDGE + x,
  y: GROUND_Y,
  wide: 0,
  t: 0,
  hp: 1,
  isUsed: false,
  ...more,
})
const hurdle = (x: number) => thing("hurdle", x, { wide: HURDLE.wide })
const pit = (x: number, wide: number) => thing("pit", x, { wide })
const block = (x: number) => thing("block", x, { wide: BLOCK.wide, y: LANE_Y })
const wall = (x: number) => thing("wall", x, { wide: WALL.wide })
const javelin = (t = 0): Thing => ({
  ...thing("javelin", 0),
  x: JAVELIN.x,
  y: JAVELIN.y,
  t,
})
const tire = (x: number, kind: "tire" | "hopper" = "tire") =>
  thing(kind, x, { hp: TIRE.hp, y: GROUND_Y - TIRE.r })
const bridge = (x: number, high: number) =>
  thing("bridge", x, { wide: BRIDGE.wide, y: GROUND_Y - high })

/** What comes at once. In the last leg there is less, as the line is there too. */
type Pattern = Readonly<{
  things: readonly Thing[]
  isSwoop?: true
  isErased?: true
}>
const LAKE = 1720
const PATTERNS: readonly (readonly Pattern[])[] = [
  [
    { things: [hurdle(0), hurdle(420), hurdle(700)] },
    { things: [pit(0, 230), hurdle(540)] },
    { things: [block(0), wall(240)], isErased: true },
    { things: [javelin(), hurdle(360), javelin(-70)] },
    { things: [block(0), wall(240), pit(620, 260)], isErased: true },
  ],
  [
    { things: [tire(0), tire(330), hurdle(520)] },
    {
      things: [
        pit(0, LAKE),
        ...[90, 40, 110, 60].map((high, i) => bridge(150 + i * 400, high)),
      ],
    },
    { things: [], isSwoop: true },
    { things: [tire(0, "hopper"), tire(300), tire(640, "hopper")] },
    { things: [javelin(), pit(260, 280), javelin(-80)] },
  ],
]

// ---- Where everything is

const speedOf = ({ leg, mood, t }: Race) => {
  if (mood === "ready") return SPEEDS[0] * smooth(part(t, READY.goes, 40))
  if (mood === "finish") return SPEEDS[2] * (1 - smooth(part(t, 60, 60)))
  return SPEEDS[leg]
}
export const blockY = ({ t }: Thing) =>
  mix(LANE_Y + 40, GROUND_Y, part(t, BLOCK.tell, BLOCK.fall) ** 2)
export const isLying = ({ t }: Thing) => t >= BLOCK.tell + BLOCK.fall
export const tireY = ({ kind, x, y }: Thing) => {
  if (kind === "tire") return y
  const k = ((x % 520) + 520) % 520
  return y - TIRE.high * Math.sin((k / 520) * Math.PI)
}
/** Where his blur is: up in his lane, unless he rides through the player's. */
export const rivalAt = ({ time, swoop, ow, mood, t }: Race) => {
  const lane = {
    x: 940 + Math.sin(time / 74) * 170,
    y: LANE_Y + Math.sin(time / 29) * 20,
  }
  if (mood === "ready") {
    // He stands at the line, and goes a bit early.
    const k = part(t, READY.set, 26) ** 2
    return { x: mix(330, lane.x, k), y: lane.y }
  }
  if (swoop !== null) {
    const down = smooth(part(swoop, 0, SWOOP.tell - 16))
    const low = GROUND_Y - SWOOP.high / 2
    const gone = Math.max(0, swoop - SWOOP.tell) * SWOOP.speed
    return {
      x: mix(lane.x, SWOOP.from, down) - gone,
      y: mix(lane.y, low, down),
    }
  }
  // After a crash he comes back from behind, and not quite as fast.
  const back = part(OW - ow, 0, 40)
  return ow > 0 ? { x: mix(-160, lane.x, smooth(back)), y: lane.y + 26 } : lane
}
const bannerOf = ({ feet, up }: Gate) => ({
  x: (feet[0] + feet[1]) / 2,
  y: 132 - (up[0] + up[1]) * 12,
})
export const bannerAt = (s: Race) => bannerOf(s.gate)
/** Where the flags of a volley come down. */
export const flagsOf = ({ t, aim }: Gate) => {
  const volley = Math.floor(t / FLAGS_STEPS)
  const shift = (aim + volley * 125) % FLAGS.apart
  return {
    t: t % FLAGS_STEPS,
    places: range(6)
      .map((i) => shift + i * FLAGS.apart)
      .filter((x) => x < PAGE_WIDTH),
  }
}
export const flagY = (t: number) =>
  mix(150, GROUND_Y, part(t, FLAGS.tell, FLAGS.fall) ** 2)

// ---- What it does

const HURT_GATE = [0, 1] as const
const stepGate = (gate: Gate, { player, roll }: Context): Gate => {
  const t = gate.t + 1
  const next = { ...gate, t }
  const { feet, up } = gate
  const start = (act: Act, more: Partial<Gate> = {}): Gate => ({
    ...next,
    act,
    t: 0,
    ...more,
  })
  switch (gate.act) {
    case "rest": {
      const homes = HURT_GATE.map((i) => mix(feet[i], HOMES[i], 0.09))
      const low = up.map((each) => each * 0.8)
      const calm: Gate = {
        ...next,
        feet: [homes[0], homes[1]],
        up: [low[0], low[1]],
      }
      if (t < GATE_REST) return calm
      const act = (["stomp", "kick", "flags"] as const)[roll(3)]
      return { ...calm, act, t: 0, aim: roll(FLAGS.apart) }
    }
    case "stomp": {
      const n = Math.floor(gate.t / STOMP_STEPS)
      if (n >= STOMP.count) return start("rest")
      const at = gate.t % STOMP_STEPS
      const i = n % 2
      const aim = at < STOMP.locks ? clamp(player.x, 60, 1220) : gate.aim
      const x = at < STOMP.locks ? mix(feet[i], aim, 0.2) : aim
      const high =
        smooth(part(at, 0, 18)) - part(at, STOMP.tell, STOMP.fall) ** 2
      return {
        ...next,
        aim,
        feet: i === 0 ? [x, feet[1]] : [feet[0], x],
        up: i === 0 ? [high, 0] : [0, high],
      }
    }
    case "kick": {
      const over = KICK.tell + KICK.go
      if (gate.t >= over + KICK.back) return start("rest")
      const pulled = mix(HOMES[0], HOMES[0] + 90, smooth(part(t, 0, 30)))
      const x = mix(pulled, 30, part(t, KICK.tell, KICK.go))
      const back = smooth(part(t, over, KICK.back))
      const high = Math.sin(back * Math.PI)
      return {
        ...next,
        feet: [mix(x, HOMES[0], back), mix(feet[1], HOMES[1], 0.1)],
        up: [high, 0],
      }
    }
    case "flags":
      return t >= FLAGS_STEPS * FLAGS.count ? start("rest") : next
  }
}

const stepThing = (each: Thing, speed: number): Thing => {
  const t = each.t + 1
  switch (each.kind) {
    case "javelin":
      return {
        ...each,
        t,
        x: t < JAVELIN.tell ? each.x : each.x - JAVELIN.speed,
      }
    case "tire":
    case "hopper":
      return { ...each, t, x: each.x - speed - TIRE.speed }
    case "block":
      return { ...each, t: each.x < BLOCK.from ? t : 0, x: each.x - speed }
    default:
      return { ...each, t, x: each.x - speed }
  }
}
const lands = ({ things }: Race): readonly Platform[] =>
  things.flatMap((each) => {
    const { kind, x, wide, y } = each
    if (kind === "bridge") return [{ left: x, right: x + wide, y }]
    if (kind !== "block" || !isLying(each)) return []
    return [{ left: x, right: x + wide, y: GROUND_Y - BLOCK.high }]
  })

/** Once all has gone by, something else comes. */
const send = (s: Race, { roll }: Context): Race => {
  if (s.leg > 1) {
    // Now and then there is still a hurdle, but not while it does something.
    const isCalm = s.gate.act === "kick" || s.gate.act === "stomp"
    if (isCalm || s.things.length > 0 || s.rest > 0) return s
    return { ...s, things: [hurdle(0)], rest: 200 }
  }
  const isBusy =
    s.swoop !== null ||
    s.ow > 0 ||
    s.things.some(({ x, wide }) => x + wide > NEXT_AT)
  if (isBusy || s.rest > 0) return s
  const all = PATTERNS[s.leg]
  // The first two come in the same order each time: he has to show off.
  const shown = s.last === -1 ? (s.leg === 0 ? 0 : 2) : null
  const drawn = roll(all.length - 1)
  const next = shown ?? (drawn >= s.last ? drawn + 1 : drawn)
  const { things, isSwoop, isErased } = all[next]
  return {
    ...s,
    things: [...s.things, ...things],
    last: next,
    rest: REST,
    swoop: isSwoop ? 0 : null,
    erased: isErased ? 0 : s.erased,
  }
}

const topOf = (leg: number) =>
  LEG_HP.slice(leg).reduce((sum, each) => sum + each, 0)
/** Nobody gets through two legs at once. */
const lose = (s: Race, hp: number): Race => ({
  ...s,
  hp: Math.max(topOf(s.leg + 1), s.hp - hp),
})
/** What he cheats with helps whoever stands on it, and that costs him his lead. */
const useThings = (s: Race, player: Context["player"]): Race => {
  if (!player.grounded || player.y === GROUND_Y || s.mood !== "run") return s
  const i = s.things.findIndex(
    ({ kind, x, wide }) =>
      (kind === "block" || kind === "bridge") &&
      player.x > x - 14 &&
      player.x < x + wide + 14,
  )
  const used = s.things[i]
  if (!used || used.isUsed) return s
  const isBlock = used.kind === "block"
  const next: Race = {
    ...s,
    things: s.things.with(i, { ...used, isUsed: true }),
    isClimbed: s.isClimbed || isBlock,
    isCrossed: s.isCrossed || !isBlock,
  }
  return lose(next, isBlock ? LOSES.block : LOSES.bridge)
}
const step = (before: Race, context: Context): Race => {
  const { player } = context
  const speed = speedOf(before)
  const moved = before.things
    .map((each) => stepThing(each, speed))
    .filter(({ x, wide }) => x + wide > -120)
  let s: Race = {
    ...before,
    t: before.t + 1,
    time: before.time + 1,
    far: before.far + speed,
    things: moved,
    rest: Math.max(0, before.rest - 1),
    ow: Math.max(0, before.ow - 1),
    erased: before.erased + 1,
  }
  s = useThings(s, player)
  if (s.swoop !== null) {
    const isOver = s.swoop >= SWOOP.tell + SWOOP_GOES
    s = isOver ? { ...s, swoop: null, ow: OW } : { ...s, swoop: s.swoop + 1 }
  }
  switch (s.mood) {
    case "ready":
      return s.t < READY.steps ? s : { ...s, mood: "run", t: 0 }
    case "run": {
      if (s.hp <= topOf(s.leg + 1)) {
        const isLast = s.leg === LEG_HP.length - 1
        const line = clamp(player.x, 220, 1000)
        // What is still on the way isn't in anybody's way any more.
        if (isLast) return { ...s, mood: "finish", t: 0, things: [], line }
        // He lets go of whatever he was doing, but not in the player's lane.
        if (s.swoop === null) return { ...s, mood: "change", t: 0 }
      }
      const gate = s.leg === 2 ? stepGate(s.gate, context) : s.gate
      return send({ ...s, gate }, context)
    }
    case "change":
      if (s.t === CHANGE.turns) return { ...s, leg: s.leg + 1, last: -1, ow: 0 }
      return s.t < CHANGE.steps ? s : { ...s, mood: "run", t: 0 }
    case "finish":
      // It comes down on whoever is there.
      return s.t < FINISH.says + 40
        ? { ...s, line: clamp(player.x, 220, 1060) }
        : s
  }
}

// ---- What hurts, and what can be hurt

const dangerOf = (each: Thing): readonly Box[] => {
  const { kind, x, wide, t } = each
  const middle = x + wide / 2
  switch (kind) {
    case "hurdle":
      return [boxAround(middle, GROUND_Y - 28, HURDLE.wide - 14, 56)]
    case "wall": {
      const high = WALL.high - 8
      return [boxAround(middle, GROUND_Y - high / 2, WALL.wide - 12, high)]
    }
    case "block": {
      const isFalling = t > BLOCK.tell && !isLying(each)
      const y = blockY(each) - BLOCK.high / 2
      return isFalling
        ? [boxAround(middle, y, BLOCK.wide - 16, BLOCK.high - 8)]
        : []
    }
    case "javelin":
      return t < JAVELIN.tell ? [] : [boxAround(x, JAVELIN.y, 120, 14)]
    case "tire":
    case "hopper":
      return [boxAround(x, tireY(each), TIRE.r * 1.5, TIRE.r * 1.5)]
    default:
      return []
  }
}
const gateDanger = ({ act, t, feet, up, aim }: Gate): readonly Box[] => {
  if (act === "stomp") {
    const at = t % STOMP_STEPS
    const i = Math.floor((t - 1) / STOMP_STEPS) % 2
    const isDown = at > STOMP.tell + 2 && at < STOMP.tell + STOMP.fall + 6
    if (!isDown) return []
    return [boxAround(feet[i], GROUND_Y - 60 - up[i] * 200, 62, 116)]
  }
  if (act === "kick") {
    const isOn = t > KICK.tell && t < KICK.tell + KICK.go
    return isOn ? [boxAround(feet[0], GROUND_Y - 30, 62, 56)] : []
  }
  if (act !== "flags") return []
  const now = flagsOf({ act, t, feet, up, aim })
  const isOn =
    now.t > FLAGS.tell + 2 && now.t < FLAGS.tell + FLAGS.fall + FLAGS.lie / 2
  if (!isOn) return []
  return now.places.map((x) => boxAround(x, flagY(now.t) - 50, 52, 96))
}
const hazards = (s: Race): readonly Box[] => {
  if (s.mood === "finish" || s.mood === "ready") return []
  const rides = s.swoop !== null && s.swoop > SWOOP.tell
  const { x, y } = rivalAt(s)
  return [
    ...s.things.flatMap(dangerOf),
    ...(rides ? [boxAround(x, y, SWOOP.wide - 26, SWOOP.high - 10)] : []),
    ...(s.leg === 2 && s.mood === "run" ? gateDanger(s.gate) : []),
  ]
}
const targets = (s: Race) => {
  if (s.mood === "finish" || s.mood === "ready") return []
  const tires = s.things.flatMap((each, i) =>
    each.kind === "tire" || each.kind === "hopper"
      ? [{ id: `${i}`, box: boxAround(each.x, tireY(each), 68, 68) }]
      : [],
  )
  if (s.leg === 2) {
    const { x, y } = bannerOf(s.gate)
    return [...tires, { id: "gate", box: boxAround(x, y, 280, 110) }]
  }
  const { x, y } = rivalAt(s)
  return [...tires, { id: "rival", box: boxAround(x, y, 150, 96) }]
}
const hit = (s: Race, id: string): Race => {
  if (id !== "rival" && id !== "gate") {
    const i = Number(id)
    const { hp } = s.things[i]
    if (hp <= 1) return { ...s, things: s.things.filter((_, at) => at !== i) }
    return { ...s, things: s.things.with(i, { ...s.things[i], hp: hp - 1 }) }
  }
  if (s.mood !== "run") return s
  return lose(s, s.ow > 0 ? 2 : 1)
}

// ---- What is told of it

const news = (before: Race, now: Race): News => {
  const isNow = (check: (s: Race) => boolean) => check(now) && !check(before)
  const isAt = (mood: Race["mood"], at: number) =>
    isNow((s) => s.mood === mood && s.t >= at)
  const events: GameEvent[] = []
  const come = (check: (each: Thing) => boolean) =>
    now.things.filter(check).length > before.things.filter(check).length
  if (isAt("ready", READY.set)) events.push("zip")
  if (isAt("ready", READY.goes)) events.push("roar")
  if (isNow(({ erased }) => erased === 1)) events.push("rustle")
  if (come((each) => each.kind === "block" && isLying(each)))
    events.push("slam")
  if (come(({ kind, t }) => kind === "javelin" && t >= JAVELIN.tell)) {
    events.push("throw")
  }
  if (isNow(({ swoop }) => swoop === 1)) events.push("charge")
  if (isNow(({ swoop }) => swoop === SWOOP.tell)) events.push("zip")
  if (isNow(({ ow }) => ow > 0)) events.push("crash")
  const tires = ({ kind }: Thing) => kind === "tire" || kind === "hopper"
  if (come(tires)) events.push("creak")
  if (isAt("change", CHANGE.turns)) events.push("scribble", "evolve")
  if (now.leg === 2 && now.mood === "run") {
    const { act, t } = now.gate
    const { t: at } = flagsOf(now.gate)
    const isStomp =
      act === "stomp" && t % STOMP_STEPS === STOMP.tell + STOMP.fall
    if (isStomp) events.push("slam")
    if (act === "kick" && t === 1) events.push("growl")
    if (act === "kick" && t === KICK.tell) events.push("zip")
    if (act === "flags" && at === FLAGS.tell) events.push("throw")
  }
  if (isAt("finish", 1)) events.push("roar")
  if (isAt("finish", FINISH.falls)) events.push("crash")
  if (isAt("finish", FINISH.says + 10)) events.push("scribble")
  if (isAt("finish", FINISH.lands)) events.push("slam", "evolve")

  const said = {
    course: isAt("ready", 2),
    go: isAt("ready", READY.set),
    myLane: isNow(({ erased, last }) => erased < 9 && last >= 0),
    myBlocks: isNow(({ isClimbed }) => isClimbed),
    motorcycle: isNow(({ leg }) => leg === 1),
    onPurpose: isNow(({ ow }) => ow > 0),
    myBridge: isNow(({ isCrossed }) => isCrossed),
    runaway: isNow(({ leg }) => leg === 2),
    here: isAt("finish", FINISH.says),
    count: isAt("finish", FINISH.counts),
  } satisfies Partial<Record<keyof typeof SCRIPT, boolean>>
  const beats = Object.keys(said) as (keyof typeof said)[]
  return { events, beat: beats.find((beat) => said[beat]) }
}

const cue = ({ mood, leg, t, ow }: Race): Cue => {
  if (mood === "ready") {
    return t < READY.set ? { lead: null, wild: 0 } : { lead: "all", wild: 0.4 }
  }
  if (mood === "finish") {
    const isHeld = t > FINISH.falls && t < FINISH.lands
    return isHeld ? { lead: null, wild: 0 } : { lead: "all", wild: 0.3 }
  }
  // It holds its breath as he crashes.
  if (ow > OW - 24) return { lead: null, wild: 0 }
  return [
    { lead: "real", wild: 0.25 } as const,
    { lead: "anime", wild: 0.55 } as const,
    { lead: "weird", wild: 0.8 } as const,
  ][leg]
}

const CALM: Gate = { act: "rest", t: 0, feet: HOMES, up: [0, 0], aim: 0 }
const create = (): Race => ({
  hp: HP,
  leg: 0,
  mood: "ready",
  t: 0,
  time: 0,
  far: 0,
  things: [],
  rest: 0,
  last: -1,
  swoop: null,
  ow: 0,
  erased: 999,
  gate: CALM,
  isClimbed: false,
  isCrossed: false,
  line: 0,
})
const JUST_ALIVE = 0.0001

export const RACE: Duel<Race> = {
  create,
  // Whoever has got to a leg doesn't have to run those before it again.
  again: ({ leg }) =>
    leg === 0
      ? { ...create(), t: READY.set - 10 }
      : { ...create(), leg, hp: topOf(leg), mood: "run", rest: 40 },
  step,
  hazards,
  targets,
  hit,
  health: ({ mood, t, hp }) =>
    mood === "finish" && t >= FINISH.steps ? 0 : Math.max(JUST_ALIVE, hp / HP),
  land: (s) => ({
    pits: s.things
      .filter(({ kind }) => kind === "pit")
      .map(({ x, wide }) => ({ left: x, right: x + wide })),
    platforms: lands(s),
  }),
  news,
  cue,
}
