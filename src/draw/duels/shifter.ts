import { Assets, type Texture } from "pixi.js"
import paperSheet from "@/assets/duels/paper.webp"
import places from "@/assets/duels/shifter.json"
import sheet from "@/assets/duels/shifter.webp"
import { mix, smooth } from "@/src/sim/builder"
import {
  BAR,
  barEnds,
  barGaps,
  barPoint,
  BODY,
  clamp,
  columnWidth,
  columnX,
  comesDown,
  crayonDone,
  END_STEPS,
  HEAD,
  homeOf,
  isDizzy,
  JOIN,
  LOW_HOLE,
  OW,
  PARTS,
  REEL,
  RING,
  ringAngle,
  ringPoint,
  rows,
  snap,
  STAMP,
  stampY,
  TIGER,
  WALL,
  type Bar,
  type Color,
  type Pose,
  type Ring,
  type Shifter,
  type Stamp,
  type Wall,
} from "@/src/sim/shifter"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { blend } from "./blend"
import {
  BLACK,
  BLUE,
  box,
  dashed,
  disc,
  ORANGE,
  RED,
  TEAL,
  tooth,
  YELLOW,
} from "./cuts"
import { range } from "./shapes"
import { createStage, cut, type Cut, type Point, type Stage } from "./stage"

type On = Stage<keyof typeof places>

/** What Waldo colors with. */
const WAX = "#a05cc8"
const DARK_WAX = "#7d3ea6"
const PAINT: Readonly<Record<Color, string>> = {
  orange: ORANGE,
  yellow: YELLOW,
  blue: BLUE,
}
const PALE = 0.6
/** It comes as small as the one before it, and goes as small as the next. */
const SMALL = 0.56
const GROWS = 26

/** Where it is safe to stand. */
const safe = (from: number, to: number, color = TEAL): Cut => ({
  points: box(
    Math.min(from, to),
    GROUND_Y + 4,
    Math.max(from, to),
    GROUND_Y + 17,
  ),
  color,
  lift: 3,
})

/**
 * Waldo's crayon, all over the hole and past its edges. `at` gives a point of the hole from
 * 0 to 1 both ways. `drawn` is how far he is.
 */
const scribble = (
  on: On,
  at: (u: number, v: number) => Point,
  wear: number,
  lines: number,
  time: number,
  drawn = 1,
) => {
  if (drawn <= 0) return
  const boil = Math.floor(time / 7.5)
  const shaky = (u: number, v: number, i: number): Point => {
    const [x, y] = at(u, v)
    return [
      x + Math.sin(i * 12.9 + boil) * 2.4,
      y + Math.cos(i * 7.7 + boil) * 2.4,
    ]
  }
  const some = (points: Point[]) =>
    points.slice(0, Math.max(2, Math.ceil(points.length * drawn)))
  const zig = some(
    range(lines * 2 + 1).map((i) =>
      shaky(
        i / (lines * 2),
        i % 2 ? 1.04 - ((i * 7) % 5) * 0.03 : -0.04 + ((i * 3) % 5) * 0.03,
        i,
      ),
    ),
  )
  const zag = some(
    range(lines + 1).map((i) =>
      shaky(i % 2 ? 0.96 * drawn : 0.04, i / lines, i + 40),
    ),
  )
  const points = [at(0, 0), at(drawn, 0), at(drawn, 1), at(0, 1)]
  const alpha = 0.2 + 0.25 * wear
  on.cuts([{ points, color: WAX, alpha, lift: 0 }])
  on.ink([zag], 4 + 3 * wear, DARK_WAX, 0.8)
  on.ink([zig], 6 + 7 * wear, WAX, 0.95)
  // Where the wax is thin.
  on.ink([zig.map(([x, y]): Point => [x - 1.5, y - 2])], 2, "#cfa3ea", 0.6)
  if (drawn < 1) {
    const [x, y] = zig.at(-1)!
    on.put("crayon", x, y)
  }
}

/** A block that is cut out of the tiger, with stripes that come in from both sides. */
const fur = (
  [left, top, right, bottom]: readonly [number, number, number, number],
  color: Color,
  alpha: number,
): Cut[] => {
  const wide = right - left
  const count = Math.max(1, Math.round((bottom - top) / 34))
  const high = (bottom - top) / count
  const from = { x: left, y: top, turn: 0 }
  const isWhole = alpha === 1
  return [
    {
      points: box(left, top, right, bottom),
      color: PAINT[color],
      alpha,
      from,
      lift: 8,
    },
    // Its side is in the shade, as it is as thick as a wall.
    ...(isWhole
      ? [
          {
            points: box(right - wide * 0.14, top, right, bottom),
            color: BLACK,
            alpha: 0.2,
            lift: 0,
          },
        ]
      : []),
    ...range(count).map((i): Cut => {
      const y = top + (i + 0.5) * high
      const isLeft = i % 2 === 0
      const root = isLeft ? left : right
      const tip = isLeft ? left + wide * 0.62 : right - wide * 0.62
      const points: Point[] = [
        [root, y - high * 0.28],
        [tip, y],
        [root, y + high * 0.28],
      ]
      const ink = color === "blue" ? YELLOW : BLACK
      return { points, color: ink, alpha, lift: isWhole ? 2 : 0 }
    }),
  ]
}

const drawWall = (on: On, wall: Wall, time: number) => {
  const isBuilding = wall.stage === "build"
  if (wall.stage === "gone" || (isBuilding && wall.at < 0)) return
  const grown = isBuilding ? snap(wall.at / 26) : 1
  const settled = wall.stage === "go"
  // It leans back before it goes, and is loose while it turns.
  const lean = isBuilding
    ? smooth(clamp((wall.at - wall.builds + 28) / 20, 0, 1))
    : 0
  const spin = wall.stage === "turn" ? 1 - smooth(clamp(wall.at / 24, 0, 1)) : 0
  const back = Math.sin(wall.at * 1.9) * 4 - wall.dir * 14 * lean
  const x = wall.x + (lean > 0 ? back : 0)
  const half = WALL.half * (1 - spin * 0.5)
  const drawn = isBuilding ? clamp((wall.at - 26) / (crayonDone - 26), 0, 1) : 1
  if (settled) {
    on.ink(
      [80, 210, 340].map((high, i): Point[] => [
        [x - wall.dir * (WALL.half + 24), GROUND_Y - high],
        [x - wall.dir * (WALL.half + 70 + i * 22), GROUND_Y - high],
      ]),
      6,
      BLACK,
      0.5,
    )
  }
  rows(wall).forEach(({ kind, from, to, color }, i) => {
    const middle = (from + to) / 2
    const off = spin * (200 - middle) * 1.6
    const tall = ((to - from) / 2) * grown * (1 - spin * 0.4)
    const y = GROUND_Y - middle - off
    const left = x - half + spin * Math.sin(i * 3) * 90
    if (kind === "plug") {
      const isLow = to <= LOW_HOLE
      const wear = wall.plugs![isLow ? 0 : 1] / WALL.plug
      const at = (u: number, v: number): Point => [
        left + v * half * 2,
        y - tall + u * tall * 2,
      ]
      scribble(on, at, wear, isLow ? 3 : 7, time, drawn)
      return
    }
    // On its own legs, if it stands on them.
    const foot = from === 0 ? 40 * grown : 0
    const place = [left, y - tall, left + half * 2, y + tall - foot] as const
    on.cuts(fur(place, color, settled ? 1 : PALE))
  })
}

const drawBar = (on: On, bar: Bar, time: number) => {
  const isBuilding = bar.stage === "build"
  const grown = isBuilding ? snap(bar.at / 30) : 1
  const dizzy = isDizzy(bar)
  const alpha = isBuilding ? PALE : dizzy ? 0.45 : 1
  const gaps = barGaps(bar)
  const half = bar.wide
  const at = (along: number, across: number): Point => {
    const { x, y } = barPoint(bar, along * grown, across)
    return [x, y]
  }
  const [foot, sheetAt] = [at(0, 0), at(1, 0)]
  const from = {
    x: foot[0],
    y: foot[1],
    turn: Math.atan2(sheetAt[1] - foot[1], sheetAt[0] - foot[0]),
  }
  const B = BAR.half
  const lift = alpha === 1 ? 6 : 0
  on.cuts(
    barEnds(bar).flatMap(([a, b], i): Cut[] => {
      const slab = (start: number, end: number): Point[] => [
        at(start, -B),
        at(end, -B),
        at(end, B),
        at(start, B),
      ]
      const color = i % 2 ? YELLOW : ORANGE
      const isEnd = b >= BAR.long - 1
      return [
        { points: slab(a, b), color, alpha, from, lift },
        // Both ends are another color, and so is each side of the gap.
        ...(alpha === 1
          ? [
              a > 1 ? slab(a, a + 9) : slab(a, a + 16),
              isEnd ? slab(b - 16, b) : slab(b - 9, b),
            ].map((points): Cut => ({ points, color: BLUE, lift: 0 }))
          : []),
        ...range(Math.max(0, Math.ceil((b - 14 - a - 24) / 34))).map(
          (n): Cut => {
            const s = a + 24 + n * 34
            return {
              points: [at(s, -B), at(s + 15, -B), at(s + 6, B * 0.55)],
              color: BLACK,
              alpha,
              lift: 0,
            }
          },
        ),
      ]
    }),
  )
  const drawn = isBuilding ? clamp((bar.at - 6) / BAR.scribble, 0, 1) : 1
  gaps.forEach((gap, i) => {
    const near = bar.x + bar.dir * (gap - half + 12)
    const far = bar.x + bar.dir * (gap + half - 12)
    if (bar.plugs) {
      const left = bar.plugs[i]
      // Shot open: there it is safe. Still full of crayon: there it could be.
      if (!dizzy) on.cuts([safe(near, far, left > 0 ? WAX : TEAL)])
      if (left <= 0) return
      const hole = (u: number, v: number) =>
        at(gap - half + u * half * 2, (v * 2 - 1) * B)
      scribble(on, hole, left / BAR.plug, 5, time, drawn)
      return
    }
    // The first time with how the gap comes down, as in a geometry lesson.
    if (!bar.guide || !["build", "lean", "fall"].includes(bar.stage)) return
    const way = range(13).map((n): Point => {
      const turn = (n / 12) * (Math.PI / 2)
      return [
        bar.x + bar.dir * Math.sin(turn) * gap,
        GROUND_Y - B - Math.cos(turn) * gap,
      ]
    })
    on.cuts([...dashed(way, TEAL, 7), safe(near, far)])
  })
  if (bar.stage === "lie" && bar.at < 12) {
    const rings = [60, 300, 560].map((far) =>
      disc(bar.x + bar.dir * far, GROUND_Y - 6, 14 + bar.at * 3),
    )
    const closed = rings.map((ring) => [...ring, ring[0]])
    on.ink(closed, 5, BLACK, 1 - bar.at / 12)
  }
}

/** Where a hole of the ring comes down on the page. `at` is the hole's place in the ring. */
const landings = (ring: Ring, at: number) =>
  [-2, -1, 0, 1, 2]
    .map((k) => RING.hub * (Math.PI / 2 - ring.spin - at + k * Math.PI * 2))
    .filter((x) => x > PAGE_WIDTH - RING.edge - 60 && x < RING.edge + 60)

const drawRing = (on: On, ring: Ring, time: number) => {
  const isBuilding = ring.stage === "build"
  const isWinding = ring.stage === "wind"
  const turn = ringAngle(ring)
  const grown = isBuilding ? snap(ring.at / 28) : 1
  const alpha = isBuilding || isWinding ? PALE : 1
  const x = ring.x + (isWinding ? Math.sin(ring.at * 2) * 3 : 0)
  const point = (angle: number, r: number): Point => {
    const at = ringPoint({ ...ring, x }, angle + turn, r * grown)
    return [at.x, Math.min(GROUND_Y + 2, at.y)]
  }
  const { plugs } = ring
  const open = plugs ? RING.plugOpen : RING.open
  const arcs = plugs
    ? [
        [open, Math.PI - open],
        [Math.PI + open, Math.PI * 2 - open],
      ]
    : [[open, Math.PI * 2 - open]]
  // Stand here: there the hole comes down, on the way there and on the way back.
  const holes = [0, Math.PI].filter((_, i) => (plugs ? plugs[i] <= 0 : i === 0))
  on.cuts(
    holes
      .flatMap((hole) => landings(ring, hole))
      .flatMap((middle): Cut[] => [
        safe(middle - 92, middle + 92),
        ...[-92, 92].map((side): Cut => ({
          points: box(
            middle + side - 4,
            GROUND_Y - 46,
            middle + side + 4,
            GROUND_Y + 4,
          ),
          color: TEAL,
          alpha: 0.8,
          lift: 2,
        })),
      ]),
  )
  const [IN, OUT] = [RING.radius - RING.half, RING.radius + RING.half]
  const pieces = 16
  const colors = [ORANGE, BLACK, YELLOW, BLACK]
  on.cuts(
    arcs.flatMap(([from, to]) =>
      range(pieces).map((i): Cut => {
        const a = mix(from, to, i / pieces)
        const b = mix(from, to, (i + 1) / pieces)
        const angles = [a, (a + b) / 2, b]
        return {
          points: [
            ...angles.map((angle) => point(angle, OUT)),
            ...angles.toReversed().map((angle) => point(angle, IN)),
          ],
          color: colors[i % 4],
          alpha,
          lift: alpha === 1 ? 4 : 0,
        }
      }),
    ),
  )
  // Both ends of each hole stand out.
  on.cuts(
    arcs.flat().flatMap((angle): Cut[] => {
      const [ex, ey] = point(angle, RING.radius)
      return [
        { points: disc(ex, ey, 22), color: BLACK, alpha, lift: 3 },
        { points: disc(ex, ey, 18), color: TEAL, alpha, lift: 0 },
      ]
    }),
  )
  const drawn = isBuilding ? clamp((ring.at - 8) / 28, 0, 1) : 1
  plugs?.forEach((left, i) => {
    if (left <= 0) return
    const along = (part: number) => i * Math.PI - open + part * open * 2
    // In short bits, so that it goes round with the ring.
    for (const n of range(Math.ceil(6 * drawn))) {
      const bit = (u: number, v: number) =>
        point(along((n + u) / 6), RING.radius + (v * 2 - 1) * (RING.half + 4))
      scribble(on, bit, left / RING.plug, 3, time + n * 30)
    }
    if (drawn < 1) on.put("crayon", ...point(along(drawn), RING.radius))
  })
}

const PAWS = [
  [ORANGE, BLACK],
  [YELLOW, BLACK],
  [RED, BLACK],
  [ORANGE, BLACK],
  [YELLOW, BLACK],
  [BLUE, YELLOW],
  [ORANGE, BLACK],
] as const
const drawStamp = (on: On, stamp: Stamp, time: number) => {
  stamp.order.forEach((piece, i) => {
    const crayon = stamp.plugs?.[i] ?? -1
    const middle = columnX(i)
    if (crayon === 0) {
      if (stamp.stage === "warn") on.cuts([safe(middle - 70, middle + 70)])
      return
    }
    const down = comesDown(stamp, i)
    const warned = stamp.stage === "warn" && down
    const x = middle + (warned ? Math.sin(stamp.at * 2.1) * 5 : 0)
    const y = stampY(stamp, i)
    const half = columnWidth / 2 - 6
    const tall = STAMP.tall / 2
    if (warned && crayon <= 0) {
      const sure = 0.35 + 0.5 * smooth(clamp(stamp.at / 30, 0, 1))
      const mark = box(
        middle - half,
        GROUND_Y + 4,
        middle + half,
        GROUND_Y + 18,
      )
      on.cuts([{ points: mark, color: RED, alpha: sure, lift: 0 }])
    }
    if (crayon > 0) {
      // These are made of nothing but crayon.
      const isNew = stamp.stage === "warn"
      const drawn = isNew
        ? clamp(stamp.at / 24, 0, 1)
        : stamp.stage === "build"
          ? 0
          : 1
      const string: Point[] = [
        [x, -20],
        [x + Math.sin(time / 9 + i) * 3, y / 2],
        [x, y - tall],
      ]
      on.ink([string], 14, WAX, 0.95)
      const at = (u: number, v: number): Point => [
        x - half + u * half * 2,
        y - tall + v * tall * 2,
      ]
      scribble(on, at, crayon / STAMP.plug, 7, time, drawn)
      return
    }
    const lands = stamp.stage === "hold" && down
    const squash = lands ? 1 + 0.12 * Math.max(0, 1 - stamp.at / 8) : 1
    const wide = half * squash
    const [color, ink] = PAWS[i]
    const from = { x, y, turn: 0 }
    const top = y - tall / squash
    const leg: Cut[] = [
      { points: box(x - 34, -30, x + 34, y - tall + 20), color, from, lift: 7 },
      {
        points: box(x + 24, -30, x + 34, y - tall + 20),
        color: BLACK,
        alpha: 0.2,
        lift: 0,
      },
      ...range(Math.max(0, Math.floor((y - tall) / 46) + 1)).map((n): Cut => {
        const side = n % 2 ? 34 : -34
        const tip = n % 2 ? -8 : 8
        const high = y - tall - 24 - n * 46
        const points: Point[] = [
          [x + side, high + 12],
          [x + tip, high],
          [x + side, high - 12],
        ]
        return { points, color: ink, lift: 2 }
      }),
    ]
    if (piece === HEAD) {
      on.cuts([...leg, ...fur([x - wide, top, x + wide, y + tall], "blue", 1)])
      return
    }
    // A leg out of the sky, and a foot with claws.
    const paw: Point[] = [
      [x - wide, y + tall],
      [x - wide, y - tall * 0.3],
      [x - wide * 0.7, top],
      [x + wide * 0.7, top],
      [x + wide, y - tall * 0.3],
      [x + wide, y + tall],
    ]
    const pads = [-0.44, 0, 0.44].map((u): Cut => ({
      points: disc(x + u * wide, y - tall * 0.32, 11),
      color: ink,
      lift: 2,
    }))
    on.cuts([
      ...leg,
      { points: paw, color, from, lift: 8 },
      ...pads,
      ...[-0.6, 0, 0.6].flatMap((u) =>
        tooth(x + u * wide, y + tall - 36, 36, 32),
      ),
    ])
  })
}

/** What it is about to do shows in its face, which is the same in everything that it is. */
type Look = "looks" | "grins" | "winces" | "dizzy"
const lookOf = (s: Shifter): Look => {
  if (s.mood === "end") return s.t > JOIN ? "looks" : "dizzy"
  if (s.mood === "reel" || s.ow > 0 || (s.bar && isDizzy(s.bar))) return "dizzy"
  if (s.wince > 0) return "winces"
  const [wall] = s.walls
  const isComing =
    wall?.stage === "go" || (wall?.stage === "build" && wall.at > 28)
  const isUpTo =
    s.bar?.stage === "lean" ||
    s.bar?.stage === "fall" ||
    s.ring?.stage === "wind" ||
    s.stamp?.stage === "warn"
  return isComing || isUpTo ? "grins" : "looks"
}
const drawFace = (
  on: On,
  { x, y, size, turn }: Pose,
  isTurned: boolean,
  look: Look,
  eye: number,
  time: number,
) => {
  const way = isTurned ? -1 : 1
  const at = (px: number, py: number): Point => [
    x + way * size * (px * Math.cos(turn) - py * Math.sin(turn)),
    y + size * (px * Math.sin(turn) + py * Math.cos(turn)),
  ]
  const flat = { size, wide: way, turn: way * turn }
  for (const [i, [ex, ey]] of [
    [-36, 4],
    [78, -4],
  ].entries()) {
    const [cx, cy] = at(ex, ey)
    if (look === "dizzy") on.put("dazed", cx, cy, flat)
    else if (look === "winces") {
      on.put("winced", cx, cy, { ...flat, wide: i ? -way : way })
    } else {
      // It looks at the player.
      const to = [eye - cx, GROUND_Y - 50 - cy]
      const far = Math.hypot(to[0], to[1]) || 1
      const [px, py] = to.map((each) => (each / far) * 17 * size)
      on.put("eyeball", cx, cy, { size })
      on.put(i ? "pupil1" : "pupil0", cx + px, cy + py, { size })
      if (look === "grins") {
        const tilt = i ? -0.33 : 0.33
        const [bx, by] = at(ex, ey - 39)
        on.put("brow", bx, by, { ...flat, turn: way * (turn + tilt) })
      }
    }
  }
  if (look === "grins") on.put("grin", ...at(17, 110), flat)
  // Its red nose: hit it here.
  const beat = 1 + 0.14 * Math.sin(time / 5)
  on.put("nose", ...at(17, 56), { size: size * beat })
  if (look !== "dizzy") return
  for (const i of range(3)) {
    const around = time / 8 + i * 2.1
    const dot = `dot${i}` as "dot0"
    const up = y - 185 * size + Math.sin(around) * 20
    on.put(dot, x + Math.cos(around) * 200 * size, up)
  }
}

/** The parts that have become blocks aren't drawn a second time. */
const isBlock = (s: Shifter, i: number) => {
  if (s.t <= JOIN) return false
  if (s.walls.length > 0) {
    const isTwo = s.walls.length > 1
    if (i === BODY && !isTwo) return true
    const isSecond = isTwo && (PARTS[i] === "tail" || i % 2 === 1) && i !== HEAD
    return s.t > 60 && s.walls[isSecond ? 1 : 0].stage === "gone"
  }
  if (s.stamp) {
    const crayon = s.stamp.plugs?.[s.stamp.order.indexOf(HEAD)] ?? -1
    return i !== HEAD || crayon >= 0
  }
  return i === BODY && (s.bar !== null || s.ring !== null)
}
const lengthOf = ({ done, isHelped }: Shifter) =>
  done === 0 ? TIGER.intro : isHelped ? TIGER.helped : TIGER.first

const sizeOf = ({ mood, done, t }: Shifter) => {
  const part = (from: number) => smooth(clamp((t - from) / GROWS, 0, 1))
  if (mood === "end") return mix(1, SMALL, part(END_STEPS - GROWS))
  return mood === "tiger" && done === 0 ? mix(SMALL, 1, part(0)) : 1
}

const drawAll = (on: On, s: Shifter, time: number) => {
  for (const wall of s.walls) drawWall(on, wall, time)
  if (s.bar) drawBar(on, s.bar, time)
  if (s.ring) drawRing(on, s.ring, time)
  if (s.stamp) drawStamp(on, s.stamp, time)

  const isTiger = s.mood === "tiger"
  const isThing = !["tiger", "reel", "end"].includes(s.mood)
  // It shakes to pieces just before it comes apart.
  const left = isTiger ? lengthOf(s) - s.t : Infinity
  const quake = left < 26 ? (26 - left) * 0.35 : 0
  // Pale while it is only a tiger: nobody should learn that touching a wall is safe.
  const isRight = s.mood === "end" ? s.t > JOIN : s.done === 0
  const alpha = (isThing ? s.t >= JOIN : isRight) ? 1 : PALE
  const size = sizeOf(s)
  const home = homeOf(s.side)
  const isTurned = s.side < 0
  const way = isTurned ? -1 : 1
  for (const i of isThing ? [0, 1, 2, 4, 5, 3, 6] : [0, 1, 2, 3, 4, 5, 6]) {
    if (isBlock(s, i)) continue
    const pose = s.parts[i]
    const part = PARTS[i]
    const isHit = s.flash > 0 && i === HEAD
    const jolt = isHit ? Math.sin(time * 2) * 5 : 0
    const at: Pose = {
      x: mix(home, pose.x, size) + Math.sin(time * 1.7 + i * 2) * quake + jolt,
      y: mix(GROUND_Y, pose.y, size) + Math.cos(time * 2.1 + i) * quake,
      size: pose.size * size * (isHit ? 1.07 : 1),
      turn: pose.turn,
    }
    if (i === HEAD && s.ow > OW - 18) {
      const grows = 1 - (s.ow - OW + 18) / 18
      const wide = 0.9 + grows * 0.5
      on.put("star", at.x, at.y, { size: wide, turn: s.ow / 9 })
    }
    on.put(part, at.x, at.y, {
      size: at.size,
      wide: way,
      turn: way * at.turn,
      alpha: i === HEAD ? 1 : alpha,
    })
    if (i === HEAD) drawFace(on, at, isTurned, lookOf(s), s.eye, time)
  }
  if (s.ow > 0 && s.mood !== "end") {
    const { x, y } = s.parts[HEAD]
    on.put("ow", clamp(x, 120, PAGE_WIDTH - 120), Math.max(150, y - 130), {
      size: 0.72 + (s.ow > OW - 8 ? 0.2 : 0),
      turn: -0.15,
    })
  }
  if (s.mood === "reel") {
    // Waldo gets out his crayon.
    const drawn = clamp((s.t - 26) / (REEL - 46), 0, 1)
    const at = (u: number, v: number): Point => [
      home - 190 + u * 380,
      GROUND_Y - 170 + v * 165,
    ]
    scribble(on, at, 0.7, 14, time, Math.min(drawn, 0.99))
  }
  for (const { x, y, at } of s.bursts) {
    const crumbs = range(9).map((i): Point[] => {
      const angle = i * 0.7 + x
      const far = at * (4 + (i % 3) * 2)
      const px = x + Math.cos(angle) * far
      const py = y + Math.sin(angle) * far + at * at * 0.16
      const spin = angle * 3 + at / 4
      return [
        [px, py],
        [px + Math.cos(spin) * 24, py + Math.sin(spin) * 24],
      ]
    })
    on.ink(crumbs, 10, WAX, clamp(1 - at / 36, 0, 1))
  }
}

/** Only while nothing has turned into something else is there anything in between. */
const stageOf = ({ mood, walls, bar, ring, stamp }: Shifter) =>
  [
    mood,
    ...walls.map(({ stage }) => stage),
    bar?.stage,
    ring?.stage,
    stamp?.stage,
    stamp?.round,
  ].join()

/** Morgan's other tiger. All of it is put where the arena begins. */
export const createShifterArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const [all, paper] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    Assets.load<Texture>({ src: paperSheet, data }),
  ])
  paper.source.addressMode = "repeat"
  const stage = createStage(cut<keyof typeof places>(all, places), paper)

  return {
    view: stage.view,
    textures: [all],
    show(
      before: Shifter | null,
      now: Shifter | null,
      alpha: number,
      time: number,
    ) {
      stage.begin()
      if (now) {
        const isSame =
          before !== null &&
          stageOf(before) === stageOf(now) &&
          before.t <= now.t
        drawAll(stage, isSame ? blend(before, now, alpha) : now, time)
      }
      stage.end()
    },
  }
}
