import { boxAround, type Box } from "./box"
import { mix, smooth as ease } from "./builder"
import { STYLES, type Style } from "./chimera"
import type { Context, Cue, Duel, News } from "./duel"
import type { GameEvent } from "./game"
import type { SCRIPT } from "./lines"
import { clamp } from "./shifter"
import { GROUND_Y, PAGE_WIDTH } from "./terrain"

/**
 * Four kids draw one tiger at once, so each draws a line and claims a strip of the page.
 * The tiger is so big that its arm reaches across all strips, and in each strip it is what that kid makes of it:
 *   DASH    anime: it flies at head height.              DUCK.
 *   JUNO    real: claws along the ground.                JUMP.
 *   MORGAN  flat shapes: blocks fall on the red tiles.   STAND ON TEAL.
 *   BENJI   weird: a floppy hand with shoes on.          SOFT, it never hurts. But the others push him out if you hide there.
 * The rule of a strip never changes. What changes is whose strip you are in when the arm comes.
 * Red is where it hurts, teal is where to be, and the gold bell is worth the most, in every style.
 */

// ---- What can be tuned
const HP = 1120
const HURT = { body: 1, head: 2, bell: 3, paw: 3, pop: 6, crash: 9 }
/** Below these parts of its health the next mood begins, once what is going on is over. */
const REIGNS_AT = 0.76,
  CLAIM_AT = 0.4
/** Before the climax it can't fall below this. */
const CLIMAX_LEFT = 0.29
const INTRO = 150,
  SILENCE = 80,
  END = 330
/** A line trembles first, with a dashed line where it goes. Then it moves. */
const LINES = { hold: 34, go: 36 },
  SHUFFLE = { hold: 10, go: 32 }
/** The arm: how fast it whooshes past, and how long it is. Together: how long it hurts at one place. */
export const ARM = { speed: 72, long: 1150, warn: 56 }
/** Heights over the ground. Ducked the player is 40 high, and a jump gets its feet to 170. */
export const HIGH = { from: 50, to: 190 }
export const LOW = 46
const BLOCK = 460
const TILE = 80
/** Who stands on a line isn't safe: this is less than half of the player. */
const EDGE = 10
export const BALL = { warn: 50, speed: 7, fast: 12, r: 32 }
const STUN = 74
/** Where it is safe, nobody can hide for long: how fast the others push Benji and Waldo out meanwhile, and how fast they come back. */
const PUSH = { out: 1.5, back: 0.5, least: 44 }
const BEAT = { first: 52, least: 36, faster: 4 }

export type Kid = Style | "waldo"
type Lot = readonly [Kid, number]
/** A strip of the page: where it is, and from where to where its lines move. */
export type Strip = Readonly<{
  kid: Kid
  x: number
  w: number
  from: readonly [number, number]
  to: readonly [number, number]
}>
type Side = "left" | "right" | "both"
/** One thing that it does. `strikes` are when the arm comes, in steps since the beat began. */
type Beat = Readonly<{
  name: string
  lead: Style | "all"
  lots?: readonly Lot[]
  strikes: readonly number[]
  isBoth?: true
  balls?: readonly number[]
  warn?: number
  rest: number
  says?: keyof typeof SCRIPT
  isQuick?: true
}>
export type Ball = Readonly<{
  x: number
  y: number
  dir: 1 | -1
  at: number
  isUp: boolean
}>
type Burst = Readonly<{
  x: number
  y: number
  at: number
  kind: "ow" | "honk" | "ring"
}>
type Mood =
  "intro" | "lines" | "reigns" | "claim" | "silence" | "climax" | "end"
export type Page = Readonly<{
  hp: number
  mood: Mood
  t: number
  beat: Beat
  index: number
  time: number
  strips: readonly Strip[]
  arms: readonly Readonly<{ side: Side; at: number; isOdd: boolean }>[]
  isOdd: boolean
  balls: readonly Ball[]
  heads: readonly Readonly<{ x: number; kid: Style; flash: number }>[]
  ow: number
  cracks: number
  eye: number
  isPushed: boolean
  bursts: readonly Burst[]
}>

// ---- What happens in which order
const START: readonly Lot[] = [
  ["real", 640],
  ["anime", 640],
]
const FOUR: readonly Lot[] = [
  ["real", 330],
  ["abstract", 320],
  ["weird", 260],
  ["anime", 370],
]
const LINES_BEATS: readonly Beat[] = [
  {
    name: "arm, two pieces",
    lead: "real",
    lots: START,
    strikes: [100, 200],
    warn: 74,
    rest: 26,
    says: "share",
  },
  {
    name: "arm, three pieces",
    lead: "abstract",
    lots: [
      ["real", 400],
      ["abstract", 480],
      ["anime", 400],
    ],
    strikes: [140, 226],
    warn: 66,
    rest: 24,
  },
  {
    name: "throw",
    lead: "weird",
    lots: FOUR,
    strikes: [],
    balls: [70, 140, 210],
    rest: 0,
  },
  {
    name: "shove",
    lead: "anime",
    lots: [
      ["real", 170],
      ["abstract", 320],
      ["weird", 210],
      ["anime", 580],
    ],
    strikes: [112, 196],
    rest: 20,
  },
  {
    name: "shove",
    lead: "real",
    lots: [
      ["real", 600],
      ["abstract", 320],
      ["weird", 170],
      ["anime", 190],
    ],
    strikes: [112, 196],
    rest: 20,
  },
]
/** One kid pushes all the others aside, and it goes crazy in that style. The slivers are a way out. */
const REIGN_BEATS: readonly Beat[] = [
  {
    name: "Dash reigns",
    lead: "anime",
    lots: [
      ["real", 130],
      ["abstract", 160],
      ["weird", 110],
      ["anime", 880],
    ],
    strikes: [120, 172, 224],
    warn: 42,
    balls: [130],
    rest: 24,
  },
  {
    name: "Juno reigns",
    lead: "real",
    lots: [
      ["real", 880],
      ["abstract", 160],
      ["weird", 110],
      ["anime", 130],
    ],
    strikes: [124, 188, 252],
    warn: 46,
    balls: [156],
    rest: 24,
  },
  {
    name: "throw",
    lead: "anime",
    lots: FOUR,
    strikes: [],
    balls: [60, 104, 148, 192],
    rest: 0,
  },
  {
    name: "Morgan reigns",
    lead: "abstract",
    lots: [
      ["real", 150],
      ["abstract", 880],
      ["weird", 110],
      ["anime", 140],
    ],
    strikes: [122, 172, 222, 272],
    warn: 44,
    rest: 24,
  },
  {
    name: "Benji reigns",
    lead: "weird",
    lots: [
      ["real", 140],
      ["abstract", 160],
      ["weird", 830],
      ["anime", 150],
    ],
    strikes: [130],
    rest: 30,
    says: "shoes",
  },
]
/** Waldo takes Benji's strip, and nobody may come in. The tiger does as it is told: its arms crash into his fence. */
const CLAIM_BEATS: readonly Beat[] = [
  {
    name: "keep out",
    lead: "real",
    lots: [
      ["real", 380],
      ["waldo", 250],
      ["abstract", 320],
      ["anime", 330],
    ],
    strikes: [150],
    isBoth: true,
    rest: STUN,
    says: "mine",
  },
  {
    name: "throw at fence",
    lead: "real",
    strikes: [],
    balls: [10, 60, 110],
    rest: 0,
  },
  {
    name: "bigger",
    lead: "real",
    lots: [
      ["real", 260],
      ["waldo", 500],
      ["abstract", 240],
      ["anime", 280],
    ],
    strikes: [128],
    isBoth: true,
    rest: STUN,
    says: "greedy",
  },
]
const STRIPS: readonly Kid[] = [
  "real",
  "anime",
  "abstract",
  "weird",
  "real",
  "anime",
  "abstract",
  "anime",
]
/** Eight strips, cut up and shuffled. Every fourth time things are thrown through them. */
const climaxBeat = (index: number, order: readonly Kid[]): Beat => {
  const ready = SHUFFLE.hold + SHUFFLE.go,
    warn = Math.max(BEAT.least, BEAT.first - index * BEAT.faster),
    at = ready + warn
  const lots = order.map((kid): Lot => [kid, 160])
  return index % 4 === 3
    ? {
        name: "throw through strips",
        lead: "all",
        lots,
        strikes: [],
        balls: [ready, ready + 48, ready + 96],
        rest: 0,
        isQuick: true,
      }
    : {
        name: "shuffle",
        lead: "all",
        lots,
        strikes: index > 1 ? [at, at + 58] : [at],
        warn,
        ...(index > 1 ? { balls: [ready + 16] } : {}),
        rest: 14,
        isQuick: true,
      }
}

// ---- Small things
const smooth = (part: number) => ease(clamp(part, 0, 1))
export const isSoft = (kid?: Kid) => kid === "weird" || kid === "waldo"
const isStyle = (kid: Kid): kid is Style => kid !== "waldo"
const stripAt = (s: Page, x: number) =>
  s.strips.findLast((p) => x >= p.x && x < p.x + p.w)
const kidAt = (s: Page, x: number): Kid => stripAt(s, x)?.kid ?? "real"
export const fence = (s: Page) =>
  s.strips.find((p) => p.kid === "waldo" && p.w > 30)
const isRed = (tile: number, isOdd: boolean) => (tile % 2 === 0) === isOdd
export const slideOf = (beat: Beat) => (beat.isQuick ? SHUFFLE : LINES)
export const isSliding = (s: Page) =>
  s.mood !== "silence" &&
  !!s.beat.lots &&
  s.t < slideOf(s.beat).hold + slideOf(s.beat).go

/** Where the arms are now, from left to right. They hurt only while they move. */
export const reaches = (
  s: Page,
): Readonly<{
  lo: number
  hi: number
  dir: 1 | -1
  isLive: boolean
  isOdd: boolean
}>[] =>
  s.arms.flatMap(({ side, at, isOdd }) => {
    const t = s.t - at
    if (t < 0) return []
    const far = t * ARM.speed,
      wall = fence(s)
    if (side === "both") {
      const left = wall?.x ?? PAGE_WIDTH / 2,
        right = wall ? wall.x + wall.w : PAGE_WIDTH / 2
      // Crashed, it lies there for a while, and then it is pulled back.
      const back = t > STUN - 14 ? smooth((t - STUN + 14) / 14) : 0
      if (back >= 1) return []
      return [
        {
          lo: 0,
          hi: Math.min(far, left) * (1 - back),
          dir: 1 as const,
          isLive: far < left,
          isOdd,
        },
        {
          lo: PAGE_WIDTH - Math.min(far, PAGE_WIDTH - right) * (1 - back),
          hi: PAGE_WIDTH,
          dir: -1 as const,
          isLive: far < PAGE_WIDTH - right,
          isOdd,
        },
      ]
    }
    if (far - ARM.long > PAGE_WIDTH) return []
    const [lo, hi] = [Math.max(0, far - ARM.long), Math.min(PAGE_WIDTH, far)]
    return [
      side === "left"
        ? { lo, hi, dir: 1 as const, isLive: true, isOdd }
        : {
            lo: PAGE_WIDTH - hi,
            hi: PAGE_WIDTH - lo,
            dir: -1 as const,
            isLive: true,
            isOdd,
          },
    ]
  })
/** The heart of it: what a stretch of the page becomes in each strip that it touches. */
const cut = (s: Page, lo: number, hi: number) =>
  s.strips.flatMap((strip) => {
    const a = Math.max(lo, strip.x),
      b = Math.min(hi, strip.x + strip.w)
    return b > a ? [{ kid: strip.kid, a, b, strip }] : []
  })
export const tiles = (
  strip: Strip,
  lo: number,
  hi: number,
  isOdd: boolean,
  red: boolean,
) =>
  Array.from({ length: 16 }, (_, i) => i)
    .filter(
      (i) => isRed(i, isOdd) === red && i * TILE < hi && (i + 1) * TILE > lo,
    )
    .map((i) => ({
      a: Math.max(i * TILE, strip.x),
      b: Math.min((i + 1) * TILE, strip.x + strip.w),
    }))
    .filter(({ a, b }) => b - a > 26)
const danger = (s: Page, lo: number, hi: number, isOdd: boolean): Box[] =>
  cut(s, lo, hi).flatMap(({ kid, a, b, strip }): Box[] => {
    const left = Math.max(a, strip.x > 1 ? strip.x + EDGE : 0),
      right = Math.min(
        b,
        strip.x + strip.w < 1279 ? strip.x + strip.w - EDGE : PAGE_WIDTH,
      )
    if (kid === "abstract")
      return tiles(strip, lo, hi, isOdd, true).map((tile) => ({
        left: tile.a + 9,
        width: tile.b - tile.a - 18,
        top: GROUND_Y - BLOCK,
        height: BLOCK,
      }))
    if (right - left < 6) return []
    if (kid === "anime")
      return [
        {
          left,
          width: right - left,
          top: GROUND_Y - HIGH.to,
          height: HIGH.to - HIGH.from,
        },
      ]
    return kid === "real"
      ? [{ left, width: right - left, top: GROUND_Y - LOW, height: LOW }]
      : []
  })
const ballDanger = (s: Page, ball: Ball): Box[] => {
  if (ball.at < BALL.warn || ball.isUp) return []
  const kid = kidAt(s, ball.x)
  if (kid === "abstract") return danger(s, ball.x - 14, ball.x + 14, s.isOdd)
  return kid === "real"
    ? [boxAround(ball.x, GROUND_Y - 26, 46, 50)]
    : kid === "anime"
      ? [boxAround(ball.x, GROUND_Y - 96, 56, 84)]
      : []
}

// ---- One step
const place = (s: Page, lots: readonly Lot[]): Strip[] => {
  let x = 0
  const old = [...s.strips],
    placed: Strip[] = []
  for (const [kid, w] of lots) {
    const i = old.findIndex((p) => p.kid === kid),
      was = i >= 0 ? old.splice(i, 1)[0] : null,
      from: [number, number] = was ? [was.x, was.w] : [x + w / 2, 0]
    placed.push({ kid, x: from[0], w: from[1], from, to: [x, w] })
    x += w
  }
  // Who has no strip any more is squeezed to nothing.
  return [
    ...old
      .filter((p) => p.w > 1)
      .map((p): Strip => ({ ...p, from: [p.x, p.w], to: [p.x + p.w / 2, 0] })),
    ...placed,
  ]
}
const begin = (s: Page, beat: Beat, more: Partial<Page> = {}): Page => ({
  ...s,
  ...more,
  beat,
  t: 0,
  arms: [],
  balls: [],
  isOdd: !s.isOdd,
  strips: beat.lots ? place(s, beat.lots) : s.strips,
})
const deal = (roll: Context["roll"]) => {
  const left = [...STRIPS],
    out: Kid[] = []
  while (left.length > 0) out.push(left.splice(roll(left.length), 1)[0])
  return out
}
const next = (s: Page, { roll }: Context): Page => {
  const index = s.index + 1,
    go = (mood: Mood, beats: readonly Beat[], i: number) =>
      begin(s, beats[i], { mood, index: i })
  if (s.mood === "lines") {
    if (
      (index >= LINES_BEATS.length - 1 && s.hp <= HP * REIGNS_AT) ||
      index >= LINES_BEATS.length + 1
    )
      return go("reigns", REIGN_BEATS, 0)
    return begin(s, LINES_BEATS[index < LINES_BEATS.length ? index : 2], {
      index,
    })
  }
  if (s.mood === "reigns") {
    const last = REIGN_BEATS.length - 1
    if (index > last) return go("claim", CLAIM_BEATS, 0)
    // Benji always gets his turn: Waldo takes his strip because of it.
    return go("reigns", REIGN_BEATS, s.hp <= HP * CLAIM_AT ? last : index)
  }
  if (s.mood === "claim")
    return index < CLAIM_BEATS.length
      ? go(
          "claim",
          CLAIM_BEATS,
          s.hp <= HP * CLIMAX_LEFT ? CLAIM_BEATS.length - 1 : index,
        )
      : { ...s, mood: "silence", t: 0, arms: [], balls: [] }
  return begin(s, climaxBeat(s.mood === "silence" ? 0 : index, deal(roll)), {
    mood: "climax",
    index: s.mood === "silence" ? 0 : index,
  })
}
const stepStrips = (s: Page, player: number): Strip[] => {
  const { hold, go } = slideOf(s.beat)
  if (isSliding(s)) {
    const u = smooth((s.t - hold) / go)
    return s.strips.map((p) => ({
      ...p,
      x: mix(p.from[0], p.to[0], u),
      w: mix(p.from[1], p.to[1], u),
    }))
  }
  const strips = s.strips.filter((p) => p.w > 1),
    isHit = s.beat.isBoth && s.t >= s.beat.strikes[0]
  if (isHit) return strips
  // The others lean on the lines as long as somebody hides there.
  return strips.reduce<Strip[]>(
    (all, p, at) => {
      if (!isSoft(p.kid)) return all
      const isIn = player >= p.x && player < p.x + p.w,
        w = isIn
          ? Math.max(PUSH.least, p.w - PUSH.out)
          : Math.min(p.to[1], p.w + PUSH.back),
        lost = p.w - w
      const l = at > 0 ? (at < all.length - 1 ? lost / 2 : lost) : 0
      return all.map((one, k) =>
        k === at
          ? { ...one, x: one.x + l, w }
          : k === at - 1
            ? { ...one, w: one.w + l }
            : k === at + 1
              ? { ...one, x: one.x - (lost - l), w: one.w + lost - l }
              : one,
      )
    },
    [...strips],
  )
}
export const HEAD_SIZE: Readonly<Record<Mood, number>> = {
  intro: 0.6,
  lines: 0.66,
  reigns: 1.06,
  claim: 0.9,
  silence: 0.9,
  climax: 0.62,
  end: 0.62,
}
export const headY = (s: Page, i: number) =>
  (s.mood === "climax" ? 232 + (i % 2) * 26 : 262) +
  Math.sin(s.time / 17 + i * 1.7) * 10
/** The one that is looked at: whichever is the first. */
export const faceAt = (s: Page) => ({
  x: s.heads[0].x,
  y: s.mood === "end" ? GROUND_Y - 200 : headY(s, 0),
})
const stepHeads = (s: Page): Page["heads"] =>
  s.heads
    .map((head, i) => {
      if (s.mood === "climax")
        return {
          ...head,
          x: mix(head.x, 175 + ((i + s.index) % 4) * 310, 0.08),
        }
      const home = s.strips.find((p) => p.kid === s.beat.lead),
        to = home ? clamp(home.x + home.w / 2, 170, 1110) : head.x
      const x = head.x + clamp((to - head.x) * 0.07, -9, 9),
        kid = kidAt(s, x)
      return { ...head, x, kid: isStyle(kid) ? kid : head.kid }
    })
    .map((head) => ({ ...head, flash: Math.max(0, head.flash - 1) }))

const lose = (s: Page, by: number): Page => ({
  ...s,
  hp: Math.max(s.mood === "climax" ? 0 : HP * CLIMAX_LEFT, s.hp - by),
})
const burst = (s: Page, x: number, y: number, kind: Burst["kind"]): Page => ({
  ...s,
  bursts: [...s.bursts, { x, y, at: 0, kind }],
})
const crash = (s: Page, x: number, y: number): Page => ({
  ...burst(lose(s, HURT.crash), x, y, "ow"),
  ow: 50,
})

const step = (before: Page, context: Context): Page => {
  const player = context.player.x
  let s: Page = {
    ...before,
    t: before.t + 1,
    time: before.time + 1,
    eye: player,
    ow: Math.max(0, before.ow - 1),
    bursts: before.bursts
      .filter((b) => b.at < 40)
      .map((b) => ({ ...b, at: b.at + 1 })),
  }
  if (s.mood === "end") return s
  if (s.mood === "intro")
    return s.t < INTRO
      ? s
      : begin(s, LINES_BEATS[0], { mood: "lines", index: 0 })
  if (s.mood === "climax" && s.hp <= 0)
    return { ...s, mood: "end", t: 0, arms: [], balls: [] }
  if (s.mood === "silence")
    return s.t < SILENCE
      ? s
      : {
          ...next(s, context),
          heads: STYLES.map((kid) => ({ kid, x: s.heads[0].x, flash: 0 })),
        }
  const strips = stepStrips(s, player),
    wasIn = isSoft(stripAt(s, player)?.kid)
  s = { ...s, strips, isPushed: wasIn && !isSliding(s) }
  s = { ...s, heads: stepHeads(s) }
  const { beat, t } = s
  for (const at of beat.strikes)
    if (t === at - (beat.warn ?? ARM.warn)) {
      // The tiles don't change while something rolls over them.
      const isOdd = s.balls.length > 0 ? s.isOdd : !s.isOdd
      s = {
        ...s,
        isOdd,
        arms: [
          ...s.arms,
          {
            at,
            side: beat.isBoth
              ? "both"
              : context.roll(2) === 0
                ? "left"
                : "right",
            isOdd,
          },
        ],
      }
    }
  if (beat.balls?.includes(t)) {
    const isLeft = context.roll(2) === 0
    s = {
      ...s,
      balls: [
        ...s.balls,
        {
          x: isLeft ? 36 : 1244,
          y: 0,
          dir: isLeft ? 1 : -1,
          at: 0,
          isUp: false,
        },
      ],
    }
  }
  // Both arms run into the fence of the one who wanted to help.
  const wall = fence(s)
  if (wall && beat.isBoth)
    for (const { at } of s.arms)
      for (const [far, x] of [
        [wall.x, wall.x],
        [PAGE_WIDTH - wall.x - wall.w, wall.x + wall.w],
      ])
        if (t - at === Math.ceil(far / ARM.speed)) {
          s = { ...crash(s, x, GROUND_Y - 200), cracks: s.cracks + 1 }
        }
  const balls: Ball[] = []
  for (const ball of s.balls) {
    const at = ball.at + 1,
      head = s.heads[0]
    if (ball.isUp) {
      if (at < 28)
        balls.push({
          ...ball,
          at,
          x: mix(ball.x, head.x, at / 28),
          y: mix(ball.y, GROUND_Y - 270, at / 28),
        })
      else s = crash(s, head.x, 300)
      continue
    }
    if (at < BALL.warn) {
      balls.push({ ...ball, at })
      continue
    }
    const x =
      ball.x +
      ball.dir * (kidAt(s, ball.x) === "anime" ? BALL.fast : BALL.speed)
    if (kidAt(s, x) === "waldo" && !isSliding(s))
      balls.push({ ...ball, at: 0, isUp: true })
    else if (x > -50 && x < 1330) balls.push({ ...ball, at, x })
  }
  s = { ...s, balls }
  const end =
    beat.strikes.length === 0
      ? beat.balls!.at(-1)! + BALL.warn
      : beat.strikes.at(-1)! +
        (beat.isBoth ? 0 : Math.ceil((PAGE_WIDTH + ARM.long) / ARM.speed)) +
        beat.rest
  return t > end && balls.length === 0 ? next(s, context) : s
}

const targets = (s: Page): { id: string; box: Box }[] => {
  if (s.mood === "end") return []
  if (s.mood === "intro")
    return s.t < 80
      ? [{ id: "body", box: boxAround(930, GROUND_Y - 170, 330, 200) }]
      : []
  const size = HEAD_SIZE[s.mood]
  return [
    ...s.balls.flatMap((ball, i) =>
      ball.at > 12 && !ball.isUp && kidAt(s, ball.x) === "weird"
        ? [{ id: `ball${i}`, box: boxAround(ball.x, GROUND_Y - 44, 70, 86) }]
        : [],
    ),
    ...reaches(s).flatMap(({ lo, hi, dir, isLive }) =>
      isLive || !s.beat.isBoth
        ? []
        : [
            {
              id: "paw",
              box: {
                left: dir > 0 ? hi - 110 : lo,
                width: 110,
                top: GROUND_Y - 130,
                height: 130,
              },
            },
          ],
    ),
    ...s.heads.flatMap(({ x }, i) => [
      {
        id: `bell${i}`,
        box: boxAround(x, headY(s, i) + size * 150 + 20, 46, 50),
      },
      {
        id: `head${i}`,
        box: boxAround(x, headY(s, i), size * 250, size * 270),
      },
    ]),
    { id: "body", box: { left: 0, width: PAGE_WIDTH, top: -60, height: 160 } },
  ]
}
const hit = (s: Page, id: string, shot = { x: 0, y: 0 }): Page => {
  const i = Number(id.at(-1))
  if (id === "body") return lose(s, HURT.body)
  if (id === "paw") return burst(lose(s, HURT.paw), shot.x, shot.y, "ring")
  if (id.startsWith("ball"))
    return burst(
      lose({ ...s, balls: s.balls.filter((_, k) => k !== i) }, HURT.pop),
      shot.x,
      GROUND_Y - 60,
      "honk",
    )
  const isBell = id.startsWith("bell"),
    now = lose(
      {
        ...s,
        heads: s.heads.map((head, k) =>
          k === i ? { ...head, flash: 6 } : head,
        ),
      },
      isBell ? HURT.bell : HURT.head,
    )
  return isBell ? burst(now, shot.x, shot.y, "ring") : now
}

/** What was not so before, and is now. */
const news = (before: Page, after: Page): News => {
  const events: GameEvent[] = []
  const isNow = (check: (s: Page) => boolean) => check(after) && !check(before)
  const isNext = after.beat !== before.beat
  const comes = (at: number) => after.t === at && !isNext
  if (isNow(({ mood, t }) => mood === "intro" && t > 14))
    events.push("scribble")
  if (isNow(({ mood, t }) => mood === "intro" && t > 100)) events.push("evolve")
  if (isNext && isSliding(after))
    events.push(after.mood === "climax" ? "rustle" : "scribble")
  if (after.arms.length > before.arms.length) {
    const { lead } = after.beat
    events.push(
      lead === "anime"
        ? "charge"
        : lead === "abstract"
          ? "creak"
          : lead === "weird"
            ? "gurgle"
            : "growl",
    )
  }
  const isMoving = after.mood !== "end" && after.mood !== "silence"
  if (isMoving && after.beat.strikes.some(comes))
    events.push(after.beat.lead === "weird" ? "gurgle" : "zip")
  // As soon as it is in Morgan's strip, the blocks come down.
  const falls = (s: Page) =>
    reaches(s)
      .filter(({ isLive }) => isLive)
      .flatMap(({ lo, hi, isOdd }) =>
        cut(s, lo, hi).flatMap(({ kid, strip }) =>
          kid === "abstract" ? tiles(strip, lo, hi, isOdd, true) : [],
        ),
      ).length
  if (falls(after) > falls(before) && after.t % 3 === 0) events.push("slam")
  if (after.balls.length > before.balls.length) events.push("pop")
  if (after.balls.some(({ at, isUp }) => at === BALL.warn && !isUp))
    events.push("throw")
  if (after.ow > before.ow) events.push("crash", "roar")
  if (after.bursts.some(({ kind, at }) => kind === "honk" && at === 0))
    events.push("pop")
  if (isNow(({ mood, t }) => mood === "silence" && t > 14))
    events.push("rustle")
  if (isNow(({ mood }) => mood === "climax")) events.push("roar")
  if (isNow(({ mood, t }) => mood === "end" && t > 50))
    events.push("bleugh", "crash")
  if (isNow(({ mood, t }) => mood === "end" && t > 136)) events.push("slam")
  if (isNow(({ mood, t }) => mood === "end" && t > 160)) events.push("scribble")
  const beat = isNow(({ time }) => time > 3)
    ? "last"
    : isNow(({ cracks }) => cracks > 0)
      ? "exempt"
      : isNow(({ mood }) => mood === "climax")
        ? "scissors"
        : isNow(({ mood, t }) => mood === "end" && t > 215)
          ? "signed"
          : isNext &&
              after.mood !== "climax" &&
              after.beat.says !== before.beat.says
            ? after.beat.says
            : isNow(({ mood }) => mood === "lines")
              ? after.beat.says
              : undefined
  return { events, beat }
}

const cue = (s: Page): Cue => {
  if (s.mood === "intro")
    return { lead: "all", wild: 0.3 + (0.5 * s.t) / INTRO }
  if (s.mood === "silence") return { lead: null, wild: 0 }
  if (s.mood === "end")
    return s.t < 120 ? { lead: null, wild: 0 } : { lead: "all", wild: 0.1 }
  if (s.mood === "climax")
    return { lead: "all", wild: Math.min(1, 0.75 + s.index * 0.04) }
  // It holds its breath as they crash.
  if (s.ow > 30) return { lead: null, wild: 0 }
  return {
    lead: s.beat.lead,
    wild:
      { lines: 0.25, reigns: 0.6, claim: 0.45 }[s.mood] +
      (isSliding(s) ? 0.12 : 0),
  }
}

const START_STRIPS: readonly Strip[] = START.map(([kid, w], i) => ({
  kid,
  x: i * w,
  w,
  from: [i * w, w],
  to: [i * w, w],
}))

export const PAGE: Duel<Page> = {
  create: () => ({
    hp: HP,
    mood: "intro",
    t: 0,
    time: 0,
    beat: LINES_BEATS[0],
    index: 0,
    strips: START_STRIPS,
    arms: [],
    isOdd: false,
    balls: [],
    heads: [{ x: 330, kid: "real", flash: 0 }],
    ow: 0,
    cracks: 0,
    eye: 260,
    isPushed: false,
    bursts: [],
  }),
  step,
  hazards: (s) =>
    s.mood === "end" || s.mood === "intro"
      ? []
      : [
          ...reaches(s)
            .filter(({ isLive }) => isLive)
            .flatMap(({ lo, hi, isOdd }) => danger(s, lo, hi, isOdd)),
          ...s.balls.flatMap((ball) => ballDanger(s, ball)),
        ],
  targets,
  hit,
  // It isn't over before all of them have signed it.
  health: (s) =>
    s.mood === "end" ? (s.t >= END ? 0 : 0.001) : Math.max(0.001, s.hp / HP),
  land: () => ({ pits: [], platforms: [] }),
  news,
  cue,
}
