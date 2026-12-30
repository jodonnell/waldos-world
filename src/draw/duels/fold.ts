import { Assets, Container, Graphics, type Texture } from "pixi.js"
import places from "@/assets/duels/fold.json"
import sheet from "@/assets/duels/fold.webp"
import { mix, part, smooth } from "@/src/sim/builder"
import { STYLES, type PartName, type Style } from "@/src/sim/chimera"
import {
  after,
  BEAM,
  BITE,
  biteOf,
  COLUMN,
  COLUMN_WIDE,
  coneUp,
  CONES,
  conesFrom,
  conesOf,
  CREASES,
  CUT,
  cutsOf,
  cutY,
  END,
  EYE,
  eyeAt,
  eyeOf,
  flapAngle,
  FLIP,
  FOLD,
  GRAB,
  grabOf,
  GROW,
  HALF,
  INTRO,
  isBeam,
  isFlapDown,
  isMad,
  isSoft,
  isTorn,
  KICK,
  KICK_LAST,
  kicksOf,
  LEAP,
  moveOf,
  out,
  RIP,
  RUN,
  RUN_OUT,
  runAt,
  SECOND_BEAM,
  sheetOf,
  SHELF,
  shelfOut,
  shelfY,
  SLAP,
  SPIN,
  STAPLE,
  STRIP,
  SWIPE,
  TEAR,
  turnOf,
  TUMMY,
  type Attack,
  type Fold,
  type MoveName,
} from "@/src/sim/fold"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { blend } from "./blend"
import { BLACK, BLUE, box, CREAM, ORANGE, place, TEAL, YELLOW } from "./cuts"
import {
  drawPage,
  hatch,
  INK,
  LEFT,
  PAGE,
  plain,
  putPiece,
  putTool,
  RED,
  RIGHT,
  TOP,
} from "./kids"
import {
  DARK,
  drawGround,
  GOLD,
  loadPage,
  PAPER,
  SAFE,
  type Name as Shared,
} from "./page"
import { bend, range, shake } from "./shapes"
import { createStage, cut, type Cut, type Point, type Stage } from "./stage"

type On = Stage<keyof typeof places | Shared>

/** The other side of the paper. */
const BACK = "#ece4cf"
const RULE = "#b9cbd8"
const SKIN = "#e9a58c"
/** As far down as anyone can see. */
const DEEP = 1140
const SLOTS = [2, 1, 0]

const wave = (t: number, long: number) => Math.sin(t / long)
/** Of one of the tigers. What is turned around looks to the right. */
const putPart = (
  on: On,
  style: Style,
  name: PartName,
  [x, y]: Point,
  size: number,
  turn = 0,
  isTurned = false,
) => putPiece(on, { style, part: name, x, y, size, turn, isTurned })
/** The same, with red around it, as it hurts. */
const putRed = (
  on: On,
  style: Style,
  name: PartName,
  [x, y]: Point,
  size: number,
  turn = 0,
  isTurned = false,
) => {
  const look = {
    size,
    wide: isTurned ? -1 : 1,
    turn: isTurned ? -turn : turn,
    tint: 0xff2020,
  }
  for (const i of range(8)) {
    const way = (i / 8) * Math.PI * 2
    const at: Point = [x + Math.cos(way) * 6, y + Math.sin(way) * 6]
    on.put(`${style}/${name}`, ...at, look)
  }
  putPart(on, style, name, [x, y], size, turn, isTurned)
}
const rays = (
  on: On,
  [x, y]: Point,
  [near, far]: Point,
  count: number,
  time: number,
  flat = 1,
) => {
  const lines = range(count).map((i): Point[] => {
    const turn = (i / count) * Math.PI * 2 + time / 40
    const at = (r: number): Point => [
      x + Math.cos(turn) * r,
      y + Math.sin(turn) * r * flat,
    ]
    return [at(near), at(far + wave(time, 5) * 6)]
  })
  on.ink(lines, 15, DARK)
  on.ink(lines, 8, GOLD)
}

// ---- What will come

/** Where it will hurt. It fills up as the time runs out. */
const warn = (
  on: On,
  [from, to]: Point,
  top: number,
  k: number,
  low = GROUND_Y,
  strong = 1,
) => {
  const [a, b] = [Math.min(from, to), Math.max(from, to)]
  if (b - a < 4) return
  on.cuts([
    plain(box(a, top, b, low), RED, 0.12 * strong),
    plain(box(a, mix(low, top, k), b, low), RED, 0.24 * strong),
  ])
  on.ink([[...box(a, top, b, low), [a, top]]], 5, RED, 0.4 + 0.5 * k)
  if (low === GROUND_Y) hatch(on, [a + 6, b - 8], GROUND_Y - 4, 16, 0.3 + k / 2)
}
const chevrons = (on: On, at: readonly Point[], turn: number, alpha = 1) =>
  on.ink(
    at.map(([x, y]) =>
      place({ x, y, turn }, [
        [-9, -16],
        [8, 0],
        [-9, 16],
      ]),
    ),
    8,
    SAFE,
    alpha,
  )
const safeLine = (on: On, from: number, to: number) => {
  const [a, b] = [Math.min(from, to) + 12, Math.max(from, to) - 12]
  const line: Point[] = [
    [a, GROUND_Y + 9],
    [b, GROUND_Y + 9],
  ]
  on.ink([line], 18, PAPER)
  on.ink([line], 11, SAFE)
}
const claws = (on: On, [x, y]: Point, turn: number, size: number) =>
  on.put("claws", x, y, { size, turn: turn - Math.PI })

/** Paper that is folded along its middle, so that one half is in the shade. */
const coneCuts = (
  x: number,
  wide: number,
  high: number,
  color: string,
  isRed: boolean,
): Cut[] => {
  const top: Point = [x, GROUND_Y - high]
  const [l, r]: Point = [x - wide / 2, x + wide / 2]
  const edge: Point[] = [
    [l - 7, GROUND_Y],
    [x, GROUND_Y - high - 14],
    [r + 7, GROUND_Y],
  ]
  return [
    ...(isRed ? [plain(edge, RED)] : []),
    { points: [[l, GROUND_Y], top, [r, GROUND_Y]], color, lift: 5 },
    {
      points: [[x, GROUND_Y], top, [r, GROUND_Y]],
      color: BLACK,
      alpha: 0.28,
      lift: 0,
    },
  ]
}
const CONE_COLORS = [BLUE, YELLOW, BLACK, ORANGE]

// ---- The twelve attacks

type Draw = (on: On, a: Attack, time: number) => void

const drawBeam: Draw = (on, a, time) => {
  const eye = eyeOf(a)
  const end: Point = [a.x, GROUND_Y - 6]
  if (isBeam(a.t)) {
    const jitter = shake(time, 5)
    on.ink([[eye, end]], BEAM.wide + 22, RED)
    on.ink([[eye, end]], BEAM.wide + 8, GOLD)
    on.ink([[eye, end]], BEAM.wide * 0.5 + jitter, "#ffffff")
    rays(on, [a.x, GROUND_Y - 24], [58, 104], 11, time * 6, 0.75)
    on.put("dot", a.x, GROUND_Y - 22, { wide: 2.1, high: 1.3, tint: 0xffd23f })
    on.put("dot", a.x, GROUND_Y - 20, { wide: 1.6, high: 0.9 })
    on.put("dot", ...eye, { size: 1.15 + jitter * 0.02 })
    on.put("beamYell", out(a, 440), 150, { size: 0.82, turn: jitter * 0.004 })
    return
  }
  if (a.t > SECOND_BEAM) return
  const k =
    a.t < BEAM.tell
      ? part(a.t, 0, BEAM.tell)
      : part(a.t, BEAM.tell + BEAM.fire, BEAM.again)
  on.ink([[eye, end]], 5 + 4 * k, RED, 0.35 + 0.5 * k)
  warn(on, [a.x - 66, a.x + 66], GROUND_Y - 70, k)
  on.put("dot", ...eye, { size: 0.5 + k * 0.7, tint: 0xffd23f })
  on.put("dot", ...eye, { size: 0.3 + k * 0.6 + shake(time, 0.06) })
  on.put("spark", ...eye, { size: 1 + k * 1.6, turn: time / 9 })
}

const BOBS = ["bobThree", "bobRound", "bobSquare"] as const
const drawCuts: Draw = (on, a, time) => {
  const y = cutY(a.t)
  const alpha = 1 - part(a.t, CUT.tell + CUT.fall + CUT.lie, 12)
  cutsOf(a).forEach((x, i) => {
    const isHeld = a.t < CUT.tell
    const comes = smooth(part(a.t, 0, 24))
    const at = isHeld ? mix(eyeOf(a)[0], x, comes) + shake(time, 2) : x
    const half = CUT.size / 2
    if (isHeld) {
      const from = GROUND_Y - 300
      warn(on, [x - half, x + half], from, part(a.t, 0, CUT.tell))
      on.ink(
        [
          [
            [at, TOP],
            [at, y - 30],
          ],
        ],
        5,
        BLACK,
      )
    }
    const size = CUT.size / 88
    on.put(BOBS[i], at, y, { size, high: i === 0 ? -1 : 1, alpha })
  })
}

const drawBite: Draw = (on, a, time) => {
  const k = biteOf(a.t)
  const tell = part(a.t, 0, BITE.tell)
  const [ex, ey] = eyeOf(a)
  const back = a.t < BITE.tell ? tell * 46 : 0
  const jitter = k > 0 ? 0 : shake(time, 5 * tell)
  const head: Point = [
    mix(ex, a.x, k) - a.dir * back + jitter,
    mix(ey, GROUND_Y - 96, k),
  ]
  if (a.t < BITE.tell) {
    const half = BITE.wide / 2
    warn(on, [a.x - half, a.x + half], GROUND_Y - 150, tell)
  }
  if (k > 0) {
    // Its neck is as long as it has to be.
    const [dx, dy] = [head[0] - ex, head[1] - ey]
    on.put("realFur", ex + dx / 2, ey + dy / 2, {
      size: 0.42,
      wide: Math.hypot(dx, dy) / (704 * 0.42),
      turn: Math.atan2(dy, dx),
    })
  }
  const turn = a.t < BITE.tell ? tell * 0.25 : 0
  const put = k > 0.4 ? putRed : putPart
  put(on, "real", "head", head, 0.82 + tell * 0.14, turn, a.dir > 0)
  if (k > 0.9) {
    const at = (by: number): Point => [head[0] + by, GROUND_Y - 8]
    rays(on, at(0), [92, 124], 9, time, 0.5)
  }
}

const drawEye: Draw = (on, a, time) => {
  const tell = part(a.t, 0, EYE.tell)
  const isHeld = a.t < EYE.tell
  const from = Math.max(a.t, EYE.tell)
  for (const i of range(22)) {
    const [x, y] = eyeAt(a, from + i * 8)
    if (x < -60 || x > PAGE_WIDTH + 60) continue
    on.put("dot", x, y, { size: 0.2, tint: 0xe0202b, alpha: 0.35 + tell / 2 })
  }
  const pulse = 1 + tell * 0.35 * Math.abs(wave(a.t, 4))
  on.put("ball", ...eyeAt(a, a.t), {
    size: (EYE.r / 27) * (isHeld ? pulse : 1),
    turn: isHeld ? 0 : (a.dir * time) / 9,
  })
}

const drawTummy: Draw = (on, a, time) => {
  const far = a.dir > 0 ? RIGHT : LEFT
  const from = out(a, -90)
  const middle = (TUMMY.top + TUMMY.bottom) / 2
  if (a.t >= TUMMY.tell) {
    const left = 1 - part(a.t, TUMMY.tell + TUMMY.fire, 10)
    const half = ((TUMMY.bottom - TUMMY.top) / 2) * left
    if (half < 2) return
    const band = (by: number, color: string) =>
      plain(box(from, middle - by, far, middle + by), color)
    on.cuts([
      band(half + 7, RED),
      band(half, GOLD),
      band(half * 0.66 + shake(time, 5) * left, "#ffffff"),
    ])
    const streaks = range(7).map((i): Point[] => {
      const x = out(a, ((i * 211 + a.t * 46) % 1100) - 40)
      const y = middle + (((i * 37) % 9) / 4 - 1) * half * 0.8
      return [
        [x, y],
        [x + a.dir * 120, y],
      ]
    })
    on.ink(streaks, 5, "#5fd0ff", 0.9 * left)
    on.put("dot", from, middle, { size: 1.7 * left })
    on.put("tummyYell", out(a, 440), middle + shake(time, 3), { size: left })
    return
  }
  const k = part(a.t, 0, TUMMY.tell)
  const edge = a.dir > 0 ? PAGE_WIDTH + 10 : -10
  warn(on, [out(a, 0), edge], TUMMY.top, k, TUMMY.bottom)
  const places8 = range(9).map((i): Point => [out(a, 70 + i * 96), 556])
  chevrons(
    on,
    places8.map(([x, y]): Point => [x, y + wave(time, 6) * 4]),
    Math.PI / 2,
    k,
  )
  // It breathes in.
  const pulled = range(9).map((i): Point[] => {
    const turn = i * 0.7 + 0.2
    const r = 170 * (1 - ((a.t * 0.03 + i * 0.17) % 1))
    const at = (n: number): Point => [
      from + Math.cos(turn) * n,
      302 + Math.sin(turn) * n * 0.55,
    ]
    return [at(r + 26), at(r)]
  })
  on.ink(pulled, 7, GOLD)
  const size = 0.3 + k * 1.3 + shake(time, 0.08)
  on.put("dot", from, 302, { size: size + 0.25, tint: 0xffc21a })
  on.put("dot", from, 302, { size })
}

const SHELF_COLORS = [ORANGE, BLACK, YELLOW, "#c1121f", BLUE]
const drawShelf: Draw = (on, a, time) => {
  const long = SHELF.long * shelfOut(a.t)
  const isHeld = a.t < SHELF.tell
  const jitter = isHeld && a.t > SHELF.out ? shake(time, 2.5) : 0
  const y = shelfY(a.t) + jitter
  const low = y + SHELF.thick
  if (isHeld) {
    const top = SHELF.y + SHELF.thick
    warn(on, [out(a, 0), out(a, SHELF.long)], top, part(a.t, 0, SHELF.tell))
  }
  if (long < 4) return
  on.cuts([
    ...SHELF_COLORS.map((color, i) => ({
      points: box(out(a, (long * i) / 5), y, out(a, (long * (i + 1)) / 5), low),
      color,
      lift: 6,
    })),
    {
      points: box(out(a, 0), y - 7, out(a, long), y + 3),
      color: TEAL,
      lift: 2,
    },
    ...(a.t <= SHELF.tell + SHELF.fall
      ? [plain(box(out(a, 0), low - 3, out(a, long), low + 5), RED)]
      : []),
  ])
  if (!isHeld) return
  const at = range(5).map((i): Point => [
    out(a, 70 + i * 115),
    y - 28 - wave(time, 6) * 6,
  ])
  chevrons(on, at, Math.PI / 2)
}

const drawSwipe: Draw = (on, a, time) => {
  const tell = part(a.t, 0, SWIPE.tell)
  const isHeld = a.t < SWIPE.tell
  const over = SWIPE.tell + SWIPE.go + SWIPE.stay
  const go =
    part(a.t, SWIPE.tell, SWIPE.go) - smooth(part(a.t, over, SWIPE.back))
  const angle = isHeld
    ? -1.9 - tell * 0.5 + shake(time, 0.05 * tell)
    : mix(-2.4, -0.75, go)
  const x = out(a, mix(-60, 215, isHeld ? tell * 0.25 : Math.max(0.25, go)))
  const y = mix(290, 440, go)
  if (isHeld) warn(on, [out(a, 0), out(a, SWIPE.reach)], 320, tell)
  const isCut = !isHeld && a.t <= over
  const put = isCut ? putRed : putPart
  // The way that its paw points in.
  const way = a.dir > 0 ? Math.PI / 2 + angle : Math.PI / 2 - angle
  claws(on, [x + Math.cos(way) * 138, y + Math.sin(way) * 138], way, 1.7)
  put(on, "real", "nearFront", [x, y], 1.6, -angle, a.dir > 0)
  if (!isCut) return
  const arcs = range(4).map((i) =>
    range(11).map((n): Point => {
      const turn = -1.2 + (n / 10) * 1.9
      const r = 300 + i * 46
      return [out(a, Math.cos(turn) * r), 400 + Math.sin(turn) * r * 0.6]
    }),
  )
  on.ink(arcs, 15, RED)
  on.ink(arcs, 6, "#ffffff")
}

const drawGrab: Draw = (on, a, time) => {
  const k = grabOf(a.t)
  const over = GRAB.tell + GRAB.go + GRAB.stay
  const here =
    a.t < over ? smooth(part(a.t, 0, 22)) : 1 - part(a.t, over, GRAB.back)
  const lock = part(a.t, GRAB.follow, GRAB.tell - GRAB.follow)
  const isLocked = lock > 0 && lock < 1
  const x = mix(out(a, -60), a.x, here) + (isLocked ? shake(time, 5) : 0)
  const y = mix(GRAB.y - lock * 26 * (1 - k), GROUND_Y - 88, k)
  if (lock < 1) {
    const half = GRAB.wide / 2
    warn(on, [a.x - half, a.x + half], GROUND_Y - 150, lock)
  }
  const from = out(a, -80)
  const elbow: Point = [mix(from, x, 0.45), 70 + wave(a.t, 9) * 18]
  on.tube(bend([from, 300], elbow, [x, y - 78]), 30, SKIN, "#fbd3c0")
  const turn = Math.PI + wave(a.t, 6) * 0.1 * (1 - lock)
  const put = k > 0.4 ? putRed : putPart
  put(on, "weird", "tail", [x, y - 26], 0.95, turn, a.dir > 0)
}

const drawKicks: Draw = (on, a) => {
  const since =
    a.t < KICK.tell
      ? a.t / KICK.tell
      : ((a.t - KICK.tell) % KICK.every) / KICK.every
  if (a.t < KICK_LAST) {
    warn(on, [out(a, 0), out(a, 900)], GROUND_Y - KICK.high, since)
    const wind = range(3).map((i): Point[] => [
      [out(a, 14), 470 + i * 34],
      [out(a, 14 + since * 74), 470 + i * 34],
    ])
    on.ink(wind, 8, "#5fd0ff")
  }
  for (const far of kicksOf(a)) {
    if (far > 960) continue
    const x = out(a, far)
    const lines = range(3).map((i): Point[] => [
      [x - a.dir * 46, GROUND_Y - 12 - i * 18],
      [x - a.dir * (130 - i * 22), GROUND_Y - 12 - i * 18],
    ])
    on.ink(lines, 6, "#5fd0ff")
    on.put("shock", x, GROUND_Y, { wide: -a.dir })
  }
  if (a.t < KICK.tell || a.t > KICK_LAST + 20 || since > 0.4) return
  const size = 0.85 + Math.max(0, 0.12 - since) * 3
  on.put("kick", out(a, 150), 390, { size })
}

const drawCones: Draw = (on, a, time) => {
  for (const turn of [0, 1]) {
    const from = conesFrom(turn)
    const up = coneUp(a.t, turn)
    const tell = part(a.t, from, CONES.tell)
    const isTold = a.t > from && tell < 1
    conesOf(a, turn).forEach((x, i) => {
      const peep = isTold ? 10 + tell * 16 + shake(time, 2) : 0
      const high = CONES.high * up + peep
      const half = CONES.wide / 2 - 4
      if (isTold) warn(on, [x - half, x + half], GROUND_Y - CONES.high, tell)
      if (high < 1) return
      const color = CONE_COLORS[(i + turn * 2) % 4]
      on.cuts(coneCuts(x, half * 2, high, color, up > 0.4))
    })
  }
}

const drawLeap: Draw = (on, a, time) => {
  if (a.t >= LEAP.tell + LEAP.fly) return
  const from = a.edge - a.dir * HALF
  const to = PAGE_WIDTH - from
  const k = part(a.t, 0, LEAP.tell)
  warn(on, [to - HALF + 10, to + HALF - 10], 210, k)
  const arc = range(13).map((i): Point[] =>
    [0, 0.045].map((by): Point => {
      const n = i / 13 + by
      const y = GROUND_Y - 280 - 4 * n * (1 - n) * LEAP.high * 0.75
      return [mix(from, to, n), y]
    }),
  )
  on.ink(arc, 8, RED, 0.3 + 0.5 * k)
  const arrows = [-1, 0, 1].map((i): Point => [
    PAGE_WIDTH / 2 + i * 60 - a.dir * wave(time, 6) * 6,
    GROUND_Y - 24,
  ])
  chevrons(on, arrows, a.dir > 0 ? Math.PI : 0, k)
}

const drawRun: Draw = (on, a, time) => {
  const far = runAt(a.t)
  const x = out(a, far)
  const isHeld = a.t < RUN.tell
  const turns = RUN.tell + RUN_OUT
  const isBack = a.t > turns
  const isWaiting = isBack && a.t < turns + RUN.turn
  const tell = part(a.t, 0, RUN.tell)
  const way = isBack ? -a.dir : a.dir
  if (isHeld || isWaiting) {
    const start = isHeld ? out(a, 0) : x
    const end = out(a, isHeld ? 850 : 0)
    const k = isHeld ? tell : part(a.t, turns, RUN.turn)
    warn(on, [start, end], GROUND_Y - RUN.high - 10, k)
  }
  const legs = range(3).map((i) => {
    const swing = Math.sin(time / 3 + i * 2)
    const hop = Math.abs(swing) * (isWaiting ? 3 : 14) * tell
    const at: Point = isHeld
      ? [out(a, -130 + i * 50), 505 - hop]
      : [x + (i - 1) * 34, GROUND_Y - 46 - hop]
    const turn = isWaiting ? shake(time, 0.05) : swing * 0.45 * tell
    return { name: i === 1 ? "nearFront" : "nearHind", at, turn } as const
  })
  const put = isHeld || far < 8 ? putPart : putRed
  for (const { name, at, turn } of legs) {
    put(on, "weird", name, at, isHeld ? 1 : 0.62, turn, way > 0)
  }
  if (isWaiting) {
    const mark: Point[][] = [
      [
        [x, 420],
        [x, 458],
      ],
      [
        [x, 478],
        [x, 479],
      ],
    ]
    on.ink(mark, 20, DARK)
    on.ink(mark, 11, GOLD)
  }
}

/** One column of the big paper, by whomever it is. */
const drawColumn: Draw = (on, a, time) => {
  const l = a.slot * COLUMN_WIDE + 6
  const r = l + COLUMN_WIDE - 12
  const x = (l + r) / 2
  const tell = part(a.t, 0, COLUMN.tell)
  const k =
    part(a.t, COLUMN.tell, 5) -
    part(a.t, COLUMN.tell + COLUMN.stay, COLUMN.back)
  const three = [-1, 0, 1]
  if (tell < 1) {
    warn(on, [l, r], 30, tell, GROUND_Y, 0.8)
    if (a.style === "anime") {
      const size = 0.3 + tell * 1.1 + shake(time, 0.06)
      on.put("dot", x, 14, { wide: size * 3, high: size, tint: 0xffc21a })
      on.put("dot", x, 10, { wide: size * 2.4, high: size * 0.7 })
    }
    if (a.style === "weird") {
      for (const i of three) {
        const at: Point = [x + i * 130, GROUND_Y + 60 - tell * 82]
        putPart(on, "weird", "tail", at, 0.8, shake(time + i, 0.12))
      }
    }
    if (a.style === "real") {
      for (const i of [-1, 1]) {
        const y = mix(-300, -50, tell) + shake(time, 4)
        claws(on, [x + i * 95, y + 150], Math.PI / 2, 1.9)
        putPart(on, "real", "nearFront", [x + i * 95, y], 1.9, 0, i > 0)
      }
    }
    if (a.style === "abstract") {
      on.cuts(
        three.flatMap((i) =>
          coneCuts(
            x + i * 136,
            128,
            18 + 34 * tell + shake(time, 2),
            CONE_COLORS[(i + 5) % 4],
            false,
          ),
        ),
      )
    }
    return
  }
  if (k <= 0) return
  if (a.style === "anime") {
    const half = ((r - l) / 2) * k
    const band = (by: number, color: string) =>
      plain(box(x - by, TOP, x + by, GROUND_Y), color)
    on.cuts([
      band(half, RED),
      band(half * 0.95, GOLD),
      band(half * 0.68 + shake(time, 6) * k, "#ffffff"),
    ])
    const streaks = range(6).map((i): Point[] => {
      const y = ((i * 173 + a.t * 60) % 700) - 100
      const at = x + (((i * 5) % 7) / 3 - 1) * half * 0.85
      return [
        [at, y],
        [at, Math.min(GROUND_Y - 8, y + 130)],
      ]
    })
    on.ink(streaks, 6, "#5fd0ff", k)
    on.put("ultra", x + shake(time, 4), 300, { size: k })
  }
  if (a.style === "real") {
    for (const i of [1, -1]) {
      const y = mix(-200, 330 + i * 14, k)
      claws(on, [x + i * 100, y + 190], Math.PI / 2, 2.3)
      putRed(on, "real", "nearFront", [x + i * 100, y], 2.6, 0, i > 0)
    }
  }
  if (a.style === "weird") {
    for (const i of three) {
      const high = 330 + Math.abs(i) * 50
      const at: Point = [x + i * 130, mix(GROUND_Y + 170, high, k)]
      const turn = i * 0.12 + shake(time + i, 0.03)
      const stem: Point[] = [
        [x + i * 130, GROUND_Y],
        [at[0], Math.min(GROUND_Y, at[1] + 150)],
      ]
      on.tube(stem, 44, SKIN, "#fbd3c0")
      putRed(on, "weird", "tail", at, 1.9, turn * (i > 0 ? -1 : 1), i > 0)
    }
  }
  if (a.style === "abstract") {
    on.cuts(
      three.flatMap((i) =>
        coneCuts(x + i * 136, 128, 372 * k, CONE_COLORS[(i + 5) % 4], true),
      ),
    )
  }
}

const DRAWS: Readonly<Record<MoveName, Draw>> = {
  beam: drawBeam,
  cuts: drawCuts,
  bite: drawBite,
  eye: drawEye,
  tummy: drawTummy,
  shelf: drawShelf,
  swipe: drawSwipe,
  grab: drawGrab,
  kicks: drawKicks,
  cones: drawCones,
  leap: drawLeap,
  run: drawRun,
  column: drawColumn,
}

// ---- What the kids drew on it

const HEAD: Readonly<Record<Style, number>> = {
  anime: 0.56,
  abstract: 0.46,
  real: 0.82,
  weird: 0.48,
}
const BODY: Readonly<Record<Style, number>> = {
  anime: 0.88,
  abstract: 0.6,
  real: 0.7,
  weird: 0.58,
}
const LEG: Readonly<Record<Style, number>> = {
  anime: 1.5,
  abstract: 1.18,
  real: 0.72,
  weird: 1.08,
}
const LEGS = [
  ["farFront", -48],
  ["farHind", 72],
  ["nearFront", -108],
  ["nearHind", 122],
] as const

/** What is on a strip of the small sheet, around its middle. */
const drawOnStrip = (
  on: On,
  style: Style,
  slot: number,
  [x, y]: Point,
  isTurned: boolean,
  time: number,
) => {
  const way = isTurned ? -1 : 1
  const swing = wave(time, 11) * 0.05
  if (slot === 0) {
    const at: Point = [x - way * 20, y - 2]
    return putPart(on, style, "head", at, HEAD[style], swing, isTurned)
  }
  if (slot === 1) {
    const tail: Point = [x + way * 142, y - 34]
    putPart(on, style, "tail", tail, 0.5, swing * 3, isTurned)
    return putPart(on, style, "body", [x, y], BODY[style], 0, isTurned)
  }
  LEGS.forEach(([name, by], i) => {
    const turn = Math.sin(time / 11 + i) * 0.05
    const at: Point = [x + way * by, y + 6]
    putPart(on, style, name, at, LEG[style], turn, isTurned)
  })
}

/** On the big paper the tiger lies across: its head, its middle, its back end. */
const drawOnColumn = (on: On, style: Style, slot: number, time: number) => {
  const x = (slot + 0.5) * COLUMN_WIDE
  const step = wave(time, 11) * 0.05
  const leg = LEG[style]
  const body = BODY[style]
  if (slot === 0) {
    return putPart(on, style, "head", [x + 10, 250], HEAD[style] * 1.9, step)
  }
  if (slot === 1) {
    putPart(on, style, "farFront", [x - 60, 470], leg * 1.35)
    putPart(on, style, "body", [x, 260], body * 1.65)
    return putPart(on, style, "nearFront", [x - 130, 460], leg * 1.45, step)
  }
  putPart(on, style, "tail", [x + 130, 160], 1.3, wave(time, 9) * 0.15)
  putPart(on, style, "farHind", [x - 30, 460], leg * 1.4)
  putPart(on, style, "body", [x - 70, 280], body * 1.4)
  putPart(on, style, "nearHind", [x + 70, 440], leg * 1.6, step)
}

const turnedOf = (flip: number) =>
  flip > 0 ? Math.max(0.02, Math.abs((flip / FLIP) * 2 - 1)) : 1
/** Whose drawing one sees, as it is turned over, or while they are drawn anew. */
const styleOf = (s: Fold, slot: number): Style => {
  const strip = s.strips[slot]
  const isSpinning = s.mood === "spin" && s.t < SPIN.locks[slot]
  if (isSpinning || s.mood === "end") {
    return STYLES[(Math.floor(s.time / 5) + slot) % 4]
  }
  return strip.flip > FLIP / 2 ? strip.old : strip.style
}
/** What it attacks with has come out of the paper, and isn't on it. */
const isAway = (s: Fold, slot: number) =>
  s.attacks.some((a) => {
    if (a.slot !== slot || a.t < 0) return false
    const { name } = moveOf(a)
    return name === "bite" || name === "run"
  })

// ---- The small sheet

type Spot = Readonly<{
  x: number
  y: number
  turn: number
  wide: number
  high: number
  lean: number
}>
/** The middle of each strip, before the paper is folded, lifted or torn. */
const middleOf = (s: Fold, slot: number): Point => [
  sheetOf(s).x,
  GROUND_Y - STRIP * (2.5 - slot),
]
const TORN = [
  { x: 0, y: 500, turn: 0.05 },
  { x: 215, y: 485, turn: 0.3 },
  { x: -215, y: 470, turn: -0.35 },
]
/** Where a strip is, and how. */
const spotOf = (s: Fold, slot: number): Spot => {
  const { x, lift, open } = sheetOf(s)
  const [, home] = middleOf(s, slot)
  if (isTorn(s)) {
    const t = s.t + (s.mood === "grow" ? RIP : 0)
    const k = part(t, 0, 26)
    const to = TORN[slot]
    return {
      x: x - s.side * 130 * part(t, 0, 30) + to.x * k,
      y: mix(home, to.y, k * k),
      turn: to.turn * k,
      wide: mix(1, 0.81, k),
      high: mix(1, 0.86, k),
      lean: 0,
    }
  }
  const turned = turnedOf(s.strips[slot].flip)
  const tall = STRIP * open
  const bent = (1 - open) * 68 * s.side * (slot % 2 ? -1 : 1)
  const lean = Math.atan2(bent, tall)
  return {
    x: x + (isSoft(s, slot) ? shake(s.time, 2) : 0),
    y: GROUND_Y - lift - tall * (2.5 - slot),
    turn: 0,
    wide: 1,
    high: (open * turned) / Math.cos(lean),
    lean,
  }
}
/** A strip, as seen from its middle. Torn, it isn't straight any more. */
const shapeOf = (s: Fold): Point[] => {
  const half = STRIP / 2
  if (!isTorn(s)) return box(-HALF, -half, HALF, half)
  const jag = (y: number) =>
    range(13).map((n): Point => [-HALF + (n * HALF) / 6, y + (n % 2 ? 11 : -7)])
  return [...jag(-half + 6), ...jag(half - 8).toReversed()]
}
const laid = (spot: Spot, points: readonly Point[]): Point[] =>
  points.map(([px, py]) => {
    const x = px * spot.wide + Math.sin(spot.lean) * py * spot.high
    const y = py * Math.cos(spot.lean) * spot.high
    return [
      spot.x + x * Math.cos(spot.turn) - y * Math.sin(spot.turn),
      spot.y + x * Math.sin(spot.turn) + y * Math.cos(spot.turn),
    ]
  })
const closed = (points: readonly Point[]) => [...points, points[0], points[1]]

/** The other side of the paper, which one sees while it is turned over. */
const drawUnder = (on: On, s: Fold) => {
  for (const slot of SLOTS) {
    const spot = spotOf(s, slot)
    const isUp = turnedOf(s.strips[slot].flip) < 1
    const flat = isUp ? { ...spot, high: 1 } : spot
    const points = laid(flat, shapeOf(s))
    on.cuts([{ points, color: isUp ? BACK : PAPER, lift: 9, isPlain: true }])
    if (!isUp) continue
    const lines = range(6).map((i) =>
      laid(flat, [
        [-HALF, -70 + i * 28],
        [HALF, -70 + i * 28],
      ]),
    )
    on.ink(lines, 3, RULE)
  }
}

/** The corner that comes off shows whose drawing is under it. */
const drawCorner = (on: On, s: Fold, slot: number) => {
  const { style, wear } = s.strips[slot]
  const spot = spotOf(s, slot)
  const size = 30 + wear * 3 + wave(s.time, 13) * 3
  const x = spot.x - s.side * HALF
  const y = spot.y + STRIP / 2
  const a: Point = [x + s.side * size, y]
  const b: Point = [x, y - size]
  on.cuts([
    plain([[x, y], a, b], PAGE[after(style)]),
    plain([[x, y], a, b], INK[after(style)], 0.35),
    {
      points: [a, b, [x + s.side * size * 0.82, y - size * 0.82]],
      color: BACK,
      lift: 3,
      isPlain: true,
    },
  ])
  on.ink([[a, b, [x + s.side * size * 0.82, y - size * 0.82], a]], 3, DARK)
}

/** It is cut out along here, and rips from the side that one shoots from to the other. */
const drawTurn = (on: On, s: Fold, slot: number) => {
  const spot = spotOf(s, slot)
  const half = STRIP / 2 - 9
  const wide = HALF - 9
  const dashes = [-half, half].flatMap((y) =>
    range(9).map((i) => {
      const x = -wide + (i * wide * 2) / 9 + ((s.time / 3) % 14)
      return laid(spot, [
        [x, y],
        [Math.min(wide, x + 24), y],
      ])
    }),
  )
  const line = closed(laid(spot, shapeOf(s)))
  on.ink([line], 20, GOLD)
  on.ink([line], 5, DARK)
  on.ink(dashes, 6, GOLD)
  const { wear } = s.strips[slot]
  if (wear === 0) return
  const far = wear / TEAR.small
  const count = Math.max(2, Math.ceil(far * 14))
  const edge = (gap: number) =>
    range(count + 1).map((n): Point => {
      const k = n / count
      const x = -s.side * (HALF + 8 - k * far * HALF * 2)
      return [x, (n % 2 ? 11 : -9) + gap * (1 - k) * (12 + 26 * far)]
    })
  const hole = laid(spot, [...edge(-1), ...edge(1).toReversed()])
  on.cuts([plain(hole, DARK)])
  on.ink([closed(hole)], 5, PAPER)
}

const drawStaples = (on: On, s: Fold) => {
  const { x } = sheetOf(s)
  STAPLE.at.forEach((at, n) => {
    if (!s.isStapled && (s.mood !== "staple" || s.t < at)) return
    const [a, b] = [spotOf(s, n + 1), spotOf(s, n)]
    for (const by of [-110, 0, 110]) on.put("staple", x + by, (a.y + b.y) / 2)
  })
  if (s.mood !== "staple") return
  // Waldo has one of his own.
  const isSecond = s.t > STAPLE.at[0] + 14
  const at = STAPLE.at[isSecond ? 1 : 0]
  const seam = (n: number) => GROUND_Y - STRIP * (2 - n)
  const comes = smooth(part(s.t, 6, 22))
  const goes = smooth(part(s.t, STAPLE.at[1] + 16, 20))
  const y = isSecond
    ? mix(seam(0), seam(1), smooth(part(s.t, STAPLE.at[0] + 14, 12)))
    : seam(0)
  const far = 560 * (1 - comes + goes)
  const tip = x - s.side * (HALF - 60 + far)
  const bite = part(s.t, at - 6, 6) - part(s.t, at + 4, 8)
  const wide = -s.side
  on.put("staplerLow", tip, y + 20, { wide, size: 1.05 })
  on.put("staplerTop", tip, y - 14 + bite * 12, {
    wide,
    size: 1.05,
    turn: (0.2 - bite * 0.2) * -wide,
  })
  const lean = (0.2 - bite * 0.2) * -wide
  const name = place({ x: tip, y: y - 14 + bite * 12, turn: lean }, [
    [wide * 140, -36],
  ])
  on.put("staplerName", ...name[0], { turn: lean + wide * -0.06 })
  if (s.t < at || s.t > at + 20) return
  const size = 0.9 + Math.max(0, 6 - (s.t - at)) * 0.05
  on.put("chunk", x - s.side * 380, y + 130, { size })
}

const scribble = (on: On, s: Fold, [x, y]: Point, far: number) =>
  STYLES.forEach((style, i) => {
    const at: Point = [
      x - 120 + i * 80 + shake(s.time + i * 2, far),
      y + shake(s.time * 0.8 + i, 12),
    ]
    putTool(on, style, at, 0.95, 0.5 - i * 0.3)
  })

/** What is over the strips of the small sheet. */
const drawSheet = (on: On, s: Fold) => {
  const { x, lift, open } = sheetOf(s)
  const low = GROUND_Y - lift
  for (const slot of SLOTS) {
    const { flip, style } = s.strips[slot]
    const spot = spotOf(s, slot)
    const isAttacking = isSoft(s, slot)
    if (!isTorn(s)) {
      const line = closed(laid(spot, shapeOf(s)))
      on.ink([line], 14, PAPER)
      on.ink([line], isAttacking ? 9 : 4, isAttacking ? RED : DARK)
    }
    if (open > 0.9 && !s.isStapled && !isTorn(s) && flip === 0) {
      drawCorner(on, s, slot)
    }
    if (turnOf(s) === slot) drawTurn(on, s, slot)
    if (flip <= 0) continue
    const at = spot.x - HALF + ((s.time * 23) % (HALF * 2))
    putTool(on, style, [at, spot.y + wave(s.time, 1) * 34], 1.1)
    if (flip > 6) {
      const word: Point = [spot.x - s.side * (HALF + 40), spot.y]
      on.put("rip", ...word, { size: 0.4, alpha: part(flip, 6, 6) })
    }
  }
  if (isTorn(s)) {
    if (s.mood === "rip" && s.t < 50) {
      const size = 0.85 + Math.max(0, 8 - s.t) * 0.05
      on.put("rip", x - s.side * 420, 230 + shake(s.t, 3), { size })
      for (const i of range(6)) {
        const far = (i - 2.5) * (30 + s.t * 7)
        const y = 330 - s.t * 9 + s.t * s.t * 0.28
        on.put("staple", x + far, y, { turn: s.t * 0.2 * (i % 2 ? 1 : -1) })
      }
    } else if (s.mood === "rip") {
      scribble(on, s, [x - s.side * 130, 380], 34)
    }
    return
  }
  drawStaples(on, s)
  if (s.mood === "intro" && s.t > INTRO.lands - 4 && s.t < INTRO.opens + 34) {
    const up = Math.max(0, s.t - INTRO.opens) * 9
    scribble(on, s, [x, low - 60 - up], 26)
  }
  const isShut =
    s.mood === "fold" && s.t > FOLD.down - 4 && s.t < FOLD.down + FOLD.flat
  if (isShut) {
    rays(on, [x, low - 36], [226, 262], 18, s.time, 0.42)
    scribble(on, s, [x, low - 58], 24)
  }
  if (s.mood === "strain") {
    const size = 0.6 + 0.4 * part(s.t, 0, 60)
    on.put("strain", x - s.side * 390, 240, { size, turn: shake(s.t, 0.04) })
  }
  if (s.mood === "whole") {
    rays(on, [x, 300], [330, 392], 14, s.time)
    const size = 1.05 + wave(s.time, 5) * 0.07
    on.put("tada", x - s.side * 400, 190, { size })
  }
}

// ---- The big paper

const columnOf = (slot: number): Point => [
  slot === 0 ? LEFT : slot * COLUMN_WIDE,
  slot === 2 ? RIGHT : (slot + 1) * COLUMN_WIDE,
]
/** From where to where the paper is lifted, if it is. */
const liftedOf = (s: Fold): Point | null => {
  if (s.mood !== "slap" || flapAngle(s) < 0.02) return null
  const { at, way } = CREASES[s.crease]
  return way > 0 ? [LEFT, at] : [at, RIGHT]
}
const NAMES = {
  anime: "animeName",
  abstract: "abstractName",
  real: "realName",
  weird: "weirdName",
} as const

const drawDesk = (on: On, s: Fold) => {
  // While a column is turned over, there is nothing but paper behind it.
  on.cuts([plain(box(LEFT, TOP, RIGHT, DEEP), BACK)])
  const lifted = liftedOf(s)
  if (!lifted) return
  for (const i of range(4)) {
    // Every other one is turned around, for them to fit together.
    const x = LEFT + 320 + i * 640
    const wide = i % 2 ? -1.002 : 1.002
    on.put("desk", x, GROUND_Y - 600, { wide })
    on.put("desk", x, GROUND_Y - 1200, { wide })
  }
}

const drawFlap = (on: On, s: Fold) => {
  const { at, way, wide } = CREASES[s.crease]
  const angle = flapAngle(s)
  const k = part(s.t, 0, SLAP.tell)
  if (s.t < SLAP.tell) warn(on, [at, at + way * wide], 14, k, GROUND_Y, 0.8)
  if (Math.cos(angle) < 0) {
    const far = at - way * wide * Math.cos(angle)
    const rise = Math.sin(angle) * 90
    const points: Point[] = [
      [at, -40],
      [far, -40 - rise],
      [far, GROUND_Y + rise * 0.55],
      [at, GROUND_Y],
    ]
    const shade: Point[] = [
      [at, -40],
      [mix(at, far, 0.18), -40 - rise * 0.18],
      [mix(at, far, 0.18), GROUND_Y + rise * 0.1],
      [at, GROUND_Y],
    ]
    on.cuts([
      { points, color: BACK, lift: 12, isPlain: true },
      plain(shade, "#8b7a55", 0.28),
    ])
    const rules = range(12).map((i): Point[] => {
      const y = 30 + i * 48
      const by = ((y / GROUND_Y) * 1.55 - 1) * rise
      return [
        [at, y],
        [far, y + by],
      ]
    })
    on.ink(rules, 3, RULE)
    const isDown = isFlapDown(s)
    on.ink([closed(points)], isDown ? 14 : 5, isDown ? RED : DARK)
    if (isDown) {
      const jitter = shake(s.time, 0.03)
      on.put("fwap", at + (way * wide) / 2, 270, { size: 1.05, turn: jitter })
    }
  }
  const crease: Point[] = [
    [at, TOP],
    [at, GROUND_Y],
  ]
  on.ink([crease], 8, DARK)
  if (!isMad(s) || s.t >= SLAP.tell + SLAP.go) return
  // The bit that stays safe, if a column strikes too.
  for (const { slot } of s.attacks) {
    const isThird = wide < 500
    const from = isThird
      ? (2 - slot) * COLUMN_WIDE
      : at - way * (PAGE_WIDTH / 2 - COLUMN_WIDE)
    safeLine(on, from, isThird ? from + COLUMN_WIDE : at)
  }
}

const drawBig = (on: On, s: Fold) => {
  const lifted = liftedOf(s)
  const lines = [1, 2]
    .map((i) => i * COLUMN_WIDE)
    .filter((x) => !lifted || x <= lifted[0] || x >= lifted[1])
    .map((x): Point[] => [
      [x, TOP],
      [x, DEEP],
    ])
  on.ink(lines, 15, PAPER)
  on.ink(lines, 5, DARK)
  for (const slot of SLOTS) {
    const { style, flip, wear } = s.strips[slot]
    const x = (slot + 0.5) * COLUMN_WIDE
    const isDrawn = s.mood !== "spin" || s.t > SPIN.locks[slot]
    if (isDrawn && s.mood !== "end" && flip === 0) {
      if (style === "real") {
        on.cuts([
          { points: box(x - 74, 640, x + 74, 688), color: PAPER, lift: 3 },
        ])
      }
      on.put(NAMES[style], x, 664, { size: 0.58 })
    }
    if (flip > 0 || !isDrawn) {
      const at: Point = [
        x - 150 + ((s.time * 31) % 300),
        260 + wave(s.time, 1) * 90,
      ]
      putTool(on, style, at, 1.5)
      if (flip > 6)
        on.put("rip", x, 130, { size: 0.6, alpha: part(flip, 6, 6) })
    }
    const isUp = lifted && x > lifted[0] && x < lifted[1]
    if (wear <= 2 || isUp) continue
    const count = Math.floor((wear / TEAR.big) * 8) + 1
    const crack = range(count).map((n): Point => [
      x + (n % 2 ? 22 : -18),
      400 - n * 42,
    ])
    on.ink([crack], 14, DARK)
    on.ink([crack], 7, PAPER)
  }
  if (s.mood === "slap") drawFlap(on, s)
}

/** The big one comes down over everything, off a roll. */
const drawGrow = (on: On, s: Fold) => {
  const y = mix(-40, GROUND_Y, smooth(part(s.t, 30, GROW - 34)))
  on.cuts([plain(box(LEFT, TOP, RIGHT, y), PAPER)])
  const rules = range(Math.max(0, Math.floor((y - 20) / 48))).map(
    (i): Point[] => [
      [LEFT, 30 + i * 48],
      [RIGHT, 30 + i * 48],
    ],
  )
  on.ink(rules, 3, RULE, 0.7)
  on.cuts([
    { points: box(LEFT, y - 26, RIGHT, y + 26), color: BACK, lift: 12 },
    plain(box(LEFT, y - 20, RIGHT, y - 8), "#ffffff", 0.7),
    plain(box(LEFT, y + 10, RIGHT, y + 26), "#8b7a55", 0.35),
  ])
  const edges: Point[][] = [-26, 26].map((by) => [
    [LEFT, y + by],
    [RIGHT, y + by],
  ])
  on.ink(edges, 5, DARK)
}

// ---- How it ends

/** In half, and in half, and in half. */
const drawPacket = (on: On, s: Fold) => {
  const { t } = s
  const k = END.folds.map((at) => smooth(part(t, at, END.fold)))
  const wide = mix(mix(PAGE_WIDTH, 640, k[0]), 300, k[2])
  const high = mix(mix(GROUND_Y, 290, k[1]), 130, k[3])
  const done = END.folds.filter((at) => t >= at + END.fold).length
  const style = STYLES[done % 4]
  const [l, r] = [(PAGE_WIDTH - wide) / 2, (PAGE_WIDTH + wide) / 2]
  const top = GROUND_Y - high
  const jitter = t > 178 ? shake(t, 0.1) : 0
  on.cuts([
    { points: box(l, top, r, GROUND_Y), color: PAPER, lift: 12, isPlain: true },
    plain(box(l + 12, top + 12, r - 12, GROUND_Y - 12), PAGE[style]),
  ])
  const size = (HEAD[style] * Math.min(wide, high)) / 200
  const middle: Point = [PAGE_WIDTH / 2, GROUND_Y - high / 2]
  putPart(on, style, "head", middle, size, jitter)
  const edges = range(done).map((i): Point[] => [
    [l + 6, GROUND_Y - 6 - i * 7],
    [r - 6, GROUND_Y - 6 - i * 7],
  ])
  edges.forEach((line, i) => on.ink([line], 5, INK[STYLES[i % 4]]))
  on.ink([closed(box(l, top, r, GROUND_Y))], 5, DARK)
  // What is folded over just now.
  const now = END.folds.findIndex((at) => t >= at && t < at + END.fold)
  if (now >= 0) {
    const by = Math.sin(k[now] * Math.PI) * 60
    const over = 0.5 + k[now] * 0.5
    const points: Point[] =
      now % 2
        ? [
            [l, top],
            [r, top],
            [r + by, top + high * 0.5 * over],
            [l - by, top + high * 0.5 * over],
          ]
        : [
            [r, top],
            [r - wide * 0.5 * over, top - by],
            [r - wide * 0.5 * over, GROUND_Y + by * 0.4],
            [r, GROUND_Y],
          ]
    on.cuts([{ points, color: BACK, lift: 10, isPlain: true }])
    on.ink([closed(points)], 5, DARK)
  }
  const last = END.folds[done - 1]
  if (done > 0 && t < last + END.fold + 12) {
    on.put("fwap", PAGE_WIDTH / 2, top - 64, { size: 0.85 - done * 0.12 })
  }
}

/** What is left is a paper plane, with ears. */
const drawPlane = (on: On, s: Fold) => {
  const t = s.t - END.plane
  const go = part(t, 0, END.steps - END.plane - 8)
  const far = go * go * 1.15
  const loop = part(go, 0.25, 0.4) * Math.PI * 2
  const x = PAGE_WIDTH / 2 + far * 860 + Math.sin(loop) * 130
  const y = 480 - far * 330 - (1 - Math.cos(loop)) * 95
  const turn = -0.25 - (go < 0.65 ? loop : 0)
  const size = 1.35 + 0.5 * Math.max(0, 1 - t / 12)
  const at = (points: readonly Point[]) =>
    place(
      { x, y, turn },
      points.map(([px, py]): Point => [px * size, py * size]),
    )
  const [[tx, ty]] = at([[-108, -26]])
  putPart(on, "weird", "tail", [tx, ty], 0.5, turn - 1.1 + shake(s.time, 0.1))
  const wing: Point[] = [
    [120, 0],
    [-100, -62],
    [-66, 0],
  ]
  const under: Point[] = [
    [120, 0],
    [-66, 0],
    [-84, 46],
  ]
  // One stripe of each of them.
  const stripes = STYLES.map((style, i): Cut => {
    const [a, b] = [i * 0.17 + 0.16, i * 0.17 + 0.27]
    const on120 = (k: number, low: number): Point => [
      mix(120, -100 + low * 34, k),
      mix(0, -62 + low * 62, k),
    ]
    return plain(
      at([on120(a, 0), on120(b, 0), on120(b, 1), on120(a, 1)]),
      INK[style],
    )
  })
  const ear = (by: number): Point[] => [
    [by + 14, -24 + by * -0.02],
    [by + 2, -62],
    [by - 20, -32],
  ]
  on.cuts([
    { points: at(ear(22)), color: ORANGE, lift: 3 },
    { points: at(under), color: "#cfc3a4", lift: 8, isPlain: true },
    { points: at(wing), color: PAPER, lift: 4, isPlain: true },
    ...stripes,
    { points: at(ear(40)), color: YELLOW, lift: 3 },
    {
      points: at(ear(40).map(([a, b]) => [a * 0.6 + 14, b * 0.6 - 14])),
      color: CREAM,
      lift: 0,
    },
  ])
  on.ink([closed(at(wing)), closed(at(under))], 5, DARK)
  const [[ex, ey]] = at([[78, -8]])
  on.put("peeper", ex, ey, { size: 0.42, turn })
}

const drawEnd = (on: On, s: Fold) => {
  if (s.t < END.folds[0]) {
    STYLES.forEach((style, i) => {
      const at: Point = [
        200 + i * 290 + shake(s.time + i * 2, 70),
        330 + shake(s.time * 0.7 + i, 90),
      ]
      putTool(on, style, at, 1.9, shake(s.time + i, 0.7))
    })
    const size = 0.9 + s.t / 80
    on.put("what", PAGE_WIDTH / 2, 420, { size, turn: shake(s.time, 0.06) })
    return
  }
  if (s.t < END.plane) drawPacket(on, s)
  else drawPlane(on, s)
}

// ---- All of it

/** Whether what is between two states is somewhere between them. */
const isAlong = (before: Fold, now: Fold) =>
  before.mood === now.mood &&
  before.side === now.side &&
  before.t <= now.t &&
  before.attacks.length === now.attacks.length &&
  before.attacks.every(({ t }, i) => t + 1 === now.attacks[i].t) &&
  before.strips.every(({ flip }, i) => flip >= now.strips[i].flip)

export const createFoldArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const [own, shared] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    loadPage(),
  ])
  const pieces = { ...shared.pieces, ...cut<keyof typeof places>(own, places) }
  const stageOf = (): On => createStage(pieces, shared.paper)
  const view = new Container()
  /** What is on one strip or column, and only there. */
  const layerIn = (parent: Container) => {
    const stage = stageOf()
    const holes = new Graphics()
    /** Around it, but only once each of them lies for itself. */
    const rim = stageOf()
    const layer = new Container()
    layer.addChild(stage.view, holes, rim.view)
    stage.view.mask = holes
    parent.addChild(layer)
    return { stage, holes, rim, layer }
  }
  const under = stageOf()
  view.addChild(under.view)
  // The head lies on top of the others.
  const layers = SLOTS.map(() => layerIn(view)).toReversed()
  /** The part of the big paper that folds over, with what is on it. */
  const flap = new Container()
  const flaps = range(3).map(() => layerIn(flap))
  const top = stageOf()
  view.addChild(flap, top.view)
  type Layer = (typeof layers)[number]

  const showStrip = (
    { stage, holes, rim, layer }: Layer,
    s: Fold,
    slot: number,
  ) => {
    // Nobody has drawn on it yet.
    layer.visible = s.mood !== "intro" || s.t >= INTRO.opens
    if (!layer.visible) return
    const [x, y] = middleOf(s, slot)
    const spot = spotOf(s, slot)
    layer.pivot.set(x, y)
    layer.position.set(spot.x, spot.y)
    layer.scale.set(spot.wide, spot.high)
    layer.skew.set(spot.lean, 0)
    layer.rotation = spot.turn
    holes.clear()
    const shape = place({ x, y, turn: 0 }, shapeOf(s))
    holes.poly(shape.flat()).fill("#ffffff")
    rim.begin()
    if (isTorn(s)) {
      rim.ink([closed(shape)], 14, PAPER)
      rim.ink([closed(shape)], 5, DARK)
    }
    rim.end()
    const style = styleOf(s, slot)
    stage.begin()
    drawPage(stage, style, { clock: s.time, look: s.side > 0 ? 300 : 980 }, x)
    if (!isAway(s, slot) || s.strips[slot].flip > 0) {
      drawOnStrip(stage, style, slot, [x, y], s.side < 0, s.time)
    }
    stage.end()
  }
  const showColumn = (
    { stage, holes, rim, layer }: Layer,
    s: Fold,
    slot: number,
    shapes: readonly Point[][],
  ) => {
    const seen = shapes.filter(([a, b]) => b[0] - a[0] > 1)
    layer.visible = seen.length > 0
    if (!layer.visible) return
    const x = (slot + 0.5) * COLUMN_WIDE
    const isLoose = s.mood === "end" || isMad(s) || isSoft(s, slot)
    const jitter = isLoose ? shake(s.time + slot, 3) : 0
    layer.pivot.set(x, 0)
    layer.position.set(x, 0)
    layer.scale.set(turnedOf(s.strips[slot].flip), 1)
    layer.skew.set(0, 0)
    layer.rotation = 0
    rim.begin()
    rim.end()
    holes.clear()
    for (const shape of seen) holes.poly(shape.flat()).fill("#ffffff")
    const style = styleOf(s, slot)
    stage.begin()
    drawPage(stage, style, { clock: s.time, look: PAGE_WIDTH / 2 }, x)
    drawGround(stage, style, s.time)
    stage.view.x = jitter
    drawOnColumn(stage, style, slot, s.time)
    stage.end()
  }
  const showBig = (s: Fold) => {
    const lifted = liftedOf(s)
    const angle = flapAngle(s)
    flap.visible = lifted !== null && Math.cos(angle) > 0
    if (flap.visible) {
      const { at } = CREASES[s.crease]
      flap.pivot.set(at, 0)
      flap.position.set(at, 0)
      flap.scale.set(Math.cos(angle), 1)
      const light = Math.round(255 - Math.sin(angle) * 70)
      flap.tint = (light << 16) | (light << 8) | light
    }
    for (const slot of range(3)) {
      const [a, b] = columnOf(slot)
      if (!lifted) {
        showColumn(layers[slot], s, slot, [box(a, TOP, b, DEEP)])
        continue
      }
      const [from, to] = [Math.max(a, lifted[0]), Math.min(b, lifted[1])]
      const hasUp = to > from
      const kept =
        lifted[0] === LEFT
          ? [Math.max(a, lifted[1]), b]
          : [a, Math.min(b, lifted[0])]
      showColumn(layers[slot], s, slot, [
        box(a, GROUND_Y, b, DEEP),
        box(kept[0], TOP, kept[1], GROUND_Y),
      ])
      if (!flap.visible) continue
      const up = hasUp ? [box(from, TOP, to, GROUND_Y)] : []
      showColumn(flaps[slot], s, slot, up)
    }
  }

  return {
    view,
    textures: [own],
    show(before: Fold | null, now: Fold | null, alpha: number) {
      view.visible = now !== null
      if (!now) return
      const s = before && isAlong(before, now) ? blend(before, now, alpha) : now
      const isOver = s.mood === "end" && s.t >= END.folds[0]
      flap.visible = false
      under.begin()
      if (s.isBig && !isOver) drawDesk(under, s)
      if (!s.isBig) drawUnder(under, s)
      under.end()
      if (isOver) for (const { layer } of layers) layer.visible = false
      else if (s.isBig) showBig(s)
      else layers.forEach((layer, slot) => showStrip(layer, s, slot))
      top.begin()
      if (s.mood === "end") drawEnd(top, s)
      else {
        if (s.isBig) drawBig(top, s)
        else drawSheet(top, s)
        if (s.mood === "grow") drawGrow(top, s)
        for (const a of s.attacks) {
          if (a.t >= 0) DRAWS[moveOf(a).name](top, a, s.time)
        }
      }
      top.end()
    },
  }
}
