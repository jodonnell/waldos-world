import { boxAround, type Box } from "./box"
import type { Context, Duel, News } from "./duel"
import type { GameEvent } from "./game"
import { GROUND_Y, PAGE_HEIGHT, PAGE_WIDTH, type Platform } from "./terrain"

/**
 * Morgan's tiger of shapes falls apart and builds itself up wrong, each time as a PLACE: a
 * house with two floors, a tower that topples, a mouth around the whole page. At half health
 * Waldo says that the floor is lava. Now the player can only stand on the tiger, so that the
 * tiger has to hit itself. Before each build it stands there for a moment as a small wrong
 * tiger, whose shape tells what comes.
 */

const HP = 465
/** Waldo helps a little early, so that the round over the lava gets as far as its finale. */
const LAVA_AT = 0.54
const HEART_DAMAGE = 2
export const MIDDLE = 640

// Between two builds, and at the start.
const INTRO = 100
export const FLY = 54
/** The small wrong tiger: how long it takes to snap together, and how long it stands there. */
const WRONG_SNAP = 28
const WRONG = WRONG_SNAP + 30

// The house: over it or under it?
export const FLOOR_Y = 432
export const HOUSE_HALF = 520
const HOUSE_X = 120
export const HOUSE_TELL = 58
export const HOUSE_STRIKE = 24
const HOUSE_REST = 24
const HOUSE_TIMES = 3
const BELLY = 42
export const BELLY_FULL = 146
export const STRIPE = 74
/** How often it goes for the floor that the player is on. */
const HOUSE_AIMS = 75

// The tower: a leg walks off, and it falls to that side.
const LEG_TELL = 42
const LEG_SPEED = 8.5
export const LEAN_FROM = LEG_TELL + 34
export const LEAN_TELL = 52
const FALL = 20
const LIE = 74
const RISE = 34
/** The second time it leans the wrong way first. The real lean still gets all of its time. */
const FAKE = 36
const FAKE_LEAN = 0.17
export const FALL_FROM = LEAN_FROM + LEAN_TELL
export const LIE_FROM = FALL_FROM + FALL
export const RISE_FROM = LIE_FROM + LIE
const TOWER_LENGTH = RISE_FROM + RISE
const TOWER_TIMES = 2
export const LEAN = 0.2
/** It slides so far as it falls, or there would be room behind its head. */
const SLIDE = 90
/** It lies on the ground, not in it. */
const LIFT = 98
const LEG_HIGH = 130

// The mouth: which tooth is missing?
export const TEETH = 12
export const TOOTH = PAGE_WIDTH / TEETH
/** The first bite is slow. In the last the tooth grows back, and another falls out with this much time left. */
const CHOMP_TELLS = [88, 80, 112]
const CHOMP_SWITCH = 38
const CHOMP_AWAY = 2
export const CHOMP_SNAP = 7
export const CHOMP_SHUT = 12
const CHOMP_OPEN = 20
const CHOMP_TIMES = CHOMP_TELLS.length
export const JAW_Y = 262
export const JAW_DROP = 106
export const TOOTH_LONG = 88
const TOOTH_UP = 130

// The floor is lava.
const REEL = 56
export const LAVA_COMES = 130
export const RAFTS = [210, 640, 1070]
const RAFT_HALF = 138
export const RAFT_Y = 530
/** Long enough to run from the far end of one raft to the next. */
const PAW_TELL = 64
const PAW_TELL_LATER = 56
const PAW_SLAM = 7
const PAW_STAY = 14
const PAW_LIFT = 17
const PAW_AFTER = PAW_SLAM + PAW_STAY + PAW_LIFT
const PAW_TIMES = 3
const PAW_TIMES_LATER = 2
export const PAW_HALF = 130
/** What it costs it to hit itself: as much as nine bullets. */
const SELF_HIT = 9
export const OW = 46
const BUMP = 90
export const TAIL_TELL = 58
const TAIL_SPEED = 11.5
export const TAIL_LONG = 225
const TAIL_LENGTH = TAIL_TELL + Math.ceil((PAGE_WIDTH + TAIL_LONG) / TAIL_SPEED)
const TAIL_TIMES = 2
const LOOK = { x: MIDDLE, y: 190 }
const GLIDE = 0.09
const STEPS = [
  { x: 425, y: 412, half: 95 },
  { x: 855, y: 412, half: 95 },
  { x: 640, y: 296, half: 115 },
]
/** From here on the legs carry, and are drawn solid. */
export const CLIMB_CARRY = 34
export const CLIMB_TELL = 92
export const CLIMB_RISE = 46
const CLIMB_STAY = 56
const CLIMB_SECOND = CLIMB_TELL + CLIMB_RISE + CLIMB_STAY
export const CLIMB_TOP = CLIMB_SECOND + CLIMB_RISE
const CLIMB_FALL = CLIMB_TOP + 34
/** The rafts are back before the legs go, and they blink for so long. */
const LAVA_SINKS = 40
export const CLIMB_BLINK = 62
export const CLIMB_GONE = CLIMB_FALL + LAVA_SINKS + CLIMB_BLINK
const CLIMB_LENGTH = CLIMB_GONE + 14
/** At last it builds what it was asked for, and stands there with it for a moment. */
export const END = { snap: 74, steps: 190 }
export const LAVA_REST = 640
export const LAVA_ONE = 446
export const LAVA_TWO = 328

/** For all pieces the same, so that each can fly from any place to any other. `a` and `b` are sizes. */
export type Pose = Readonly<{
  x: number
  y: number
  a: number
  b: number
  turn: number
}>
export const PIECES = [
  "body",
  "left",
  "right",
  "leg0",
  "leg1",
  "leg2",
  "leg3",
  "tail",
  "heart",
  "head",
] as const
export type Piece = (typeof PIECES)[number]
export type Poses = Readonly<Record<Piece, Pose>>
type Build = "right" | "wrong" | "house" | "tower" | "mouth" | "heap" | "rafts"
type Mood =
  | "intro"
  | "wrong"
  | "fly"
  | "stripes"
  | "belly"
  | "timber"
  | "chomp"
  | "reel"
  | "lava"
  | "paws"
  | "tail"
  | "climb"
  | "end"
export type Builder = Readonly<{
  hp: number
  build: Build
  /** What the wrong tiger is going to be. */
  next: Build
  mood: Mood
  /** Steps in this mood, and how often it did it in this build. */
  t: number
  n: number
  /** How many builds there were. */
  turn: number
  from: Poses | null
  /** Where the head is in the house, or where the tower falls. */
  side: 1 | -1
  gap: number
  /** The gap that has grown back, and when the gap fell out. */
  was: number
  gapAt: number
  isLow: boolean
  paws: readonly number[]
  bump: Readonly<{ raft: number; left: number }> | null
  ow: number
  /** Its heart was just hit. */
  flash: number
  /** Where the head hovers over the lava. It glides from place to place. */
  look: Readonly<{ x: number; y: number }>
  isLava: boolean
}>

const pose = (x: number, y: number, a: number, b: number, turn = 0): Pose => ({
  x,
  y,
  a,
  b,
  turn,
})
const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const part = (t: number, from: number, long: number) =>
  clamp((t - from) / long)
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (k: number) => k * k * (3 - 2 * k)
const shake = (t: number, by: number) => Math.sin(t * 1.9) * by
/** Up and down again: from 0 to 1 while it strikes. */
export const strike = (
  t: number,
  tell: number,
  go: number,
  stay: number,
  back: number,
) => part(t, tell, go) - part(t, tell + go + stay, back)

// ---- Where the pieces are, in each build ----

const REST: Poses = {
  body: pose(860, 510, 130, 100, Math.PI),
  left: pose(860, 505, 0, 0, Math.PI),
  right: pose(860, 505, 0, 0, Math.PI),
  leg0: pose(765, 540, 26, 80),
  leg1: pose(815, 540, 26, 80),
  leg2: pose(905, 540, 26, 80),
  leg3: pose(955, 540, 26, 80),
  tail: pose(1010, 430, 0.6, 0),
  heart: pose(900, 465, 20, 0),
  head: pose(730, 400, 0.5, 0),
}
const HEAP: Poses = {
  body: pose(650, 578, 150, 90, Math.PI),
  left: pose(640, 575, 90, 60, Math.PI),
  right: pose(660, 575, 90, 60, Math.PI),
  leg0: pose(500, 565, 26, 90, 1.5),
  leg1: pose(560, 550, 26, 90, 0.6),
  leg2: pose(790, 555, 26, 90, -0.8),
  leg3: pose(840, 566, 26, 90, 1.7),
  tail: pose(740, 480, 0.6, 0, 1.2),
  heart: pose(570, 500, 26, 0),
  head: pose(650, 440, 0.6, 0, 2.7),
}

/** Each is wrong in its own way, and looks a bit like the place that it becomes. */
const wrong = ({ next, side, t }: Builder): Poses => {
  const x = MIDDLE + side * 320,
    sway = Math.sin(t / 5) * 0.06,
    at = (dx: number) => x + dx * side,
    none = pose(x, 500, 0, 0, Math.PI)
  const sides = { left: none, right: none }
  // A rug, with its legs in the air and its head at the back.
  if (next === "house")
    return {
      ...sides,
      body: pose(x, 540, 190, 38, 0),
      leg0: pose(at(-150), 505, 26, 74, Math.PI + sway),
      leg1: pose(at(-70), 505, 26, 74, Math.PI - sway),
      leg2: pose(at(40), 505, 26, 74, Math.PI + sway),
      leg3: pose(at(110), 505, 26, 74, Math.PI - sway),
      tail: pose(at(-215), 490, 0.6, 0, sway),
      heart: pose(at(-15), 558, 22, 0),
      head: pose(at(205), 480, 0.55, 0, Math.PI + sway),
    }
  // Its tail is its neck.
  if (next === "tower")
    return {
      ...sides,
      body: pose(x, 505, 100, 90, Math.PI),
      leg0: pose(x - 70, 540, 26, 80),
      leg1: pose(x - 25, 540, 26, 80),
      leg2: pose(x + 25, 540, 26, 80),
      leg3: pose(x + 70, 540, 26, 80),
      tail: pose(x + sway * 100, 340, 0.85, 0, sway),
      heart: pose(x, 465, 22, 0),
      head: pose(x + sway * 420, 195, 0.55, 0, sway * 3),
    }
  // All mouth, with its body for a hat.
  return {
    ...sides,
    body: pose(x, 270, 90, 64, Math.PI + sway),
    leg0: pose(x - 75, 540, 26, 80),
    leg1: pose(x - 28, 545, 26, 70),
    leg2: pose(x + 28, 545, 26, 70),
    leg3: pose(x + 75, 540, 26, 80),
    tail: pose(x, 160, 0.5, 0, sway * 3),
    heart: pose(x, 535, 24, 0),
    head: pose(x, 400, 0.98, 0, sway),
  }
}

const bellyOf = ({ mood, t }: Builder) =>
  mood !== "belly"
    ? BELLY
    : mix(
        BELLY +
          part(t, 0, HOUSE_TELL) * 30 +
          (t < HOUSE_TELL ? shake(t, 4) : 0),
        BELLY_FULL,
        strike(t, HOUSE_TELL, 5, HOUSE_STRIKE - 5, 12),
      )
const house = (s: Builder): Poses => {
  const at = (x: number) => MIDDLE + s.side * x,
    breath =
      s.mood === "belly"
        ? part(s.t, 0, HOUSE_TELL) - part(s.t, HOUSE_TELL, 5)
        : 0
  const angry = s.mood === "stripes" && s.t < HOUSE_TELL ? shake(s.t, 0.09) : 0
  const leg = (x: number) => pose(at(x), 508, 24, 144)
  const body = pose(at(-HOUSE_X), FLOOR_Y, HOUSE_HALF, bellyOf(s), 0)
  return {
    body,
    left: { ...body, a: 0, b: 0 },
    right: { ...body, a: 0, b: 0 },
    leg0: leg(-600),
    leg1: leg(-330),
    leg2: leg(60),
    leg3: leg(360),
    tail: pose(at(-605), 350, 0.6, 0),
    heart: pose(at(330), 505 + Math.sin(s.t / 12) * 4, 25, 0),
    head: pose(
      at(522),
      440 + (s.mood === "stripes" ? 0 : -breath * 14),
      0.68 + breath * 0.1,
      0,
      angry,
    ),
  }
}

const fakeOf = ({ mood, n }: Builder) =>
  mood === "timber" && n % 2 === 1 ? FAKE : 0
/** The time in the fall. It stands still while the tower leans the wrong way. */
export const clock = (s: Builder) =>
  s.t < LEAN_FROM ? s.t : Math.max(LEAN_FROM, s.t - fakeOf(s))
const towerLean = (s: Builder) => {
  if (s.mood !== "timber") return 0
  const t = clock(s),
    fake = fakeOf(s)
  if (fake > 0 && t === LEAN_FROM)
    return -FAKE_LEAN * Math.sin(part(s.t, LEAN_FROM, fake) * Math.PI)
  const lean =
    LEAN * smooth(part(t, LEAN_FROM, LEAN_TELL)) +
    (t > LEAN_FROM && t < FALL_FROM ? shake(t, 0.018) : 0)
  const down = part(t, FALL_FROM, FALL) ** 2,
    up = smooth(part(t, RISE_FROM, RISE))
  return mix(mix(lean, Math.PI / 2, down), 0, up)
}
const tower = (s: Builder): Poses => {
  const lean = towerLean(s) * s.side,
    fallen = (Math.max(0, towerLean(s)) / (Math.PI / 2)) ** 2,
    slide = fallen * SLIDE * s.side,
    t = clock(s)
  const at = (along: number, beside: number, a: number, b: number, turn = 0) =>
    pose(
      MIDDLE + slide + along * Math.sin(lean) + beside * Math.cos(lean),
      GROUND_Y -
        fallen * LIFT -
        along * Math.cos(lean) +
        beside * Math.sin(lean),
      a,
      b,
      turn + lean,
    )
  // The leg on the side where it is going to fall gets bored, and walks off.
  const walk = s.mood === "timber" ? Math.max(0, t - LEG_TELL) * LEG_SPEED : 0,
    tap =
      s.mood === "timber" && t < LEG_TELL ? Math.abs(Math.sin(t / 4)) * 16 : 0
  const home = MIDDLE + s.side * 38,
    off = home + s.side * walk
  const back = s.mood === "timber" ? smooth(part(t, RISE_FROM, RISE)) : 1
  const walker =
    s.mood !== "timber"
      ? at(65, s.side * 38, 30, LEG_HIGH)
      : back > 0
        ? pose(
            mix(home + s.side * 760, home, back),
            515 - Math.sin(back * Math.PI) * 330,
            30,
            LEG_HIGH,
            back * Math.PI * 2 * -s.side,
          )
        : pose(
            off,
            515 + 8 - tap - (walk > 0 ? Math.abs(Math.sin(walk / 34)) * 22 : 0),
            34,
            112,
            walk > 0 ? Math.sin(walk / 17) * 0.22 : 0,
          )
  const stays = at(
    65,
    -s.side *
      38 *
      (1 - (towerLean(s) > 0 ? part(t, LEG_TELL, 20) * (1 - back) : 0)),
    30,
    LEG_HIGH,
  )
  const body = at(130, 0, 92, 96, Math.PI)
  const isDown = s.mood === "timber" && t >= LIE_FROM && t < RISE_FROM
  return {
    body,
    left: { ...body, a: 0, b: 0 },
    right: { ...body, a: 0, b: 0 },
    leg0: s.side > 0 ? stays : walker,
    leg1: s.side > 0 ? walker : stays,
    leg2: at(250, 0, 44, 170, Math.PI / 2),
    leg3: at(295, 0, 44, 140, -Math.PI / 2),
    tail: at(200, -s.side * 118, 0.5, 0),
    heart: isDown
      ? pose(MIDDLE + s.side * (SLIDE + 190), 372 + Math.sin(t / 6) * 6, 28, 0)
      : at(178, 0, 22, 0),
    head: at(
      420,
      0,
      0.68,
      0,
      s.mood === "timber" && t > LEG_TELL && t < FALL_FROM
        ? shake(t / 3, 0.12)
        : 0,
    ),
  }
}

export const chompTell = ({ n }: Builder) => CHOMP_TELLS[n] ?? CHOMP_TELLS[0]
export const jaw = (s: Builder) => {
  const tell = chompTell(s)
  return s.mood !== "chomp"
    ? 0
    : strike(s.t, tell, CHOMP_SNAP, CHOMP_SHUT, CHOMP_OPEN) -
        0.16 * (part(s.t, tell - 26, 18) - part(s.t, tell, 3))
}
const mouth = (s: Builder): Poses => {
  const down = jaw(s) * JAW_DROP,
    body = pose(MIDDLE, GROUND_Y, 660, 120, 0),
    swing = Math.sin(s.t / 17) * 0.12
  return {
    body,
    left: { ...body, a: 0, b: 0 },
    right: { ...body, a: 0, b: 0 },
    leg0: pose(12, 410, 44, 330),
    leg1: pose(-60, 410, 44, 330),
    leg2: pose(1340, 410, 44, 330),
    leg3: pose(1268, 410, 44, 330),
    tail: pose(MIDDLE, JAW_Y + 45 + down * 0.4, 0.55, 0, swing),
    heart: pose(MIDDLE - swing * 90, JAW_Y + 112 + down * 0.4, 28, 0),
    head: pose(MIDDLE, 128 + down, 1.4, 0),
  }
}

/** Its first round over the lava has turn 3. */
const LAVA_TURN = 3
export const pawTell = ({ turn }: Builder) =>
  turn > LAVA_TURN ? PAW_TELL_LATER : PAW_TELL
const pawDown = (s: Builder) =>
  s.mood !== "paws" ? 0 : strike(s.t, pawTell(s), PAW_SLAM, PAW_STAY, PAW_LIFT)
export const tailX = (s: Builder) => {
  const gone =
    Math.max(0, s.t - TAIL_TELL) * TAIL_SPEED -
    (s.t < TAIL_TELL ? 30 - part(s.t, 0, 20) * 90 : -60)
  return s.side > 0 ? PAGE_WIDTH + TAIL_LONG / 2 - gone : gone - TAIL_LONG / 2
}
export const lavaY = ({ mood, t }: Builder) => {
  if (mood !== "climb") return LAVA_REST
  const one = smooth(part(t, CLIMB_TELL, CLIMB_RISE)),
    two = smooth(part(t, CLIMB_SECOND, CLIMB_RISE)),
    down = smooth(part(t, CLIMB_FALL, LAVA_SINKS))
  return mix(mix(mix(LAVA_REST, LAVA_ONE, one), LAVA_TWO, two), LAVA_REST, down)
}
const lookOf = ({ mood, n, side }: Builder) => {
  // At the other side, to see the tail hit the player. Its own mistake.
  if (mood === "tail") return { x: side < 0 ? 1215 : 65, y: 385 }
  if (mood === "climb") return { x: MIDDLE, y: 122 }
  // Between two rafts, so that it hides no paw.
  return mood === "paws" ? { x: n % 2 === 0 ? 855 : 425, y: 200 } : LOOK
}
const rafts = (s: Builder): Poses => {
  const hurt = s.ow > 0 ? shake(s.t, 0.25) : 0,
    bob = (i: number) => Math.sin(s.t / 15 + i * 2) * 3,
    dip = (i: number) =>
      s.mood === "paws" && s.paws.includes(i) ? pawDown(s) * 10 : 0
  const raft = (i: number) =>
    pose(RAFTS[i], RAFT_Y + bob(i) * 0.5 + dip(i), RAFT_HALF, 62)
  const isTail = s.mood === "tail",
    climbs =
      s.mood === "climb"
        ? smooth(part(s.t, 0, CLIMB_CARRY - 4)) -
          smooth(part(s.t, CLIMB_GONE, 14))
        : 0
  const rattle =
    s.mood === "climb" && s.t > CLIMB_FALL + LAVA_SINKS ? shake(s.t, 3) : 0
  const step = (i: number, x: number) =>
    pose(
      mix(x, STEPS[i].x, climbs) + rattle,
      mix(-90, STEPS[i].y + 14, climbs),
      28,
      STEPS[i].half * 2,
      Math.PI / 2,
    )
  const head = pose(
    s.look.x,
    s.look.y + Math.sin(s.t / 14) * 5,
    0.56 * (1 - 0.16 * Math.abs(Math.sin(s.ow / 6)) * part(s.ow, 0, OW)),
    0,
    hurt,
  )
  return {
    left: raft(0),
    body: raft(1),
    right: raft(2),
    leg0: step(0, 425),
    leg1: step(1, 855),
    leg2: step(2, 640),
    leg3: pose(200, -120, 28, 190, 1.5),
    tail: pose(isTail ? tailX(s) : 1400, isTail ? tailY(s) : 200, 0.6, 0),
    heart: s.bump
      ? pose(RAFTS[s.bump.raft], RAFT_Y - 26, 27, 0)
      : pose(head.x, head.y + 108 + Math.sin(s.t / 9) * 5, 24, 0),
    head,
  }
}
export const tailY = ({ isLow }: Builder) => (isLow ? RAFT_Y - 26 : RAFT_Y - 92)

export const BUILDS: Record<Build, (s: Builder) => Poses> = {
  right: () => REST,
  wrong,
  heap: () => HEAP,
  house,
  tower,
  mouth,
  rafts,
}
const LOOSE: Partial<Record<Mood, number>> = {
  end: END.snap,
  fly: FLY,
  lava: FLY,
  reel: 26,
  wrong: WRONG_SNAP,
}
const isLoose = ({ mood }: Builder) => mood in LOOSE
/** From 0 to 1, for each piece that flies. */
export const arrived = (s: Builder, i: number) => {
  const long = LOOSE[s.mood]
  return long === undefined
    ? 1
    : smooth(part(s.t, (i * (long - 16)) / 26, long - 16))
}
export const posesOf = (s: Builder): Poses => {
  const to = BUILDS[s.build](s)
  if (!s.from || !isLoose(s)) return to
  const from = s.from
  return Object.fromEntries(
    PIECES.map((name, i) => {
      // One after the other, in a bow, and spinning.
      const k = arrived(s, i),
        a = from[name],
        b = to[name]
      return [
        name,
        pose(
          mix(a.x, b.x, k),
          mix(a.y, b.y, k) -
            (s.mood === "reel" ? 0 : Math.sin(k * Math.PI) * 90),
          mix(a.a, b.a, k),
          mix(a.b, b.b, k),
          mix(a.turn, b.turn, k) +
            (name === "body" || name === "head"
              ? 0
              : Math.sin(k * Math.PI) * 2),
        ),
      ]
    }),
  ) as unknown as Poses
}

// ---- What it does ----

export const FIRST: readonly Build[] = ["house", "mouth", "tower"]

const begin = (
  s: Builder,
  mood: Mood,
  more: Partial<Builder> = {},
): Builder => ({ ...s, mood, t: 0, ...more })
const fly = (s: Builder, { player }: Context): Builder => {
  const next = FIRST[s.turn % FIRST.length]
  // The wrong tiger stands where the player isn't, and there the head goes too.
  return begin(s, "wrong", {
    from: posesOf(s),
    build: "wrong",
    next,
    turn: s.turn + 1,
    n: 0,
    side: player.x < MIDDLE ? 1 : -1,
  })
}
/** Some teeth away from the player, and not where it was. */
const newGap = (
  x: number,
  old: number,
  away: number,
  roll: Context["roll"],
) => {
  const here = Math.floor(x / TOOTH),
    both = [here - away, here + away].filter((gap) => gap >= 0 && gap < TEETH),
    other = both.filter((gap) => gap !== old),
    from = other.length > 0 ? other : both
  return from[roll(from.length)]
}
const HOUSES: readonly Mood[] = ["stripes", "belly"]
const next = (s: Builder, context: Context): Builder => {
  const { player, roll } = context,
    n = s.mood === "fly" ? 0 : s.n + 1,
    side = player.x < MIDDLE ? (-1 as const) : (1 as const)
  if (s.build === "house" && n < HOUSE_TIMES) {
    const isOver = player.y <= FLOOR_Y + 4,
      isAimed = roll(100) < HOUSE_AIMS
    return begin(s, HOUSES[isOver === isAimed ? 0 : 1], { n })
  }
  if (s.build === "tower" && n < TOWER_TIMES)
    return begin(s, "timber", { n, side })
  if (s.build === "mouth" && n < CHOMP_TIMES) {
    return begin(s, "chomp", {
      n,
      gap: newGap(player.x, -1, n === 0 ? 1 + roll(2) : CHOMP_AWAY, roll),
      was: -1,
      gapAt: 0,
    })
  }
  return fly(s, context)
}
const nearest = (x: number) =>
  RAFTS.reduce(
    (best, at, i) => (Math.abs(at - x) < Math.abs(RAFTS[best] - x) ? i : best),
    0,
  )
const ride = (
  s: Builder,
  { player, roll }: Context,
  mood: Mood,
  n: number,
): Builder => {
  if (mood === "paws") {
    const here = nearest(player.x)
    // Then with two at once. The raft that is left is always next to the player's.
    return begin(s, "paws", {
      n,
      paws:
        n >= 1 || s.turn > LAVA_TURN
          ? [here, here === 1 ? roll(2) * 2 : 2 - here]
          : [here],
    })
  }
  if (mood === "tail")
    return begin(s, "tail", {
      n,
      isLow: n === 0 ? roll(2) === 0 : !s.isLow,
      side: n > 0 ? s.side : player.x < MIDDLE ? 1 : -1,
    })
  return begin(s, mood, { n })
}
const nextRide = (s: Builder, context: Context): Builder => {
  const n = s.n + 1
  if (s.mood === "paws")
    return n < (s.turn > LAVA_TURN ? PAW_TIMES_LATER : PAW_TIMES)
      ? ride(s, context, "paws", n)
      : ride(s, context, "tail", 0)
  if (s.mood === "tail")
    return n < TAIL_TIMES
      ? ride(s, context, "tail", n)
      : ride(s, context, "climb", 0)
  return ride({ ...s, turn: s.turn + 1 }, context, "paws", 0)
}
const lengthOf = (s: Builder) =>
  s.mood === "paws"
    ? pawTell(s) + PAW_AFTER
    : s.mood === "chomp"
      ? chompTell(s) + CHOMP_SNAP + CHOMP_SHUT + CHOMP_OPEN
      : LENGTH[s.mood] + fakeOf(s)
const LENGTH: Record<Exclude<Mood, "paws" | "chomp">, number> = {
  intro: INTRO,
  wrong: WRONG,
  fly: FLY,
  stripes: HOUSE_TELL + HOUSE_STRIKE + HOUSE_REST,
  belly: HOUSE_TELL + HOUSE_STRIKE + HOUSE_REST,
  timber: TOWER_LENGTH,
  reel: REEL,
  lava: LAVA_COMES,
  tail: TAIL_LENGTH,
  climb: CLIMB_LENGTH,
  end: Infinity,
}
const isBroken = ({ mood, isLava }: Builder) =>
  isLava || mood === "reel" || mood === "lava"

const step = (before: Builder, context: Context): Builder => {
  const s: Builder = {
    ...before,
    t: before.t + 1,
    ow: Math.max(0, before.ow - 1),
    flash: Math.max(0, before.flash - 1),
    bump:
      before.bump && before.bump.left > 1
        ? { ...before.bump, left: before.bump.left - 1 }
        : null,
  }
  const goal = lookOf(s),
    look = { x: mix(s.look.x, goal.x, GLIDE), y: mix(s.look.y, goal.y, GLIDE) }
  return happen({ ...s, look }, context)
}
const ouch = (s: Builder): Builder => ({
  ...s,
  hp: Math.max(0, s.hp - SELF_HIT),
  ow: OW,
})
const happen = (s: Builder, context: Context): Builder => {
  if (s.mood === "end") return s
  // It has had enough, and at last builds what it was asked for.
  if (s.hp <= 0)
    return begin(s, "end", {
      from: posesOf(s),
      build: "right",
      isLava: false,
      bump: null,
    })
  if (!isBroken(s) && s.hp <= HP * LAVA_AT)
    return begin(s, "reel", {
      from: posesOf(s),
      build: "heap",
      n: 0,
      turn: LAVA_TURN,
    })
  // It has no choice but to hit itself.
  if (s.mood === "paws" && s.t === pawTell(s) + PAW_SLAM)
    return { ...ouch(s), bump: { raft: s.paws[0], left: BUMP } }
  if (s.mood === "tail" && s.t === TAIL_LENGTH - 14) return ouch(s)
  // Its own lava, on its own body.
  if (s.mood === "climb" && s.t === CLIMB_TELL + 14) return ouch(s)
  if (s.mood === "chomp" && s.n === CHOMP_TIMES - 1 && s.t === CHOMP_SWITCH)
    return {
      ...s,
      was: s.gap,
      gapAt: s.t,
      gap: newGap(context.player.x, s.gap, CHOMP_AWAY, context.roll),
    }
  if (s.t < lengthOf(s)) return s
  if (s.mood === "wrong")
    return begin(s, "fly", { from: posesOf(s), build: s.next })
  if (s.mood === "intro") return fly(s, context)
  if (s.mood === "reel") return begin(s, "lava", { from: HEAP, build: "rafts" })
  if (s.mood === "lava") return ride({ ...s, isLava: true }, context, "paws", 0)
  return s.isLava ? nextRide(s, context) : next(s, context)
}

// ---- What hurts, and what can be hurt ----

const headBox = ({ x, y, a }: Pose, by = 1) =>
  boxAround(x, y + 14 * a, 270 * a * by, 300 * a * by)
const box = (
  left: number,
  top: number,
  right: number,
  bottom: number,
): Box => ({ left, top, width: right - left, height: bottom - top })
/** In the first bite two teeth are out, so that everybody gets it. */
export const isOut = (s: Builder, i: number) =>
  i === s.gap || (s.n === 0 && i === s.gap + 1)
export const toothUp = (s: Builder) => mix(0.12, 1, clamp(jaw(s))) * TOOTH_UP

const hazards = (s: Builder): readonly Box[] => {
  const p = posesOf(s)
  if (s.build === "house" && s.mood !== "fly") {
    const isOut = s.t >= HOUSE_TELL + 3 && s.t < HOUSE_TELL + HOUSE_STRIKE + 2,
      { x } = p.body
    return [
      headBox(p.head, 0.75),
      ...(s.mood === "stripes" && isOut
        ? [
            box(
              x - HOUSE_HALF + 12,
              FLOOR_Y - STRIPE + 14,
              x + HOUSE_HALF - 12,
              FLOOR_Y - 2,
            ),
          ]
        : []),
      ...(s.mood === "belly" && isOut
        ? [
            box(
              x - HOUSE_HALF + 24,
              FLOOR_Y + 20,
              x + HOUSE_HALF - 24,
              FLOOR_Y + bellyOf(s) - 6,
            ),
          ]
        : []),
    ]
  }
  if (s.mood === "timber") {
    const walker = s.side > 0 ? p.leg1 : p.leg0
    const t = clock(s)
    if (t > LEG_TELL && t < FALL_FROM)
      return [boxAround(walker.x, walker.y + 8, 34, 96)]
    if (t < FALL_FROM || t > LIE_FROM + 3) return []
    return [
      headBox(p.head, 0.75),
      boxAround(p.leg2.x, p.leg2.y, 60, 140),
      boxAround(p.leg3.x, p.leg3.y, 60, 130),
      boxAround(p.body.x + s.side * 40, p.body.y, 80, 150),
    ]
  }
  if (s.mood === "chomp") {
    if (jaw(s) < 0.35) return []
    const up = toothUp(s),
      top = JAW_Y + jaw(s) * JAW_DROP
    return [...Array(TEETH).keys()]
      .filter((i) => !isOut(s, i))
      .flatMap((i) => {
        const x = (i + 0.5) * TOOTH
        return [
          box(
            x - TOOTH * 0.44,
            GROUND_Y - up * 0.35,
            x + TOOTH * 0.44,
            GROUND_Y,
          ),
          boxAround(x, GROUND_Y - up * 0.55, TOOTH * 0.5, up * 0.5),
          boxAround(x, top + TOOTH_LONG * 0.4, TOOTH * 0.5, TOOTH_LONG * 0.8),
        ]
      })
  }
  if (
    s.mood === "paws" &&
    s.t > pawTell(s) &&
    s.t < pawTell(s) + PAW_SLAM + PAW_STAY
  ) {
    const foot = pawY(s)
    return s.paws.map((i) =>
      box(RAFTS[i] - PAW_HALF, foot - 200, RAFTS[i] + PAW_HALF, foot),
    )
  }
  if (s.mood === "tail")
    return [boxAround(tailX(s), tailY(s), TAIL_LONG + 16, s.isLow ? 36 : 68)]
  if (s.mood === "climb" && lavaY(s) < RAFT_Y + 20)
    return [box(0, lavaY(s) + 8, 1280, PAGE_HEIGHT)]
  return []
}
export const pawY = (s: Builder) =>
  mix(
    mix(-60, 150, smooth(part(s.t, 0, 16))) +
      (s.t < pawTell(s)
        ? shake(s.t, 5) - part(s.t, pawTell(s) - 14, 12) * 46
        : 0),
    RAFT_Y,
    pawDown(s) ** 2,
  )

const targets = (s: Builder) => {
  if (s.mood === "end") return []
  const p = posesOf(s),
    { heart } = p,
    isHidden = s.mood === "belly" && bellyOf(s) > 80
  return [
    ...(isHidden
      ? []
      : [
          {
            id: "heart",
            box: boxAround(heart.x, heart.y, heart.a * 2 + 8, heart.a * 2 + 8),
          },
        ]),
    {
      id: "head",
      box:
        s.build === "mouth" && s.mood !== "fly"
          ? box(0, 0, 1280, JAW_Y + jaw(s) * JAW_DROP)
          : headBox(p.head),
    },
    ...(s.build === "tower" && s.mood !== "fly"
      ? [p.leg2, p.leg3].map((leg, i) => ({
          id: `block${i}`,
          box: boxAround(leg.x, leg.y, 100, 60),
        }))
      : []),
  ]
}

/** How much of the ground Waldo has turned into lava, from 0 to 1. */
export const scribbledTo = (t: number) => part(t, 20, LAVA_COMES - 34)

/** What was not so before, and is now. */
const news = (before: Builder, after: Builder): News => {
  const events: GameEvent[] = []
  const starts = (mood: Mood) =>
    after.mood === mood && (before.mood !== mood || after.t < before.t)
  const passes = (mood: Mood, at: number) =>
    after.mood === mood &&
    before.mood === mood &&
    before.t < at &&
    after.t >= at
  if (starts("fly") || starts("wrong") || starts("end")) events.push("rustle")
  if (
    passes("wrong", WRONG_SNAP) ||
    passes("fly", FLY - 14) ||
    passes("lava", FLY - 14)
  )
    events.push("smack")
  if (passes("stripes", HOUSE_TELL)) events.push("zip")
  if (starts("belly")) events.push("inhale")
  if (passes("belly", HOUSE_TELL)) events.push("slam")
  if (passes("timber", LEG_TELL)) events.push("pop")
  if (after.mood === "timber" && before.mood === "timber") {
    if (clock(before) <= LEAN_FROM && clock(after) > LEAN_FROM)
      events.push("creak")
    if (clock(before) < LIE_FROM && clock(after) >= LIE_FROM)
      events.push("crash")
  }
  if (starts("chomp") || (after.mood === "chomp" && after.gap !== before.gap))
    events.push("pop")
  if (passes("chomp", chompTell(after) + CHOMP_SNAP - 2)) events.push("chomp")
  if (starts("reel")) events.push("reel")
  if (starts("lava") || passes("lava", 40) || passes("lava", 70))
    events.push("scribble")
  if (passes("paws", pawTell(after) + PAW_SLAM)) events.push("slam")
  if (after.ow > before.ow) events.push("smack")
  if (starts("tail")) events.push("growl")
  if (passes("tail", TAIL_TELL)) events.push("zip")
  if (passes("climb", CLIMB_TELL) || passes("climb", CLIMB_SECOND))
    events.push("gurgle", "sizzle")
  if (passes("end", END.snap)) events.push("smack")
  return { events, beat: beatOf(before, after, starts, passes) }
}
type When = (mood: Mood) => boolean
const beatOf = (
  before: Builder,
  after: Builder,
  starts: When,
  passes: (mood: Mood, at: number) => boolean,
): News["beat"] => {
  if (passes("intro", 1)) return "normal"
  if (starts("wrong") && after.next === "house") return "rug"
  if (starts("wrong") && after.next === "tower") return "iSaid"
  if (starts("lava")) return "floor"
  if (after.mood === "paws" && after.ow > before.ow) return "yourself"
  return passes("end", END.snap) ? "atLast" : undefined
}

export const BUILDER: Duel<Builder> = {
  create: () => ({
    hp: HP,
    build: "right",
    next: "house",
    mood: "intro",
    t: 0,
    n: 0,
    turn: 0,
    from: null,
    side: 1,
    gap: 0,
    was: -1,
    gapAt: 0,
    isLow: true,
    paws: [],
    bump: null,
    ow: 0,
    flash: 0,
    look: LOOK,
    isLava: false,
  }),
  step,
  hazards,
  targets,
  hit: (s, id) => ({
    ...s,
    flash: id === "heart" ? 6 : s.flash,
    hp: Math.max(0, s.hp - (id === "heart" ? HEART_DAMAGE : 1)),
  }),
  // It isn't over before it has built the right one.
  health: (s) =>
    s.mood === "end" && s.t >= END.steps ? 0 : Math.max(1, s.hp) / HP,
  land: (s) => {
    const platforms: Platform[] = []
    const house = MIDDLE - s.side * HOUSE_X
    if (s.build === "house" && (s.mood !== "fly" || s.t > FLY - 12))
      platforms.push({
        left: house - HOUSE_HALF,
        right: house + HOUSE_HALF,
        y: FLOOR_Y,
      })
    if (s.build === "rafts" && (s.isLava || s.t > FLY))
      platforms.push(
        ...RAFTS.map((x) => ({
          left: x - RAFT_HALF,
          right: x + RAFT_HALF,
          y: RAFT_Y,
        })),
      )
    if (s.mood === "climb" && s.t > CLIMB_CARRY && s.t < CLIMB_GONE)
      platforms.push(
        ...STEPS.map(({ x, y, half }) => ({
          left: x - half,
          right: x + half,
          y,
        })),
      )
    return {
      pits: s.isLava ? [{ left: -40, right: PAGE_WIDTH + 40 }] : [],
      platforms,
    }
  },
  news,
}
