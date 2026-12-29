import { Assets, Container, Graphics, type Texture } from "pixi.js"
import places from "@/assets/duels/page.json"
import sheet from "@/assets/duels/page.webp"
import { mix, smooth as ease } from "@/src/sim/builder"
import { chimera, STYLES, type Mix, type Style } from "@/src/sim/chimera"
import {
  ARM,
  BALL,
  fence,
  HEAD_SIZE,
  headY,
  HIGH,
  isSliding,
  isSoft,
  LOW,
  reaches,
  slideOf,
  tiles,
  type Ball,
  type Kid,
  type Page,
  type Strip,
} from "@/src/sim/page"
import { clamp } from "@/src/sim/shifter"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { onFeet } from "@/src/sim/war"
import { blend } from "./blend"
import { BLACK, BLUE, box, CREAM, ORANGE, YELLOW } from "./cuts"
import {
  drawPage,
  hatch,
  INK,
  LEFT,
  loadKids,
  plain,
  putPiece,
  putTool,
  RED,
  RIGHT,
  TOP,
  type Name as Shared,
} from "./kids"
import { range } from "./shapes"
import { createStage, cut, type Cut, type Point, type Stage } from "./stage"

export type Name = keyof typeof places | Shared
type On = Stage<Name>

const KIDS: readonly Kid[] = [...STYLES, "waldo"]
/** Where one had better be. */
export const SAFE = "#12b5a0"
export const GOLD = "#ffc21a"
export const DARK = "#3a1420"
export const PAPER = "#fffdf4"
const PURPLE = "#8a3fc0"
/** As far down as anyone can see. */
const DEEP = 1140
/** The lower edge of the tiger, which is over all of the page. */
const BELLY = 104

const smooth = (part: number) => ease(clamp(part, 0, 1))
/** Every so many pixels from one place to another, always at the same places. */
const every = (from: number, to: number, by: number) => {
  const first = Math.ceil(from / by)
  const count = Math.floor(to / by) - first + 1
  return range(Math.max(0, count)).map((i) => first + i)
}

// ---- Where the lines are

/** A line isn't quite straight, and trembles before it moves. */
const lineAt = (x: number, clock: number, shake = 0): Point[] =>
  range(34).map((i) => {
    const y = TOP + i * 48
    return [
      x + Math.sin(i * 2.3 + 1) * 5 + Math.sin(clock * 1.9 + i) * shake,
      y,
    ]
  })
const shakeOf = (s: Page) =>
  isSliding(s) && s.t < slideOf(s.beat).hold ? 3 : 0
/** The strips at the sides go on as far as anyone can see. */
const edgesOf = ({ x, w }: Strip): Point => [
  x < 1 ? LEFT : x,
  x + w > PAGE_WIDTH - 1 ? RIGHT : x + w,
]
const outlineOf = (s: Page, strip: Strip): Point[] => {
  const [left, right] = edgesOf(strip)
  const shake = shakeOf(s)
  return [
    ...lineAt(left, s.time, shake),
    ...lineAt(right, s.time, shake).toReversed(),
  ]
}

// ---- What each kid's strip is made of

export const drawGround = (on: On, kid: Kid, time: number) => {
  const under = box(LEFT, GROUND_Y, RIGHT, DEEP)
  if (kid === "anime") {
    on.cuts([plain(under, "#ff9cc6")])
    for (const i of range(6)) {
      on.put("dots", LEFT + i * 400, GROUND_Y + 14, { high: 1.1, alpha: 0.55 })
    }
    on.ink([box(LEFT, GROUND_Y, RIGHT, GROUND_Y + 1)], 7, "#1b1f3b")
    on.cuts([plain(box(LEFT, GROUND_Y + 5, RIGHT, GROUND_Y + 11), "#ffe3f0")])
  }
  if (kid === "abstract") {
    on.cuts([{ points: under, color: "#3b3743", lift: 0 }])
  }
  if (kid === "real") {
    for (const i of range(6)) {
      on.put("soil", LEFT + i * 398, GROUND_Y - 2)
      on.put("soil", LEFT + i * 398, GROUND_Y + 384, { high: -1 })
      on.put("soil", LEFT + i * 398, GROUND_Y + 382)
    }
    for (const i of range(6)) {
      const wind = Math.sin(time / 45 + i * 2) * 0.05
      on.put("grassNear", LEFT + 60 + i * 380, GROUND_Y + 6, {
        high: 0.42 + wind,
      })
    }
  }
  if (kid === "weird") {
    on.cuts([plain(under, "#ec7a92")])
    for (const i of range(12)) on.put("gumline", LEFT + 90 + i * 182, GROUND_Y)
  }
  if (kid === "waldo") {
    on.cuts([plain(under, "#e3cdf2")])
    const scribble = every(LEFT, RIGHT, 22).map((i): Point => [
      i * 22,
      GROUND_Y + (i % 2 ? 6 : 120),
    ])
    on.ink([scribble], 6, "#b06fe0", 0.55)
    on.ink([box(LEFT, GROUND_Y, RIGHT, GROUND_Y + 1)], 8, PURPLE)
  }
}

/** The tiles in Morgan's strips, for whoever wonders where a block comes down. */
const drawTiles = (on: On, s: Page, isOdd: boolean) => {
  for (const strip of s.strips) {
    if (strip.kid !== "abstract") continue
    const cuts = [true, false].flatMap((isRed) =>
      tiles(strip, 0, PAGE_WIDTH, isOdd, isRed).map(({ a, b }): Cut => ({
        points: box(a + 4, GROUND_Y + 3, b - 4, GROUND_Y + 27),
        color: isRed ? "#d8202f" : "#23b3a1",
        lift: 3,
      })),
    )
    on.cuts(cuts)
  }
}

const drawWorld = (on: On, kid: Kid, s: Page) => {
  if (kid !== "waldo") {
    const own = s.strips.filter((strip) => strip.kid === kid)
    const widest = own.toSorted((a, b) => b.w - a.w)[0]
    const middle = widest.x + widest.w / 2
    return drawPage(on, kid, { clock: s.time, look: s.eye }, middle)
  }
  on.cuts([plain(box(LEFT, TOP, RIGHT, GROUND_Y), "#fdf9ff")])
  const strip = s.strips.find((each) => each.kid === "waldo")!
  const scribble = every(strip.x, strip.x + strip.w, 26).map((i): Point => [
    i * 26,
    i % 2 ? 130 : 360,
  ])
  on.ink([scribble], 7, "#d9b8f0", 0.5)
  if (strip.w > 330) {
    on.put("mine", strip.x + strip.w * 0.78, GROUND_Y - 118, { size: 0.8 })
  }
}

// ---- The tiger, by each of them

const FUR: Readonly<Record<Style, keyof typeof places>> = {
  anime: "animeFur",
  abstract: "abstractFur",
  real: "realFur",
  weird: "weirdFur",
}
/** How far it is from one piece of fur to the next, and how high it is. */
const long = (kid: Style) => (kid === "real" ? 704 : 316)
const FUR_HIGH = 196

/** Along the page. Every other one is turned around, for them to fit together. */
const drawFur = (
  on: On,
  kid: Style,
  [from, to]: Point,
  y: number,
  size: number,
) => {
  const by = long(kid) * size
  for (const i of every(from - by / 2, to + by / 2, by)) {
    on.put(FUR[kid], i * by, y, { size, wide: i % 2 ? -1 : 1 })
  }
}

/** Along an arm, from its paw to where it comes from. It moves with the paw. */
const drawSleeve = (
  on: On,
  kid: Style,
  [front, back]: Point,
  y: number,
  size: number,
) => {
  const by = long(kid) * size
  const dir = Math.sign(front - back)
  for (const i of range(Math.ceil(Math.abs(front - back) / by))) {
    on.put(FUR[kid], front - dir * (i + 0.5) * by, y, {
      size,
      wide: i % 2 ? -1 : 1,
    })
  }
}

const drawBody = (on: On, kid: Style, down = 0) => {
  const size = 0.82
  const high = FUR_HIGH * size
  if (kid === "abstract" || kid === "weird") {
    const color = kid === "abstract" ? BLACK : "#e9a58c"
    on.cuts([plain(box(LEFT, TOP, RIGHT, BELLY + down - high + 4), color)])
  } else {
    for (const i of [3, 2, 1]) {
      drawFur(
        on,
        kid,
        [LEFT, RIGHT],
        BELLY + down - high * (i * 0.9 + 0.5),
        size,
      )
    }
  }
  drawFur(on, kid, [LEFT, RIGHT], BELLY + down - high / 2, size)
}

const isShaken = (s: Page) => s.arms.some(({ at }) => at > s.t)
const headSizeOf = (s: Page, i: number) =>
  HEAD_SIZE[s.mood] * (1 + s.heads[i].flash * 0.008)

const drawHead = (on: On, kid: Style, s: Page, i: number) => {
  const { x } = s.heads[i]
  const size = headSizeOf(s, i)
  const y = headY(s, i)
  const neck = size * 0.44
  const down = (y - BELLY + 60) / (long(kid) * neck)
  on.put(FUR[kid], x, (BELLY - 50 + y) / 2, {
    size: neck,
    wide: down * 1.05,
    turn: Math.PI / 2,
  })
  // It shakes before the arm comes, and swings when that hurt.
  const shake = isShaken(s) ? Math.sin(s.time * 1.8) * 3 : 0
  const swing =
    Math.sin(s.time / 21 + i) * 0.08 +
    (s.ow > 0 ? Math.sin(s.time / 3) * 0.16 : 0)
  on.put(`${kid}/head`, x + shake, y, {
    size: size * (kid === "real" ? 1.25 : 1),
    wide: s.eye > x ? -1 : 1,
    turn: swing,
  })
}

// ---- The arm that goes through all of them

/** Morgan's: legs come down on the red tiles. */
const blockCuts = (a: number, b: number, low: number, i: number): Cut[] => {
  const color = [ORANGE, BLUE, YELLOW, RED][((i % 4) + 4) % 4]
  const middle = (a + b) / 2
  const isDark = color === YELLOW || color === ORANGE
  return [
    { points: box(a + 6, BELLY - 30, b - 6, low - 24), color, lift: 7 },
    {
      points: [
        [a + 14, BELLY - 20],
        [b - 14, BELLY - 20],
        [middle, Math.max(BELLY, low - 60)],
      ],
      color: isDark ? BLACK : CREAM,
      lift: 3,
    },
    { points: box(a + 1, low - 26, b - 1, low), color: BLACK, lift: 6 },
    {
      points: box(a + 1, low - 6, b - 1, low),
      color: "#e0202b",
      lift: 0,
      isPlain: true,
    },
  ]
}
const drawBlocks = (
  on: On,
  s: Page,
  [lo, hi]: Point,
  isOdd: boolean,
  low = GROUND_Y,
) => {
  for (const strip of s.strips) {
    if (strip.kid !== "abstract") continue
    on.cuts(
      tiles(strip, lo, hi, isOdd, true).flatMap(({ a, b }) =>
        blockCuts(a, b, low, Math.floor(a / 160)),
      ),
    )
  }
}

type Reach = Readonly<{
  lo: number
  hi: number
  dir: 1 | -1
  isLive: boolean
  isOdd: boolean
}>
const drawArm = (on: On, kid: Kid, s: Page, reach: Reach) => {
  const { lo, hi, dir, isLive, isOdd } = reach
  if (kid === "waldo" || hi - lo < 4) return
  if (kid === "abstract") return drawBlocks(on, s, [lo, hi], isOdd)
  const from = lo <= 0 ? LEFT : lo
  const to = hi >= PAGE_WIDTH ? RIGHT : hi
  const [front, back] = dir > 0 ? [hi, from] : [lo, to]
  if (kid === "weird") {
    const points = every(from, to, 14).map((i): Point => [
      i * 14,
      GROUND_Y - 66 + Math.sin(i / 2.6 + s.time / 4) * 16,
    ])
    if (points.length < 2) return
    on.tube(points, 34, "#e9a58c", "#fbd3c0")
    for (const i of every(from + 30, to - 50, 78)) {
      const step = Math.sin(i * 1.7 + s.time / 3) * 9
      const y = GROUND_Y - 2 + Math.min(0, step)
      const leg: Point[] = [
        [i * 78, GROUND_Y - 54],
        [i * 78 + step * 0.4, y - 16],
      ]
      on.tube(leg, 10, "#e9a58c")
      on.put("runner", i * 78 + step * 0.4, y, { wide: dir })
    }
    const [x, y] = points[dir > 0 ? points.length - 1 : 0]
    const flop = Math.sin(s.time / 4) * 0.25
    return on.put("hand", x, y, { wide: dir, size: 1.05, turn: flop * dir })
  }
  if (kid === "real") {
    const y = GROUND_Y - 12
    // What hurts has red around it, by whomever it is.
    if (isLive) {
      const glow = box(from, GROUND_Y - LOW - 14, to, GROUND_Y)
      on.cuts([plain(glow, "#e0202b", 0.5)])
    }
    drawSleeve(on, kid, [front - 70 * dir, back], y, 0.43)
    for (const i of every(from + 30, to - 130, 74)) {
      on.put("claws", i * 74, GROUND_Y - 44, {
        size: 0.62,
        turn: dir > 0 ? Math.PI / 2 : Math.PI / 2 - 0.4,
        high: dir,
      })
    }
    on.put("real/nearFront", front - 56 * dir, GROUND_Y - 34, {
      size: 0.86,
      wide: dir > 0 ? -1 : 1,
      turn: (-dir * Math.PI) / 2,
    })
    return on.put("claws", front + 18 * dir, GROUND_Y - 34, { wide: -dir })
  }
  const y = GROUND_Y - (HIGH.from + HIGH.to) / 2
  if (isLive) {
    on.cuts(
      [-92, -58, 66, 96].map((by, i) =>
        plain(
          [
            [front - dir * 40, y + by - 5],
            [front - dir * 40, y + by + 5],
            [mix(front, back, 0.5 + i * 0.1), y + by],
          ],
          "#ffffff",
          0.95,
        ),
      ),
    )
  }
  drawSleeve(on, kid, [front - 160 * dir, back], y, 0.72)
  on.put("fist", front - 84 * dir, y, { wide: dir })
}

// ---- What is thrown, which changes at each line, too

const drawBall = (on: On, kid: Kid, s: Page, ball: Ball) => {
  const { x, dir, at, isUp } = ball
  const isOwn = s.strips.some(
    (strip) =>
      strip.kid === kid && x > strip.x - 70 && x < strip.x + strip.w + 70,
  )
  if (!isOwn || isUp) return
  const isFlying = at >= BALL.warn
  const size = clamp(at / 20, 0.2, 1)
  const shake = isFlying ? 0 : Math.sin(s.time * 1.6) * 4
  if (kid === "anime") {
    const y = GROUND_Y - 96
    if (isFlying) {
      const turn = (dir * Math.PI) / 2
      on.put("comet", x - dir * 14, y, { turn, wide: 1.3 })
    }
    on.put("meteor", x + shake, y, { size: size * 1.05, turn: s.time / 9 })
  }
  if (kid === "abstract") {
    const y = 150 + Math.sin(s.time / 5) * 5
    const string: Point[] = [
      [x, TOP],
      [x, y],
    ]
    const aim: Point[] = [
      [x, y + 60],
      [x, GROUND_Y],
    ]
    on.ink([string], 5, BLACK)
    on.ink([aim], 4, "#e0202b", 0.45)
    if (isFlying) drawBlocks(on, s, [x - 14, x + 14], s.isOdd)
    on.put("pointer", x + shake, y, { size: size * 1.15 })
  }
  if (kid === "real") {
    on.put("burr", x + shake, GROUND_Y - 32, { size, turn: x / 32 })
  }
  if (kid === "weird") {
    const hop = Math.abs(Math.sin(s.time / 8)) * 24
    for (const [i, by] of [-14, 12].entries()) {
      const step = Math.sin(s.time / 3 + i * Math.PI) * 8
      const foot: Point = [x + by + step, GROUND_Y - Math.max(0, step) - 1]
      const hip: Point = [x + by * 0.6, GROUND_Y - 40 - hop]
      on.tube([hip, [foot[0], foot[1] - 14]], 7, "#f2701e")
      on.put("runner", ...foot, { wide: dir, size: 0.8 })
    }
    on.put("duck", x, GROUND_Y - 34 - hop, { size, wide: dir })
  }
}

// ---- What will come

const chevrons = (on: On, [a, b]: Point, y: number, way: 1 | -1, t: number) =>
  on.ink(
    every(a + 24, b - 24, 64).map((i): Point[] => {
      const by = Math.sin(t / 6) * 4 * way
      return [
        [i * 64 - 15, y - 9 * way + by],
        [i * 64, y + 7 * way + by],
        [i * 64 + 15, y - 9 * way + by],
      ]
    }),
    8,
    SAFE,
  )

/** Red where it will hurt, and arrows to where to be. */
const drawWarning = (
  on: On,
  kid: Kid,
  s: Page,
  [lo, hi]: Point,
  isOdd: boolean,
  part: number,
) => {
  const blink = part > 0.6 ? Math.sin(s.time * 0.9) * 0.08 : 0
  const alpha = 0.18 + 0.24 * part + blink
  const zone = (a: number, top: number, b: number, low: number) => {
    on.cuts([plain(box(a, top, b, low), RED, alpha)])
    on.ink([[...box(a, top, b, low), [a, top]]], 5, RED, 0.5 + part * 0.5)
  }
  for (const { x, w, kid: own } of s.strips) {
    const [a, b] = [Math.max(lo, x), Math.min(hi, x + w)]
    if (own !== kid || b - a < 8) continue
    if (kid === "anime") {
      zone(a + 7, GROUND_Y - HIGH.to, b - 7, GROUND_Y - HIGH.from)
      chevrons(on, [a, b], GROUND_Y - 24, 1, s.time)
    }
    if (kid === "real") {
      zone(a + 7, GROUND_Y - LOW, b - 7, GROUND_Y)
      hatch(on, [a + 10, b - 10], GROUND_Y - 6, LOW - 12, 0.6)
      chevrons(on, [a, b], GROUND_Y - 78, -1, s.time)
    }
    if (kid === "weird") {
      const line: Point[] = [
        [a + 14, GROUND_Y - 5],
        [b - 14, GROUND_Y - 5],
      ]
      on.ink([line], 9, SAFE)
    }
    if (kid === "abstract") {
      const strip = { kid, x, w, from: [x, w], to: [x, w] } as const
      const low = BELLY + 40 + 50 * smooth(part * 2) + Math.sin(s.time * 2) * 3
      for (const { a: from, b: to } of tiles(strip, lo, hi, isOdd, true)) {
        zone(from + 7, low, to - 7, GROUND_Y)
      }
      drawBlocks(on, s, [lo, hi], isOdd, low)
    }
  }
}

/** All that is in the strips of one kid. */
const drawStrips = (on: On, kid: Kid, s: Page) => {
  drawWorld(on, kid, s)
  drawGround(on, kid, s.time)
  if (kid === "abstract") {
    drawTiles(on, s, s.arms.at(-1)?.isOdd ?? s.isOdd)
  }
  const warn = s.beat.warn ?? ARM.warn
  const isMoving = s.mood !== "silence" && s.mood !== "end"
  if (isMoving) {
    for (const { side, at, isOdd } of s.arms) {
      if (at <= s.t) continue
      const wall = side === "both" ? fence(s) : undefined
      const spans: Point[] = wall
        ? [
            [0, wall.x],
            [wall.x + wall.w, PAGE_WIDTH],
          ]
        : [[0, PAGE_WIDTH]]
      const part = 1 - (at - s.t) / warn
      for (const span of spans) drawWarning(on, kid, s, span, isOdd, part)
    }
  }
  const style = kid === "waldo" ? s.heads[0].kid : kid
  drawBody(on, style)
  if (s.mood !== "climax" && s.mood !== "end") {
    s.heads.forEach((_, i) => drawHead(on, style, s, i))
  }
  if (!isMoving) return
  // A paw peeps in from where it will come.
  for (const { side, at } of s.arms) {
    if (at <= s.t || kid === "waldo") continue
    const part = 1 - (at - s.t) / warn
    const far = 34 * smooth(part * 3) - 34 * smooth(part * 4 - 3)
    for (const dir of [1, -1] as const) {
      if (side === (dir > 0 ? "right" : "left")) continue
      const x = (dir > 0 ? 0 : PAGE_WIDTH) + dir * far
      on.put(`${kid}/nearFront`, x + Math.sin(s.time * 1.7) * 4, 470, {
        size: 0.95,
        wide: -dir,
        turn: -dir * 1.35,
      })
    }
  }
  for (const reach of reaches(s)) drawArm(on, kid, s, reach)
  // Over what is behind it, grass and teeth are in front of it.
  for (const ball of s.balls) drawBall(on, kid, s, ball)
}

// ---- What is over all strips

const drawBell = (on: On, s: Page, i: number) => {
  const { x, flash } = s.heads[i]
  const y = headY(s, i) + HEAD_SIZE[s.mood] * 150 + 20
  const pulse = 1 + 0.08 * Math.sin(s.time / 5)
  const rays = range(10).map((k): Point[] => {
    const turn = (k / 10) * Math.PI * 2 + s.time / 40
    const at = (far: number): Point => [
      x + Math.cos(turn) * far * pulse,
      y + 4 + Math.sin(turn) * far * pulse,
    ]
    return [at(41), at(52)]
  })
  on.ink(rays, 10, DARK)
  on.ink(rays, 5.5, GOLD)
  on.put("bell", x, y, {
    size: 1 + flash * 0.05,
    turn: Math.sin(s.time / 7) * 0.12 + (flash > 0 ? 0.2 : 0),
  })
}

const drawOuch = (on: On, s: Page) => {
  if (s.ow <= 0) return
  const { x } = s.heads[0]
  const y = headY(s, 0) - 130 * HEAD_SIZE[s.mood]
  for (const i of range(5)) {
    const turn = s.time / 7 + i * 1.26
    const at: Point = [x + Math.cos(turn) * 150, y + Math.sin(turn) * 26]
    on.put("spark", ...at, { turn: s.time / 10 })
  }
}

const drawBursts = (on: On, s: Page) => {
  for (const { x, y, at, kind } of s.bursts) {
    if (kind === "ring") {
      if (at > 12) continue
      const rays = range(6).map((i): Point[] => {
        const [c, n] = [Math.cos(i * 1.05), Math.sin(i * 1.05)]
        return [
          [x + c * (14 + at * 2), y + n * (14 + at * 2)],
          [x + c * (24 + at * 3), y + n * (24 + at * 3)],
        ]
      })
      on.ink(rays, 6, GOLD, 1 - at / 13)
      continue
    }
    on.put(kind, clamp(x, 130, PAGE_WIDTH - 130), y - at, {
      size: 0.8 + Math.max(0, 8 - at) * 0.06,
      alpha: 1 - Math.max(0, at - 26) / 15,
    })
  }
}

const NAMES: Readonly<Record<Kid, keyof typeof places>> = {
  anime: "animeName",
  abstract: "abstractName",
  real: "realName",
  weird: "weirdName",
  waldo: "waldoName",
}
const drawNames = (on: On, s: Page) => {
  for (const { kid, x, w } of s.strips) {
    // While they are shuffled, there is no telling whose is where.
    if (w < 60 || (s.beat.isQuick && isSliding(s))) continue
    const size = Math.min(0.62, (w - 24) / 250)
    // A pencil can't be seen on earth.
    if (kid === "real") {
      const [wide, high] = [118 * size, 38 * size]
      on.cuts([
        {
          points: box(
            x + w / 2 - wide,
            662 - high,
            x + w / 2 + wide,
            662 + high,
          ),
          color: PAPER,
          lift: 3,
          isPlain: true,
        },
      ])
    }
    on.put(NAMES[kid], x + w / 2, 662, { size })
  }
}

const putPen = (on: On, kid: Kid, at: Point, size: number, turn = 0.5) =>
  kid === "waldo"
    ? on.put("waldoTool", ...at, { size: size * 1.2, turn })
    : putTool(on, kid, at, size, turn)

/** Waldo's crayon isn't good at walls, but he has used a lot of it. */
const drawFence = (on: On, s: Page, { x, w }: Strip) => {
  const isFalling = s.mood === "silence"
  for (const [side, at] of [x, x + w].entries()) {
    for (const i of range(6)) {
      const t = isFalling ? Math.max(0, s.t - 14 - (5 - i) * 5) : 0
      const way = side ? 1 : -1
      const far = t * 3 * way * (i % 2 ? 1 : 1.4)
      const y = Math.min(GROUND_Y - 10, i * 100 + 40 + t * t * 0.5)
      const lean = Math.sin(i * 5 + side) * 0.05
      const shake = s.ow > 30 ? Math.sin(s.time * 2.4 + i) * 0.05 : 0
      on.put("plank", at + far, y, {
        turn: lean + shake + t * 0.09 * way * (i % 2 ? 1 : 0.7),
        high: 1.02,
      })
    }
    if (isFalling || s.cracks === 0) continue
    const cracks = range(s.cracks).map((i): Point[] => {
      const y = GROUND_Y - 60 - i * 80
      return [
        [at - 18, y],
        [at + 4, y - 20],
        [at - 3, y - 38],
        [at + 20, y - 62],
      ]
    })
    on.ink(cracks, 9, DARK)
    on.ink(cracks, 5, PAPER)
  }
  if (!isFalling && w > 130) {
    const swing = Math.sin(s.time / 19) * 0.03
    const size = Math.min(1, (w - 40) / 256)
    on.put("sign", x + w / 2, 430, { size, turn: swing })
  }
}

const drawLines = (on: On, s: Page) => {
  const isMoving = isSliding(s)
  const shake = shakeOf(s)
  s.strips.forEach((strip, k) => {
    const { kid, x, w, to } = strip
    const before = s.strips[k - 1]
    const isEdge = x <= 2 || kid === "waldo" || before?.kid === "waldo"
    if (!isEdge) {
      const line = lineAt(x, s.time, shake)
      on.ink([line], 17, PAPER)
      on.ink([line], 6, DARK)
    }
    if (isMoving && !s.beat.isQuick && to[0] > 2 && Math.abs(to[0] - x) > 12) {
      // Where it will go, by whoever wants it there.
      const { lead } = s.beat
      const own = lead === "all" ? kid : lead
      const dashes = every(0, 700, 44).map((i): Point[] => [
        [to[0], i * 44],
        [to[0], i * 44 + 22],
      ])
      on.ink(dashes, 8, own === "waldo" ? PURPLE : INK[own], 0.85)
    }
    const isIn = (one: Strip | undefined) =>
      one !== undefined &&
      s.isPushed &&
      isSoft(one.kid) &&
      s.eye >= one.x &&
      s.eye < one.x + one.w
    const isPressed = isIn(strip) || isIn(before)
    if (x > 2 && w > 2 && (isMoving || isPressed)) {
      const own = (isIn(strip) && before?.kid) || kid
      const y = isPressed ? 470 : 400 + Math.sin(s.time / 3 + k) * 90
      putPen(on, own, [x + Math.sin(s.time) * 6, y], 1.1, 0.6)
    }
  })
  for (const strip of s.strips) {
    if (strip.kid === "waldo" && s.mood !== "climax") drawFence(on, s, strip)
  }
}

/** Over the strips. */
const drawOver = (on: On, s: Page) => {
  drawNames(on, s)
  drawLines(on, s)
  if (s.mood === "climax") {
    s.heads.forEach(({ kid }, i) => drawHead(on, kid, s, i))
  }
  s.heads.forEach((_, i) => drawBell(on, s, i))
  drawOuch(on, s)
  // It hurts the tiger to hold still, and here it is easy to hit.
  for (const { hi, lo, dir, isLive } of reaches(s)) {
    if (isLive || !s.beat.isBoth) continue
    const x = dir > 0 ? hi - 56 : lo + 56
    const rays = range(9).map((i): Point[] => {
      const turn = Math.PI + (i / 8) * Math.PI
      const [c, n] = [Math.cos(turn), Math.sin(turn)]
      const far = 98 + Math.sin(s.time / 4) * 6
      return [
        [x + c * far, GROUND_Y - 60 + n * far],
        [x + c * (far + 24), GROUND_Y - 60 + n * (far + 24)],
      ]
    })
    on.ink(rays, 14, DARK)
    on.ink(rays, 8, GOLD)
  }
  for (const { x, y, isUp } of s.balls) {
    if (isUp) on.put("ball", x, y || GROUND_Y - 60, { turn: s.time / 5 })
  }
  drawBursts(on, s)
}

// ---- How it begins and ends

const TIGER: Mix = {
  head: "anime",
  body: "abstract",
  front: "real",
  hind: "weird",
  tail: "real",
}
const stand = (mixed: Mix, x: number, size: number, swing = {}) =>
  onFeet(chimera(mixed, x, GROUND_Y - 260 * size, size, { swing }))

/** Four kids at one tiger, until there is no room for it on the page any more. */
const drawIntro = (on: On, s: Page) => {
  const pick = (i: number) => STYLES[(Math.floor(s.t / 12) + i) % 4]
  const [head, body, front, hind] = [pick(0), pick(1), pick(2), pick(3)]
  const mixed = s.t < 84 ? { head, body, front, hind, tail: body } : TIGER
  const grown = smooth((s.t - 80) / 50)
  const part = smooth((s.t - 6) / 24)
  const pieces = stand(mixed, 930 - grown * 290, 0.55 + grown * 1.9)
  for (const piece of pieces) {
    putPiece(on, { ...piece, y: piece.y - grown * 240 }, part)
  }
  STYLES.forEach((kid, i) => {
    const far = 170 + grown * 200
    const at: Point = [
      930 - grown * 290 + Math.cos(s.t / 9 + i * 1.6) * far,
      GROUND_Y - 170 + Math.sin(s.t / 6 + i * 2) * 110,
    ]
    putPen(on, kid, at, 1.15, 0.5 + Math.sin(s.t + i) * 0.15)
  })
}

/** Where each of them signs it. */
const SIGNED: Readonly<Record<Style, Point>> = {
  anime: [300, 230],
  abstract: [520, 150],
  real: [770, 205],
  weird: [990, 150],
}
const LETTERS: readonly (readonly Point[])[] = [
  [
    [0, 0],
    [22, 120],
    [48, 40],
    [72, 118],
    [98, -4],
  ],
  [
    [112, 122],
    [142, 0],
    [172, 118],
  ],
  [
    [122, 78],
    [166, 74],
  ],
  [
    [192, 0],
    [190, 118],
    [246, 112],
  ],
  [
    [266, 4],
    [268, 118],
    [304, 106],
    [322, 62],
    [302, 16],
    [262, 2],
  ],
  [
    [372, 8],
    [344, 40],
    [350, 96],
    [384, 120],
    [416, 88],
    [414, 34],
    [386, 6],
    [366, 12],
  ],
]
/** As much of the lines as has been written after a while, and where the pen is. */
const written = (part: number): { lines: Point[][]; tip: Point } => {
  const far = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1])
  const lengths = LETTERS.map((line) =>
    line.slice(1).reduce((sum, to, i) => sum + far(line[i], to), 0),
  )
  let left = lengths.reduce((a, b) => a + b, 0) * clamp(part, 0, 1)
  let tip = LETTERS[0][0]
  const lines: Point[][] = []
  for (const line of LETTERS) {
    if (left <= 0) break
    const now: Point[] = [line[0]]
    for (let i = 1; i < line.length && left > 0; i += 1) {
      const by = far(line[i - 1], line[i])
      const u = Math.min(1, left / by)
      now.push([
        mix(line[i - 1][0], line[i][0], u),
        mix(line[i - 1][1], line[i][1], u),
      ])
      left -= by
    }
    tip = now.at(-1)!
    lines.push(now)
  }
  return { lines, tip }
}

/** The page falls off in strips, and there is one tiger, by all of them. */
const LANDS = 116
const SIGNS = { from: LANDS + 44, each: 17 }
const WALDO = { from: LANDS + 140, long: 52 }
const drawEnd = (on: On, s: Page) => {
  const t = s.t - LANDS
  if (t > 0) {
    const land = smooth(t / 24)
    const squash = Math.sin((clamp(t - 20, 0, 24) / 24) * Math.PI) * 14
    const isGlad = s.t > WALDO.from
    const hop = isGlad ? Math.abs(Math.sin((s.t - WALDO.from) / 9)) * 14 : 0
    const swing = {
      tail: Math.sin(s.time / 9) * 0.25,
      head: Math.sin(s.time / 24) * 0.06,
    }
    for (const piece of stand(TIGER, PAGE_WIDTH / 2, 0.62, swing)) {
      const y = piece.y - (1 - land * land) * 760 + squash - hop
      putPiece(on, { ...piece, y })
    }
  }
  STYLES.forEach((kid, i) => {
    const at = s.t - SIGNS.from - i * SIGNS.each
    if (at < 0) return
    const [x, y] = SIGNED[kid]
    const size =
      1.05 * smooth(at / 7) + 0.12 * Math.sin(clamp(at / 14, 0, 1) * 3)
    on.put(NAMES[kid], x, y, { size, turn: (i - 1.5) * 0.05 })
    if (at < 16) putPen(on, kid, [x + 60 + Math.sin(at) * 14, y + 14], 1)
  })
  const part = (s.t - WALDO.from) / WALDO.long
  if (part < 0) return
  // Larger than all of theirs, and over the tiger.
  const { lines, tip } = written(part)
  const to = ([x, y]: Point): Point => [
    350 + x * 1.42 + y * 0.05,
    330 + y * 1.35 - x * 0.12,
  ]
  const all = lines.map((line) => line.map(to))
  on.ink(all, 30, PAPER)
  on.ink(all, 21, PURPLE)
  on.ink(all, 7, "#b06fe0", 0.8)
  if (part < 1.15) putPen(on, "waldo", to(tip), 1.4, 0.55)
}

/** Whether what is between two states is somewhere between them. */
const isAlong = (before: Page, now: Page) =>
  before.mood === now.mood &&
  before.beat === now.beat &&
  before.t <= now.t &&
  before.strips.map(({ kid }) => kid).join() ===
    now.strips.map(({ kid }) => kid).join()

export const loadPage = async () => {
  const data = { autoGenerateMipmaps: true }
  const [own, kids] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    loadKids(),
  ])
  const pieces = { ...kids.pieces, ...cut<keyof typeof places>(own, places) }
  return { pieces, paper: kids.paper, own }
}

export const createPageArt = async () => {
  const { pieces, paper, own } = await loadPage()
  const stageOf = (): On => createStage(pieces, paper)
  const view = new Container()
  /** All strips of a kid are one picture, which is seen where they are. */
  const layers = KIDS.map((kid) => {
    const stage = stageOf()
    const holes = new Graphics()
    const layer = new Container()
    layer.addChild(stage.view, holes)
    stage.view.mask = holes
    view.addChild(layer)
    return { kid, stage, holes, layer }
  })
  const top = stageOf()
  view.addChild(top.view)

  /** At the end, they come off the page one after the other. */
  const drop = (layer: Container, i: number, s: Page) => {
    const t = s.mood === "end" ? Math.max(0, s.t - 50 - i * 9) : 0
    const isLoose = s.mood === "end" && s.t < 50
    const shake = isLoose ? Math.sin(s.t * 2 + i) * 4 : 0
    layer.pivot.set(PAGE_WIDTH / 2, 0)
    layer.position.set(PAGE_WIDTH / 2 + shake, t * t * 0.45)
    layer.rotation = t * 0.004 * (i % 2 ? 1 : -1)
    return layer.y < DEEP * 1.7
  }

  return {
    view,
    textures: [own],
    show(before: Page | null, now: Page | null, alpha: number) {
      view.visible = now !== null
      if (!now) return
      const s = before && isAlong(before, now) ? blend(before, now, alpha) : now
      const isIntro = s.mood === "intro"
      layers.forEach(({ kid, stage, holes, layer }, i) => {
        const mine = s.strips.filter(
          (strip) => strip.kid === kid && strip.w > 1,
        )
        layer.visible = !isIntro && mine.length > 0 && drop(layer, i, s)
        if (!layer.visible) return
        holes.clear()
        for (const strip of mine) {
          holes.poly(outlineOf(s, strip).flat()).fill("#ffffff")
        }
        stage.begin()
        drawStrips(stage, kid, s)
        stage.end()
      })
      top.begin()
      if (isIntro) drawIntro(top, s)
      else if (s.mood === "end") {
        if (s.t < 90) {
          // The heads come off first.
          const fallen = Math.max(0, s.t - 44) ** 2
          s.heads.forEach(({ kid, x }, i) =>
            top.put(
              `${kid}/head`,
              x + Math.sin(s.t * 2 + i) * 5,
              240 + fallen,
              {
                size: kid === "real" ? 0.78 : 0.62,
                turn: Math.sin(s.t + i) * 0.1,
              },
            ),
          )
        }
        drawEnd(top, s)
      } else drawOver(top, s)
      top.end()
    },
  }
}
