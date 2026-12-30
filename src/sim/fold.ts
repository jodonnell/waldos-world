import { boxAround, type Box } from "./box"
import { mix, part, smooth } from "./builder"
import { STYLES, type Style } from "./chimera"
import type { Context, Cue, Duel, News } from "./duel"
import type { GameEvent } from "./game"
import { clamp } from "./shifter"
import { GROUND_Y, PAGE_WIDTH } from "./terrain"

/**
 * Three kids draw a tiger on one folded sheet: a head, a middle and legs, and nobody sees
 * the others'. The head hits a place from above, the middle reaches out sideways, and the
 * legs come along the floor. Each kid has another way to do each of these.
 * The strip whose turn it is has a golden edge. Shoot the paper anywhere until that one tears:
 * it is turned over to the next kid's, and its attack is off. Three strips of one kid are a finished tiger,
 * which only poses. Folded up, a bullet goes through all the layers.
 * In the end the sheet is as large as the page, and folds with the player on it.
 */

// ---- What can be tuned
const HP = 640
/** Below this there are two strips at once, then Waldo's staples, and then everything. */
const TWO_AT = 0.76
const STAPLE_AT = 0.54
const MAD_AT = 0.2
const RIP_COSTS = 40

const DAMAGE = { calm: 1, active: 2, folded: 2, whole: 3 }
/** So many hits tear a strip. While it attacks each hit counts twice. */
export const TEAR = { small: 14, big: 13 }
export const FLIP = 26

// The sheet, and folding it.
const HOME = 1085
export const HALF = 185
export const STRIP = 186
export const INTRO = { lands: 30, opens: 66, unfolds: 36, steps: 118 }
export const FOLD = { down: 22, flat: 44, up: 28 }
const FOLD_STEPS = FOLD.down + FOLD.flat + FOLD.up
const PACKET = 0.1
const REST = 8
const WHOLE = 120
/** Between one danger and the next. Below 0 if both can be avoided together. */
const GAP = { usual: 6, easy: -14 }

// The head: a place, from above.
const EYE_Y = 112
export const BEAM = { tell: 52, fire: 18, again: 38, wide: 46 }
export const SECOND_BEAM = BEAM.tell + BEAM.fire + BEAM.again
export const CUT = { tell: 54, fall: 14, lie: 12, apart: 196, size: 104 }
export const BITE = { tell: 52, go: 8, stay: 14, back: 22, wide: 170 }
export const EYE = { tell: 46, speed: 6.4, hop: 58, high: 235, r: 42 }
// The middle: sideways.
export const TUMMY = { tell: 54, fire: 26, top: 385, bottom: 532 }
export const SHELF = {
  out: 26,
  tell: 74,
  fall: 9,
  lie: 34,
  back: 18,
  y: 466,
  thick: 34,
  long: 600,
}
export const SWIPE = { tell: 50, go: 10, stay: 8, back: 20, reach: 450 }
export const GRAB = {
  follow: 46,
  tell: 82,
  go: 8,
  stay: 14,
  back: 24,
  wide: 118,
  y: 300,
  speed: 22,
}
// The legs: along the floor.
export const KICK = { tell: 48, every: 54, count: 3, speed: 10.5, high: 56 }
export const CONES = { tell: 54, up: 20, wide: 116, high: 150 }
export const LEAP = { tell: 58, fly: 48, high: 330, land: 16 }
export const RUN = { tell: 46, speed: 9.5, turn: 26, wide: 104, high: 54 }

export const STAPLE = { at: [40, 74], steps: 118 }
const STRAIN = 62
export const RIP = 150
export const GROW = 96

// The big paper: three columns.
export const COLUMN_WIDE = PAGE_WIDTH / 3
export const SPIN = { locks: [16, 28, 40], steps: 46 }
export const COLUMN = { tell: 66, stay: 18, back: 14 }
const SECOND = 54
/** When it is mad, a column strikes so long after the page begins to fold. */
const SLAP_COLUMN = 30
export const SLAP = { tell: 84, go: 6, stay: 16, back: 26 }
const SLAP_STEPS = SLAP.tell + SLAP.go + SLAP.stay + SLAP.back
/** Where the page folds, and to which side the flap falls. */
export const CREASES = [
  { at: COLUMN_WIDE, way: 1, wide: COLUMN_WIDE },
  { at: COLUMN_WIDE * 2, way: -1, wide: COLUMN_WIDE },
  { at: PAGE_WIDTH / 2, way: 1, wide: PAGE_WIDTH / 2 },
  { at: PAGE_WIDTH / 2, way: -1, wide: PAGE_WIDTH / 2 },
] as const

/** The end, in which the paper folds itself up. */
export const END = {
  mad: 62,
  folds: [66, 100, 130, 156],
  fold: 18,
  plane: 206,
  steps: 318,
}

type Side = 1 | -1
type Strip = Readonly<{
  style: Style
  /** Whose it was before, for as long as it is turned over. */
  old: Style
  wear: number
  flip: number
}>
export type Attack = Readonly<{
  slot: number
  style: Style
  t: number
  /** Where it will hit, and the edge of the sheet that it comes from. */
  x: number
  edge: number
  dir: Side
  isBig: boolean
}>
type Mood =
  | "intro"
  | "play"
  | "fold"
  | "whole"
  | "staple"
  | "strain"
  | "rip"
  | "grow"
  | "spin"
  | "columns"
  | "slap"
  | "end"
export type Fold = Readonly<{
  hp: number
  mood: Mood
  t: number
  /** Steps since it began. */
  time: number
  /** Its head, its middle and its legs. */
  strips: readonly Strip[]
  attacks: readonly Attack[]
  /** The strip that is next. 3 if all had their turn. */
  next: number
  rest: number
  side: Side
  /** How often each kid had each strip, so that all of them get their turn. */
  used: readonly (readonly number[])[]
  isStapled: boolean
  isBig: boolean
  crease: number
  rounds: number
  wholes: number
  /** Whether Waldo has asked what it is. */
  isAsked: boolean
}>
type Point = readonly [number, number]
type Strike = readonly [at: number, event: GameEvent]
export type MoveName =
  | "beam"
  | "cuts"
  | "bite"
  | "eye"
  | "tummy"
  | "shelf"
  | "swipe"
  | "grab"
  | "kicks"
  | "cones"
  | "leap"
  | "run"
  | "column"
type Move = Readonly<{
  name: MoveName
  /** It hurts from its first step to its last, and is over after `long`. */
  first: number
  last: number
  long: number
  boxes: (a: Attack) => readonly Box[]
  /** What is heard while it warns, and when it strikes. */
  tell: GameEvent
  strikes: readonly Strike[]
}>

const range = (count: number) => Array.from({ length: count }, (_, i) => i)
const between = (x1: number, y1: number, x2: number, y2: number): Box => ({
  left: Math.min(x1, x2),
  top: Math.min(y1, y2),
  width: Math.abs(x2 - x1),
  height: Math.abs(y2 - y1),
})
export const after = (style: Style): Style =>
  STYLES[(STYLES.indexOf(style) + 1) % STYLES.length]
/** So far out of the sheet. */
export const out = (a: Attack, far: number) => a.edge + a.dir * far

// ---- Where everything is in the twelve attacks

export const isBeam = (t: number) =>
  (t >= BEAM.tell && t < BEAM.tell + BEAM.fire) ||
  (t >= SECOND_BEAM && t < SECOND_BEAM + BEAM.fire)
export const eyeOf = (a: Attack): Point => [a.edge - a.dir * (HALF - 40), EYE_Y]
export const cutsOf = (a: Attack) =>
  [-1, 0, 1]
    .map((i) => a.x + i * CUT.apart)
    .filter((x) => (x - a.edge) * a.dir > 0)
export const cutY = (t: number) =>
  mix(170, GROUND_Y - CUT.size / 2, part(t, CUT.tell, CUT.fall) ** 2)
export const biteOf = (t: number) =>
  part(t, BITE.tell, BITE.go) -
  smooth(part(t, BITE.tell + BITE.go + BITE.stay, BITE.back))
const EYE_FALL = 26
export const eyeAt = (a: Attack, t: number): Point => {
  const gone = t - EYE.tell
  const [x] = eyeOf(a)
  if (gone < 0) return [x, EYE_Y]
  if (gone < EYE_FALL) {
    const k = gone / EYE_FALL
    return [mix(x, out(a, 90), k), mix(EYE_Y, GROUND_Y - EYE.r, k ** 2)]
  }
  const k = ((gone - EYE_FALL) % EYE.hop) / EYE.hop
  return [
    out(a, 90 + (gone - EYE_FALL) * EYE.speed),
    GROUND_Y - EYE.r - 4 * k * (1 - k) * EYE.high,
  ]
}
const EYE_LONG = EYE.tell + EYE_FALL + Math.ceil(900 / EYE.speed)
const SHELF_BACK = SHELF.tell + SHELF.fall + SHELF.lie
export const shelfOut = (t: number) =>
  smooth(part(t, 0, SHELF.out)) - smooth(part(t, SHELF_BACK, SHELF.back))
export const shelfY = (t: number) =>
  mix(SHELF.y, GROUND_Y - SHELF.thick, part(t, SHELF.tell, SHELF.fall))
export const grabOf = (t: number) =>
  part(t, GRAB.tell, GRAB.go) -
  smooth(part(t, GRAB.tell + GRAB.go + GRAB.stay, GRAB.back))
/** How far each of the kicks has got. */
export const kicksOf = (a: Attack) =>
  range(KICK.count)
    .map((i) => a.t - KICK.tell - i * KICK.every)
    .filter((gone) => gone >= 0)
    .map((gone) => gone * KICK.speed)
export const KICK_LAST = KICK.tell + (KICK.count - 1) * KICK.every
/** Every other cone, and then the others. */
export const conesOf = (a: Attack, turn: number) =>
  range(9)
    .filter((i) => i % 2 === turn)
    .map((i) => out(a, (i + 0.5) * CONES.wide))
    .filter((x) => x > 0 && x < PAGE_WIDTH)
export const conesFrom = (turn: number) => (CONES.tell + CONES.up) * turn
export const coneUp = (t: number, turn: number) => {
  const from = conesFrom(turn) + CONES.tell
  return part(t, from, 5) - part(t, from + CONES.up, 8)
}
const RUN_FAR = 850
export const RUN_OUT = Math.ceil(RUN_FAR / RUN.speed)
export const runAt = (t: number) => {
  const gone = Math.max(0, t - RUN.tell)
  if (gone < RUN_OUT) return gone * RUN.speed
  const back = Math.max(0, gone - RUN_OUT - RUN.turn)
  return Math.max(0, RUN_FAR - back * RUN.speed)
}

// ---- The twelve attacks: which strip, and whose

const HEADS: Readonly<Record<Style, Move>> = {
  // Twice at where the player is.
  anime: {
    name: "beam",
    first: BEAM.tell,
    last: SECOND_BEAM + BEAM.fire,
    long: SECOND_BEAM + BEAM.fire + 10,
    boxes: (a) => {
      if (!isBeam(a.t)) return []
      const [x, y] = eyeOf(a)
      const size = BEAM.wide * 0.75
      const along = range(26).map((i) => {
        const k = (i + 1) / 26
        return boxAround(mix(x, a.x, k), mix(y, GROUND_Y, k), size, size)
      })
      return [boxAround(a.x, GROUND_Y - 32, 124, 64), ...along]
    },
    tell: "charge",
    strikes: [
      [BEAM.tell, "beam"],
      [SECOND_BEAM, "beam"],
    ],
  },
  // Three shapes fall. Be between them.
  abstract: {
    name: "cuts",
    first: CUT.tell,
    last: CUT.tell + CUT.fall + CUT.lie,
    long: CUT.tell + CUT.fall + CUT.lie + 12,
    boxes: (a) =>
      a.t < CUT.tell || a.t > CUT.tell + CUT.fall + CUT.lie
        ? []
        : cutsOf(a).map((x) =>
            boxAround(x, cutY(a.t), CUT.size * 0.8, CUT.size * 0.9),
          ),
    tell: "rustle",
    strikes: [[CUT.tell + CUT.fall, "slam"]],
  },
  // It comes out of the paper, and bites where the player was.
  real: {
    name: "bite",
    first: BITE.tell,
    last: BITE.tell + BITE.go + BITE.stay,
    long: BITE.tell + BITE.go + BITE.stay + BITE.back,
    boxes: (a) => {
      if (a.t < BITE.tell + 3 || a.t > BITE.tell + BITE.go + BITE.stay)
        return []
      const k = biteOf(a.t)
      const x = mix(eyeOf(a)[0], a.x, k)
      const y = mix(EYE_Y, GROUND_Y - 82, k)
      return [boxAround(x, y, BITE.wide * 0.82, 160)]
    },
    tell: "growl",
    strikes: [[BITE.tell + 4, "chomp"]],
  },
  // It loses its eye, which bounces off. Run under it.
  weird: {
    name: "eye",
    first: EYE.tell + 8,
    last: EYE_LONG - 20,
    long: EYE_LONG,
    boxes: (a) =>
      a.t < EYE.tell + 4
        ? []
        : [boxAround(...eyeAt(a, a.t), EYE.r * 1.5, EYE.r * 1.5)],
    tell: "gurgle",
    strikes: [
      [EYE.tell, "pop"],
      ...range(3).map((i): Strike => [
        EYE.tell + EYE_FALL + i * EYE.hop,
        "smack",
      ]),
    ],
  },
}
const MIDDLES: Readonly<Record<Style, Move>> = {
  // Duck.
  anime: {
    name: "tummy",
    first: TUMMY.tell,
    last: TUMMY.tell + TUMMY.fire,
    long: TUMMY.tell + TUMMY.fire + 10,
    boxes: (a) => {
      if (a.t < TUMMY.tell || a.t >= TUMMY.tell + TUMMY.fire) return []
      const far = a.dir > 0 ? PAGE_WIDTH : 0
      return [between(out(a, 0), TUMMY.top + 8, far, TUMMY.bottom - 2)]
    },
    tell: "charge",
    strikes: [[TUMMY.tell, "beam"]],
  },
  // Its shelf falls down. Be on it, or past its end.
  abstract: {
    name: "shelf",
    first: SHELF.tell,
    last: SHELF.tell + SHELF.fall,
    long: SHELF_BACK + SHELF.back,
    boxes: (a) => {
      if (a.t < SHELF.tell || a.t > SHELF.tell + SHELF.fall) return []
      const y = shelfY(a.t)
      const low = Math.min(GROUND_Y, y + SHELF.thick + 14)
      return [between(out(a, 0), y + 14, out(a, SHELF.long - 6), low)]
    },
    tell: "creak",
    strikes: [[SHELF.tell + SHELF.fall, "slam"]],
  },
  // A real paw out of the paper. Be far away.
  real: {
    name: "swipe",
    first: SWIPE.tell,
    last: SWIPE.tell + SWIPE.go + SWIPE.stay,
    long: SWIPE.tell + SWIPE.go + SWIPE.stay + SWIPE.back,
    boxes: (a) => {
      if (a.t < SWIPE.tell + 2 || a.t > SWIPE.tell + SWIPE.go + SWIPE.stay) {
        return []
      }
      const far = SWIPE.reach * part(a.t, SWIPE.tell, SWIPE.go) - 10
      return [between(out(a, 0), 330, out(a, far), GROUND_Y)]
    },
    tell: "growl",
    strikes: [[SWIPE.tell + 2, "zip"]],
  },
  // A hand looks for the player, stops, and grabs.
  weird: {
    name: "grab",
    first: GRAB.tell,
    last: GRAB.tell + GRAB.go + GRAB.stay,
    long: GRAB.tell + GRAB.go + GRAB.stay + GRAB.back,
    boxes: (a) => {
      if (a.t < GRAB.tell + 2 || a.t > GRAB.tell + GRAB.go + GRAB.stay) {
        return []
      }
      const y = mix(GRAB.y, GROUND_Y - 70, grabOf(a.t))
      return [boxAround(a.x, y, GRAB.wide * 0.8, 130)]
    },
    tell: "gurgle",
    strikes: [[GRAB.tell + 4, "smack"]],
  },
}
const LEGS: Readonly<Record<Style, Move>> = {
  // Three kicks go along the floor. Jump, jump, jump.
  anime: {
    name: "kicks",
    first: KICK.tell,
    last: KICK_LAST + 40,
    long: KICK_LAST + Math.ceil(940 / KICK.speed),
    boxes: (a) =>
      kicksOf(a)
        .filter((far) => far < 960)
        .map((far) =>
          boxAround(
            out(a, far),
            GROUND_Y - KICK.high / 2 + 6,
            34,
            KICK.high - 12,
          ),
        ),
    tell: "charge",
    strikes: range(KICK.count).map((i): Strike => [
      KICK.tell + i * KICK.every,
      "zip",
    ]),
  },
  // Cones grow out of the floor, first these and then the others. Change places.
  abstract: {
    name: "cones",
    first: CONES.tell,
    last: (CONES.tell + CONES.up) * 2,
    long: (CONES.tell + CONES.up) * 2 + 10,
    boxes: (a) =>
      [0, 1].flatMap((turn) => {
        const up = coneUp(a.t, turn)
        if (up < 0.4) return []
        return conesOf(a, turn).flatMap((x) => [
          boxAround(x, GROUND_Y - 34, CONES.wide * 0.62, 68),
          boxAround(x, GROUND_Y - 90 * up, CONES.wide * 0.3, 70),
        ])
      }),
    tell: "creak",
    strikes: [
      [conesFrom(0) + CONES.tell + 2, "crash"],
      [conesFrom(1) + CONES.tell + 2, "crash"],
    ],
  },
  // All of the paper pounces to the other side. Run under it.
  real: {
    name: "leap",
    first: LEAP.tell,
    last: LEAP.tell + LEAP.fly,
    long: LEAP.tell + LEAP.fly + LEAP.land,
    boxes: () => [],
    tell: "growl",
    strikes: [
      [LEAP.tell, "roar"],
      [LEAP.tell + LEAP.fly, "slam"],
    ],
  },
  // Its legs run off without it, and come back for it.
  weird: {
    name: "run",
    first: RUN.tell,
    last: RUN.tell + RUN_OUT * 2 + RUN.turn - 20,
    long: RUN.tell + RUN_OUT * 2 + RUN.turn,
    boxes: (a) =>
      a.t < RUN.tell + 3 || runAt(a.t) < 8
        ? []
        : [
            boxAround(
              out(a, runAt(a.t)),
              GROUND_Y - RUN.high / 2,
              RUN.wide * 0.8,
              RUN.high,
            ),
          ],
    tell: "gurgle",
    strikes: [
      [RUN.tell, "zip"],
      [RUN.tell + RUN_OUT, "pop"],
      [RUN.tell + RUN_OUT + RUN.turn, "zip"],
    ],
  },
}
const MOVES = [HEADS, MIDDLES, LEGS]
/** On the big paper, whose column it is only changes what comes. */
const columnBy = (tell: GameEvent, strikes: GameEvent): Move => ({
  name: "column",
  first: COLUMN.tell,
  last: COLUMN.tell + COLUMN.stay,
  long: COLUMN.tell + COLUMN.stay + COLUMN.back,
  boxes: ({ t, slot }) => {
    if (t < COLUMN.tell || t > COLUMN.tell + COLUMN.stay) return []
    const left = slot * COLUMN_WIDE
    return [between(left + 20, 200, left + COLUMN_WIDE - 20, GROUND_Y)]
  },
  tell,
  strikes: [[COLUMN.tell, strikes]],
})
const COLUMNS: Readonly<Record<Style, Move>> = {
  anime: columnBy("charge", "beam"),
  abstract: columnBy("creak", "crash"),
  real: columnBy("growl", "slam"),
  weird: columnBy("gurgle", "smack"),
}
export const moveOf = (a: Attack): Move =>
  (a.isBig ? COLUMNS : MOVES[a.slot])[a.style]

// ---- What it does

const begin = (s: Fold, mood: Mood, more: Partial<Fold> = {}): Fold => ({
  ...s,
  mood,
  t: 0,
  ...more,
})
const homeOf = (side: Side) => PAGE_WIDTH / 2 + side * (HOME - PAGE_WIDTH / 2)
const start = (
  s: Fold,
  slot: number,
  { player }: Context,
  late = 0,
): Attack => {
  const dir: Side = s.side > 0 ? -1 : 1
  const edge = homeOf(s.side) + dir * HALF
  const far = edge + dir * 830
  const x = clamp(player.x, Math.min(edge, far) + 40, Math.max(edge, far) - 40)
  return {
    slot,
    style: s.strips[slot].style,
    t: -late,
    x: slot === 1 ? edge : x,
    edge,
    dir,
    isBig: s.isBig,
  }
}
/** Each strip is by a kid that hasn't had it as often as the others. */
const redraw = (s: Fold, roll: Context["roll"]): Fold => {
  const drawn = s.strips.map((strip, slot) => {
    const counts = s.used[slot]
    const timesOf = (style: Style) => counts[STYLES.indexOf(style)]
    const others = STYLES.filter((style) => style !== strip.style)
    const least = Math.min(...others.map(timesOf))
    const from = others.filter((style) => timesOf(style) === least)
    const style = from[roll(from.length)]
    return {
      strip: { style, old: strip.style, wear: 0, flip: 0 },
      used: counts.map((n, i) => (STYLES[i] === style ? n + 1 : n)),
    }
  })
  return {
    ...s,
    strips: drawn.map(({ strip }) => strip),
    used: drawn.map(({ used }) => used),
  }
}
const isWhole = ({ strips }: Fold) =>
  strips.every(({ style, flip }) => style === strips[0].style && flip === 0)
/** Whoever ducks is safe from both. */
const GO_TOGETHER: readonly MoveName[] = ["beam", "cuts", "bite"]

const play = (s: Fold, context: Context): Fold => {
  const last = s.attacks.at(-1)
  if (s.attacks.length === 0) {
    if (s.rest > 0) return { ...s, rest: s.rest - 1 }
    if (!s.isStapled && isWhole(s)) {
      return begin(s, "whole", { wholes: s.wholes + 1 })
    }
    if (!s.isStapled && s.hp <= HP * STAPLE_AT) return begin(s, "staple")
    if (s.next > 2) return begin(s, s.isStapled ? "strain" : "fold")
  }
  if (s.next > 2 || s.strips[s.next].flip > 0) return s
  const one = start(s, s.next, context)
  const move = moveOf(one)
  if (last) {
    const before = moveOf(last)
    const isEasy = move.name === "tummy" && GO_TOGETHER.includes(before.name)
    const gap = isEasy ? GAP.easy : GAP.usual
    const isOne = s.hp >= HP * TWO_AT || move.name === "leap"
    if (isOne || last.t + move.first < before.last + gap) return s
  }
  return { ...s, attacks: [...s.attacks, one], next: s.next + 1, rest: REST }
}

export const isMad = (s: Fold) => s.isBig && s.hp <= HP * MAD_AT
/**
 * The page always folds where the player is. When it is mad, a column strikes beside it a
 * little later, and only a bit of the page stays safe.
 */
const slapOn = (s: Fold, here: number, context: Context): Partial<Fold> => {
  const { player, roll } = context
  const pick = () => {
    if (here !== 1) return here === 0 ? 3 : 2
    if (roll(2)) return roll(2)
    return player.x < PAGE_WIDTH / 2 ? 3 : 2
  }
  const crease = pick()
  const beside = crease === 2 ? 0 : crease === 3 ? 2 : roll(2) * 2
  const attacks = isMad(s) ? [start(s, beside, context, SLAP_COLUMN)] : []
  return { crease, attacks }
}
const nextBig = (s: Fold, context: Context): Fold => {
  const { player, roll } = context
  const here = clamp(Math.floor(player.x / COLUMN_WIDE), 0, 2)
  if (s.mood === "spin") {
    // Two columns, and then the one that was safe, which is next to the player's.
    const other = here === 1 ? roll(2) * 2 : 2 - here
    const third = 3 - here - other
    const attacks = [
      start(s, here, context),
      ...(s.rounds > 0 ? [start(s, other, context)] : []),
      start(s, third, context, SECOND),
    ]
    return begin(s, "columns", { attacks, next: 3 })
  }
  if (s.mood === "columns") return begin(s, "slap", slapOn(s, here, context))
  return begin(s, "spin", { rounds: s.rounds + 1 })
}

const stepAttack = (a: Attack, { player }: Context): Attack => {
  const t = a.t + 1
  const { name } = moveOf(a)
  if (name === "grab" && t < GRAB.follow) {
    const x = a.x + clamp(player.x - a.x, -GRAB.speed, GRAB.speed)
    const near = out(a, 60)
    return { ...a, t, x: a.dir > 0 ? Math.max(near, x) : Math.min(near, x) }
  }
  // It aims anew for the second beam.
  if (name === "beam" && t === BEAM.tell + BEAM.fire + 1) {
    return { ...a, t, x: player.x }
  }
  return { ...a, t }
}

const stepMood = (s: Fold, context: Context): Fold => {
  switch (s.mood) {
    case "intro":
      return s.t < INTRO.steps ? s : begin(s, "play")
    case "play":
      return play(s, context)
    case "fold":
      if (s.t === FOLD.down + FOLD.flat) return redraw(s, context.roll)
      if (s.t < FOLD_STEPS) return s
      return begin(s, "play", { next: 0, rest: 8, rounds: s.rounds + 1 })
    // The other kids can't stand it.
    case "whole":
      return s.t < WHOLE ? s : begin(s, "fold")
    case "staple":
      if (s.t < STAPLE.steps) return s
      return begin(s, "play", { isStapled: true, next: 0, rest: 6 })
    case "strain":
      if (s.t < STRAIN) return s
      return begin(s, "rip", { hp: Math.max(HP * MAD_AT, s.hp - RIP_COSTS) })
    case "rip":
      return s.t < RIP ? s : begin(s, "grow", { rounds: 0 })
    case "grow":
      return s.t < GROW ? s : begin(s, "spin", { isBig: true })
    case "spin": {
      // They lock one after the other, from left to right.
      const slot = SPIN.locks.indexOf(s.t)
      if (slot < 0) return s.t < SPIN.steps ? s : nextBig(s, context)
      const { style: old } = s.strips[slot]
      const others = STYLES.filter((one) => one !== old)
      const strip = { style: others[context.roll(3)], old, wear: 0, flip: 0 }
      return { ...s, strips: s.strips.with(slot, strip) }
    }
    case "columns":
      return s.attacks.length > 0 ? s : nextBig(s, context)
    case "slap":
      if (s.t < SLAP_STEPS) return s
      return nextBig({ ...s, isAsked: s.isAsked || isMad(s) }, context)
    case "end":
      return s
  }
}
const step = (before: Fold, context: Context): Fold => {
  const { t, time } = before
  if (before.mood === "end") return { ...before, t: t + 1, time: time + 1 }
  const strips = before.strips.map((strip) =>
    strip.flip > 0 ? { ...strip, flip: strip.flip - 1 } : strip,
  )
  const s: Fold = { ...before, t: t + 1, time: time + 1, strips }
  if (s.hp <= 0) return begin(s, "end", { attacks: [] })
  const moved = s.attacks.map((a) => stepAttack(a, context))
  const isLanded = moved.some(
    (a) => moveOf(a).name === "leap" && a.t >= moveOf(a).long,
  )
  const side: Side = isLanded ? (s.side > 0 ? -1 : 1) : s.side
  const attacks = moved.filter((a) => a.t < moveOf(a).long)
  return stepMood({ ...s, attacks, side }, context)
}

// ---- Where the sheet is, what hurts, and what can be hurt

const leapOf = (s: Fold) => s.attacks.find((a) => moveOf(a).name === "leap")
const shake = (t: number, by: number) => Math.sin(t * 1.9) * by
/** Its middle, how far it is up, and how far it is open, from 0 to 1. */
export const sheetOf = (s: Fold) => {
  const home = homeOf(s.side)
  const { t } = s
  if (s.mood === "intro") {
    const open = smooth(part(t, INTRO.opens, INTRO.unfolds))
    const lift = mix(560, 0, part(t, 0, INTRO.lands) ** 2)
    return { x: home, lift, open: mix(PACKET, 1, open) }
  }
  if (s.mood === "fold") {
    const isShut =
      smooth(part(t, 0, FOLD.down)) -
      smooth(part(t, FOLD.down + FOLD.flat, FOLD.up))
    return { x: home, lift: 0, open: mix(1, PACKET, isShut) }
  }
  if (s.mood === "strain") {
    const x = home + shake(t, 6 * part(t, 0, STRAIN))
    const open = 1 - 0.13 * Math.abs(Math.sin(t / 7)) * part(t, 0, 20)
    return { x, lift: 0, open }
  }
  const leap = leapOf(s)
  if (!leap) return { x: home, lift: 0, open: 1 }
  const k = part(leap.t, LEAP.tell, LEAP.fly)
  const crouch =
    smooth(part(leap.t, 0, LEAP.tell)) -
    part(leap.t, LEAP.tell, 6) +
    Math.sin(part(leap.t, LEAP.tell + LEAP.fly, LEAP.land) * Math.PI)
  const x = mix(home, PAGE_WIDTH - home, k)
  return {
    x: x + (k === 0 ? shake(leap.t, crouch * 3) : 0),
    lift: 4 * k * (1 - k) * LEAP.high,
    open: 1 - 0.2 * crouch,
  }
}
export const isTorn = ({ mood }: Fold) => mood === "rip" || mood === "grow"
/**
 * How far the flap has been turned: 0 is flat, and half a turn is on the other side. It
 * stands up for as long as it warns.
 */
export const flapAngle = ({ t }: Fold) => {
  const up = 1.9
  const angle =
    t < SLAP.tell
      ? smooth(part(t, 0, SLAP.tell * 0.7)) * up + shake(t, 0.03)
      : mix(up, Math.PI, part(t, SLAP.tell, SLAP.go))
  const isBack = smooth(part(t, SLAP.tell + SLAP.go + SLAP.stay, SLAP.back))
  return Math.max(0, angle * (1 - isBack))
}
export const isFlapDown = ({ mood, t }: Fold) =>
  mood === "slap" &&
  t >= SLAP.tell + SLAP.go - 2 &&
  t < SLAP.tell + SLAP.go + SLAP.stay

const hazards = (s: Fold): readonly Box[] => {
  const boxes = s.attacks.flatMap((a) => moveOf(a).boxes(a))
  if (isFlapDown(s)) {
    const { at, way, wide } = CREASES[s.crease]
    return [
      ...boxes,
      between(at + way * 8, 0, at + way * (wide - 14), GROUND_Y),
    ]
  }
  const { x, lift, open } = sheetOf(s)
  const isCalm = isTorn(s) || s.mood === "intro" || s.mood === "whole"
  if (s.isBig || isCalm || s.mood === "end" || open <= 0.6) return boxes
  // The paper has sharp edges, but not when it is folded.
  const [top, low] = [GROUND_Y - lift - STRIP * 3 * open, GROUND_Y - lift - 8]
  return [...boxes, between(x - HALF + 24, top, x + HALF - 24, low)]
}

const isWarning = (a: Attack) => a.t < moveOf(a).first
/**
 * The strip whose turn it is: the one that warns, or else the next. Wherever the small sheet is
 * hit, this one rips, as from the ground one can hardly shoot at the others.
 */
export const turnOf = (s: Fold): number | null => {
  if (s.mood !== "play" || s.isStapled || s.isBig) return null
  const slot = s.attacks.find(isWarning)?.slot ?? s.next
  return slot < 3 && s.strips[slot].flip === 0 ? slot : null
}

/** Whether a strip attacks, and is hurt more. */
export const isSoft = (s: Fold, slot: number) =>
  s.attacks.some((a) => a.slot === slot && a.t >= 0 && a.t <= moveOf(a).last)
const targets = (s: Fold) => {
  if (s.mood === "end") return []
  if (s.isBig) {
    const isUp = s.mood === "slap" && flapAngle(s) > 0.7
    const { at, way } = CREASES[s.crease]
    return range(3)
      .filter((i) => !isUp || ((i + 0.5) * COLUMN_WIDE - at) * way > -1)
      .map((i) => {
        const left = i * COLUMN_WIDE
        return { id: `${i}`, box: between(left, 30, left + COLUMN_WIDE, 400) }
      })
  }
  const { x, lift, open } = sheetOf(s)
  if (isTorn(s)) {
    return [{ id: "all", box: boxAround(x - s.side * 130, 490, 620, 180) }]
  }
  const low = GROUND_Y - lift
  if (open < 0.4) {
    return [{ id: "all", box: between(x - HALF, low - 74, x + HALF, low) }]
  }
  const strips = range(3).map((i) => {
    const top = low - STRIP * (3 - i) * open
    return {
      id: `${i}`,
      box: between(x - HALF, top, x + HALF, top + STRIP * open),
    }
  })
  const hand = s.attacks.find(
    (a) =>
      moveOf(a).name === "grab" &&
      a.t > 22 &&
      a.t < GRAB.tell + GRAB.go + GRAB.stay,
  )
  if (!hand) return strips
  const y = mix(GRAB.y, GROUND_Y - 70, grabOf(hand.t))
  return [...strips, { id: "1", box: boxAround(hand.x, y, 110, 130) }]
}
const hit = (s: Fold, id: string): Fold => {
  const lose = (by: number) => ({ ...s, hp: Math.max(0, s.hp - by) })
  if (id === "all") return lose(DAMAGE.folded)
  if (s.mood === "whole") return lose(DAMAGE.whole)
  const by = isSoft(s, Number(id)) ? DAMAGE.active : DAMAGE.calm
  const less = lose(by)
  const isTearable = s.mood === "columns" || s.mood === "slap"
  const slot = s.isBig ? (isTearable ? Number(id) : null) : turnOf(s)
  if (slot === null) return less
  const strip = s.strips[slot]
  if (strip.flip > 0) return less
  const own = s.attacks.find((a) => a.slot === slot)
  // The small one is ripped only while it warns, so that one sees what it was good for.
  const isReady = s.isBig ? !own || isWarning(own) : own !== undefined
  const most = s.isBig ? TEAR.big : TEAR.small
  const wear =
    isReady || s.isBig ? strip.wear + by : Math.min(most - 1, strip.wear + by)
  if (wear < most || !isReady) {
    return { ...less, strips: s.strips.with(slot, { ...strip, wear }) }
  }
  // Torn: it is turned over to the next kid, and its warning was for nothing.
  const { style: old } = strip
  const next = { style: after(old), old, wear: 0, flip: FLIP }
  return {
    ...less,
    attacks: s.attacks.filter((a) => a !== own),
    rest: REST,
    strips: s.strips.with(slot, next),
  }
}

/** Where its head is. */
export const faceAt = (s: Fold) => {
  if (s.mood === "end") return { x: PAGE_WIDTH / 2, y: GROUND_Y - 150 }
  if (s.isBig) return { x: COLUMN_WIDE / 2, y: 250 }
  const { x, lift, open } = sheetOf(s)
  if (isTorn(s)) return { x: x - s.side * 130, y: 470 }
  return { x, y: GROUND_Y - lift - STRIP * 2.5 * open }
}

/** What was not so before, and is now. */
const news = (before: Fold, now: Fold): News => {
  const isNow = (check: (s: Fold) => boolean) => check(now) && !check(before)
  const isAt = (mood: Mood, at: number) =>
    isNow((s) => s.mood === mood && s.t >= at)
  const events: GameEvent[] = now.attacks.flatMap((a) => {
    const { tell, strikes } = moveOf(a)
    const told: GameEvent[] = a.t === 1 ? [tell] : []
    const struck = strikes.filter(([at]) => at === a.t)
    return [...told, ...struck.map(([, event]) => event)]
  })
  const moments: readonly (readonly [Mood, number, GameEvent])[] = [
    ["intro", INTRO.lands, "slam"],
    ["intro", INTRO.lands + 6, "scribble"],
    ["intro", INTRO.opens, "rustle"],
    ["intro", INTRO.opens + INTRO.unfolds, "evolve"],
    ["fold", 1, "rustle"],
    ["fold", FOLD.down, "scribble"],
    ["fold", FOLD.down + FOLD.flat, "rustle"],
    ["whole", 1, "evolve"],
    ...STAPLE.at.map((at) => ["staple", at, "smack"] as const),
    ["strain", 1, "creak"],
    ["rip", 1, "crash"],
    ["rip", 3, "rustle"],
    ["rip", 44, "scribble"],
    ["grow", 30, "rustle"],
    ["grow", GROW - 6, "slam"],
    ["spin", 1, "scribble"],
    ...SPIN.locks.map((at) => ["spin", at, "pop"] as const),
    ["slap", 1, "rustle"],
    ["slap", 40, "creak"],
    ["slap", SLAP.tell + SLAP.go, "slam"],
    ["end", 1, "roar"],
    ["end", 30, "scribble"],
    ...END.folds.map((at) => ["end", at + END.fold, "slam"] as const),
    ["end", END.plane - 26, "creak"],
    ["end", END.plane, "zip"],
  ]
  for (const [mood, at, event] of moments) {
    if (isAt(mood, at)) events.push(event)
  }
  if (now.strips.some(({ flip }) => flip === FLIP - 1)) {
    events.push("rustle", "scribble")
  }
  if (isNow(isMad)) events.push("roar")

  const isSaid = {
    peeking: isAt("intro", 4),
    touching: isNow(({ wholes }) => wholes > 0),
    stapling: isAt("staple", 0),
    ripping: isAt("rip", 0),
    paper: isAt("grow", 0),
    decide: isNow(({ isAsked }) => isAsked),
    goodPaper: isAt("end", END.plane + 5),
  }
  const said = Object.keys(isSaid) as (keyof typeof isSaid)[]
  return { events, beat: said.find((beat) => isSaid[beat]) }
}

const cue = (s: Fold): Cue => {
  const { mood, t } = s
  const isHeld =
    mood === "staple" ||
    (mood === "rip" && t < 50) ||
    (mood === "grow" && t < 60)
  if (isHeld) return { lead: null, wild: 0 }
  if (mood === "end") {
    if (t < END.mad) return { lead: "all", wild: 1 }
    return t < END.plane ? { lead: null, wild: 0 } : { lead: "all", wild: 0.3 }
  }
  if (mood === "whole") return { lead: s.strips[0].style, wild: 0.1 }
  if (s.isBig) return { lead: "all", wild: isMad(s) ? 1 : 0.8 }
  const lead = s.attacks.filter((a) => a.t >= 0).at(-1)?.style ?? "all"
  if (s.isStapled) return { lead, wild: 0.6 }
  return { lead, wild: s.hp < HP * TWO_AT ? 0.45 : 0.2 }
}

const FIRST: readonly Style[] = ["anime", "weird", "real"]
const JUST_ALIVE = 0.0001

export const FOLDED: Duel<Fold> = {
  create: () => ({
    hp: HP,
    mood: "intro",
    t: 0,
    time: 0,
    strips: FIRST.map((style) => ({ style, old: style, wear: 0, flip: 0 })),
    attacks: [],
    next: 0,
    rest: 0,
    side: 1,
    used: FIRST.map((first) =>
      STYLES.map((style) => (style === first ? 1 : 0)),
    ),
    isStapled: false,
    isBig: false,
    crease: 0,
    rounds: 0,
    wholes: 0,
    isAsked: false,
  }),
  step,
  hazards,
  targets,
  hit,
  // It isn't over before the paper is gone.
  health: (s) =>
    s.mood === "end"
      ? s.t < END.steps
        ? JUST_ALIVE
        : 0
      : Math.max(JUST_ALIVE, s.hp / HP),
  land: (s) => ({
    pits: [],
    platforms: s.attacks
      .filter(
        (a) =>
          moveOf(a).name === "shelf" && a.t >= SHELF.out && a.t < SHELF_BACK,
      )
      .map((a) => ({
        left: Math.min(out(a, 0), out(a, SHELF.long)),
        right: Math.max(out(a, 0), out(a, SHELF.long)),
        y: shelfY(a.t),
      })),
  }),
  news,
  cue,
}
