import { Assets, type Texture } from "pixi.js"
import places from "@/assets/duels/builder.json"
import sheet from "@/assets/duels/builder.webp"
import paperSheet from "@/assets/duels/paper.webp"
import {
  arrived,
  BELLY_FULL,
  BUILDS,
  CHOMP_SHUT,
  CHOMP_SNAP,
  chompTell,
  CLIMB_BLINK,
  CLIMB_CARRY,
  CLIMB_GONE,
  CLIMB_RISE,
  CLIMB_TELL,
  CLIMB_TOP,
  clock,
  END,
  FALL_FROM,
  FIRST,
  FLOOR_Y,
  FLY,
  HOUSE_HALF,
  HOUSE_STRIKE,
  HOUSE_TELL,
  isOut,
  jaw,
  JAW_DROP,
  JAW_Y,
  LAVA_COMES,
  LAVA_ONE,
  LAVA_REST,
  LAVA_TWO,
  lavaY,
  LEAN,
  LEAN_FROM,
  LEAN_TELL,
  LIE_FROM,
  MIDDLE,
  mix,
  OW,
  part,
  PAW_HALF,
  pawTell,
  pawY,
  PIECES,
  posesOf,
  RAFT_Y,
  RAFTS,
  RISE_FROM,
  scribbledTo,
  smooth,
  strike,
  STRIPE,
  TAIL_LONG,
  TAIL_TELL,
  tailX,
  tailY,
  TEETH,
  TOOTH,
  TOOTH_LONG,
  toothUp,
  type Builder,
  type Piece,
  type Pose,
  type Poses,
} from "@/src/sim/builder"
import { GROUND_Y, PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"
import { blend } from "./blend"
import { range, shake } from "./shapes"
import { createStage, cut, type Cut, type Point, type Stage } from "./stage"

type On = Stage<keyof typeof places>

const RED = "#c1121f"
const BLUE = "#1d4e89"
const YELLOW = "#f9b233"
const ORANGE = "#f26419"
const BLACK = "#1c1815"
const CREAM = "#f6efdc"
const PINK = "#eab8c0"
const TEAL = "#2a9d8f"
const LAVA = "#e4572e"
/** What flies about is harmless, and pale until it snaps in. */
const PALE = 0.32
/** It comes as small as the one before it, and goes as small as the next. */
const SMALL = 0.5
const GROWS = 26

const place = (
  { x, y, turn }: Pick<Pose, "x" | "y" | "turn">,
  points: readonly Point[],
): Point[] =>
  points.map(([px, py]) => [
    x + px * Math.cos(turn) - py * Math.sin(turn),
    y + px * Math.sin(turn) + py * Math.cos(turn),
  ])
const box = (l: number, t: number, r: number, b: number): Point[] => [
  [l, t],
  [r, t],
  [r, b],
  [l, b],
]

/** Half of something round, flat on top. The longer it is, the squarer. */
const roundness = (p: Pose) => (p.a > p.b * 3 ? 6 : 2)
const bowl = (rx: number, ry: number, n = 2): Point[] =>
  range(29).map((i) => {
    const c = Math.cos((i / 28) * Math.PI)
    const s = Math.sin((i / 28) * Math.PI)
    return [Math.sign(c) * Math.abs(c) ** (2 / n) * rx, s ** (2 / n) * ry]
  })
const disc = (x: number, y: number, r: number): Point[] =>
  range(26).map((i) => {
    const turn = (i / 26) * Math.PI * 2
    return [x + Math.cos(turn) * r, y + Math.sin(turn) * r]
  })

/** Strips of paper along a line, in Morgan's way to say: here. */
const dashed = (
  points: readonly Point[],
  color: string,
  width = 6,
  alpha = 0.9,
): Cut[] =>
  points.slice(1).flatMap((to, i): Cut[] => {
    const from = points[i]
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const [ax, ay] = [
      ((from[1] - to[1]) / far) * (width / 2),
      ((to[0] - from[0]) / far) * (width / 2),
    ]
    const count = Math.max(1, Math.round(far / 34))
    return range(count).map((n) => {
      const at = (k: number, side: number): Point => [
        mix(from[0], to[0], k / count) + ax * side,
        mix(from[1], to[1], k / count) + ay * side,
      ]
      const strip = [at(n, 1), at(n + 0.55, 1), at(n + 0.55, -1), at(n, -1)]
      return { points: strip, color, alpha, lift: 0 }
    })
  })

/** Its trunk, put together from sheets of other colors. */
const trunk = (
  p: Pose,
  color: string,
  inlays: readonly (readonly [number, number, string])[],
  stripes: readonly [count: number, color: string],
  alpha = 1,
): Cut[] => {
  if (p.a < 4 || p.b < 2) return []
  const n = roundness(p)
  const deep = (x: number) =>
    (1 - Math.min(1, Math.abs(x / p.a)) ** n) ** (1 / n) * p.b
  const shapes: Cut[] = [
    { points: place(p, bowl(p.a, p.b, n)), color, alpha, from: p, lift: 6 },
  ]
  if (alpha === 1) {
    for (const [left, right, inlay] of inlays) {
      const under = range(9).map((i): Point => {
        const x = mix(right, left, i / 8) * p.a
        return [x, deep(x)]
      })
      const points: Point[] = [[left * p.a, 0], [right * p.a, 0], ...under]
      shapes.push({ points: place(p, points), color: inlay, lift: 0, from: p })
    }
    // A sun, or an eye. It isn't red, as only its heart is to be aimed at.
    const r = Math.min(p.b * 0.3, 34)
    const [x, y] = [p.a * 0.52, p.b * 0.46]
    if (r > 9 && p.a > 80) {
      const half = bowl(r, r).map(([u, v]): Point => [x + v, y + u])
      shapes.push(
        { points: place(p, disc(x, y, r)), color: TEAL, from: p, lift: 2 },
        { points: place(p, half), color: CREAM, from: p, lift: 0 },
      )
    }
  }
  const [count, ink] = stripes
  for (const i of range(p.a < 40 ? 0 : count)) {
    const x = (((i + 0.5) / count) * 2 - 1) * p.a * 0.92
    const long = deep(x) * (0.5 + (i % 2) * 0.28)
    const wide = Math.min(9, (p.a / count) * 0.34)
    const points: Point[] = [
      [x - wide, 0],
      [x + wide, 0],
      [x + ((i % 3) - 1) * 7, long],
    ]
    shapes.push({ points: place(p, points), color: ink, alpha, lift: 2 })
  }
  return shapes
}

const LEGS = [
  { color: BLUE, foot: ORANGE, thin: 1, band: YELLOW },
  { color: YELLOW, foot: BLACK, thin: 0.45, band: RED },
  { color: RED, foot: BLACK, thin: 0.45, band: PINK },
  { color: BLACK, foot: ORANGE, thin: 1, band: TEAL },
] as const
const leg = (p: Pose, i: number, alpha = 1): Cut[] => {
  const { color, foot, thin, band } = LEGS[i]
  const [w, h, r] = [p.a / 2, p.b / 2, p.a * 0.68]
  const end = h - r * 0.7
  const across = (y: number): Point[] => {
    const half = w * mix(1, thin, (y + h) / (end + h))
    return [
      [-half, y],
      [half, y],
    ]
  }
  const slab = (from: number, to: number) =>
    place(p, [...across(from), ...across(to).toReversed()])
  const sole = bowl(r, r).map(([x, y]): Point => [x, h - y])
  const bands = alpha < 1 ? [] : [0.18, 0.34]
  return [
    { points: slab(-h, end), color, alpha, from: p },
    ...bands.map((at): Cut => ({
      points: slab(mix(-h, end, at), mix(-h, end, at + 0.08)),
      color: band,
      lift: 0,
      from: p,
    })),
    { points: place(p, sole), color: foot, alpha, from: p },
  ]
}

/** A tooth is folded along its middle, so that one half is in the shade. */
const tooth = (x: number, y: number, long: number, wide = TOOTH): Cut[] =>
  Math.abs(long) < 3
    ? []
    : [
        {
          points: [
            [x - wide / 2 + 1, y],
            [x + wide / 2 - 1, y],
            [x, y + long],
          ],
          color: CREAM,
          lift: 5,
        },
        {
          points: [
            [x, y],
            [x + wide / 2 - 1, y],
            [x, y + long],
          ],
          color: "#dccfae",
          lift: 0,
        },
      ]

const ways = (p: Pose): Cut[] => {
  const points = place(p, bowl(p.a, p.b, roundness(p)))
  const edge = points.filter((_, i) => i % 4 === 0)
  return dashed([...edge, points[0]], BLUE, 4, 0.45)
}
/** Where the pieces go, as a pale plan. */
const plan = (s: Builder): Cut[] => {
  const to = BUILDS[s.build](s)
  const bowls = (["body", "left", "right"] as const).filter(
    (name) => to[name].a > 4,
  )
  const { x, y, a } = to.head
  const head = range(15).map((i): Point => {
    const turn = (i / 14) * Math.PI * 2
    return [x + Math.cos(turn) * 135 * a, y + Math.sin(turn) * 135 * a]
  })
  return [
    ...bowls.flatMap((name) => ways(to[name])),
    ...dashed(head, BLUE, 4, 0.45),
  ]
}

/** What is behind its teeth, which comes down with them. */
const drawThroat = (s: Builder, down: number): Cut[] => {
  const lip = JAW_Y + down
  const rings: [number, string][] = [
    [1, "#eeb9bd"],
    [0.78, "#df949f"],
    [0.55, "#bf5f74"],
    [0.32, "#84304a"],
  ]
  const high = (GROUND_Y - lip) / 2
  const shapes: Cut[] = [
    { points: box(0, lip, PAGE_WIDTH, GROUND_Y), color: "#f3c9c9", lift: 0 },
    ...rings.map(([size, color]): Cut => ({
      points: disc(0, 0, 1).map(([x, y]) => [
        MIDDLE + x * 600 * size,
        lip + high + y * high * size * 0.94,
      ]),
      color,
      lift: 0,
    })),
  ]
  const isOpen =
    s.mood === "chomp" && s.t < chompTell(s) + CHOMP_SNAP + CHOMP_SHUT
  if (isOpen) {
    // The way out is light.
    const x = s.gap * TOOTH
    const wide = isOut(s, s.gap + 1) ? TOOTH * 2 : TOOTH
    const points = box(x, lip, x + wide, GROUND_Y)
    shapes.push({ points, color: "#fffaf0", alpha: 0.94, lift: 0 })
  }
  shapes.push({
    points: box(-20, lip - 34, PAGE_WIDTH + 20, lip + 4),
    color: RED,
    lift: 7,
  })
  for (const i of range(TEETH)) {
    const x = (i + 0.5) * TOOTH
    const gum = bowl(TOOTH * 0.42, 15).map(([u, v]): Point => [x + u, lip + v])
    shapes.push({ points: gum, color: RED, lift: 3 })
  }
  return shapes
}
const drawTeeth = (s: Builder): Cut[] => {
  const top = JAW_Y + jaw(s) * JAW_DROP
  const tell = chompTell(s)
  const isChomp = s.mood === "chomp"
  const up = isChomp ? toothUp(s) : 0
  const nearly = s.t > tell - 26 ? 4 : 1.5
  const jitter = isChomp && s.t < tell ? shake(s.t, nearly) : 0
  const since = s.t - s.gapAt
  return range(TEETH).flatMap((i): Cut[] => {
    const x = (i + 0.5) * TOOTH
    if (isChomp && isOut(s, i)) {
      // The tooth drops out, and lies there. What is left is a loose root.
      const y = Math.min(GROUND_Y - 20, top + 0.9 * since * since)
      const rests = y >= GROUND_Y - 20
      const swing = Math.sin(s.t / 5) * 12
      const turn = rests ? 1.75 : since * 0.09
      const root: Point[] = [
        [x - 5, top + 12],
        [x + 5, top + 12],
        [x + swing + 3, top + 46],
        [x + swing - 3, top + 46],
      ]
      const fallen: Point[] = [
        [-19, -20],
        [19, -20],
        [0, 26],
      ]
      return [
        { points: root, color: RED, lift: 2 },
        {
          points: place({ x: x + (rests ? 22 : 0), y, turn }, fallen),
          color: CREAM,
          alpha: rests ? 0.85 : 1,
        },
        {
          points: box(
            x - TOOTH / 2 + 6,
            GROUND_Y + 4,
            x + TOOTH / 2 - 6,
            GROUND_Y + 17,
          ),
          color: TEAL,
          lift: 3,
        },
      ]
    }
    // The one that was out grows back.
    const grown = isChomp && i === s.was ? smooth(part(since, 0, 18)) : 1
    return [
      ...tooth(x + jitter, top, TOOTH_LONG * grown),
      ...tooth(x + jitter, GROUND_Y, -up * grown),
    ]
  })
}

const drawPaws = (s: Builder): Cut[] =>
  s.paws.flatMap((i): Cut[] => {
    const y = pawY(s)
    const x = RAFTS[i]
    const { color, foot, band } = LEGS[i]
    const warned = part(s.t, 0, pawTell(s))
    const wide = PAW_HALF * (0.4 + 0.6 * warned)
    const spot = disc(0, 0, 1).map(([u, v]): Point => [
      x + u * wide,
      RAFT_Y + 4 + v * 9,
    ])
    const lines = [-1, 1].flatMap((side) => {
      const at = x + side * PAW_HALF
      const line: Point[] = [
        [at, y + 6],
        [at, RAFT_Y - 4],
      ]
      return dashed(line, RED, 6, 0.8)
    })
    const sole = bowl(PAW_HALF + 6, 96).map(([u, v]): Point => [x + u, y - v])
    const from = { x, y, turn: 0 }
    return [
      { points: spot, color: BLACK, alpha: 0.5, lift: 0 },
      ...(s.t < pawTell(s) ? lines : []),
      { points: box(x - 60, -40, x + 60, y - 60), color, from, lift: 9 },
      ...range(5).map((n): Cut => ({
        points: [
          [x - 60, y - 190 - n * 84],
          [x + 60, y - 170 - n * 84],
          [x + 60, y - 140 - n * 84],
          [x - 60, y - 160 - n * 84],
        ],
        color: band,
        lift: 0,
      })),
      { points: sole, color: foot, from, lift: 9 },
      ...[-70, 0, 70].flatMap((at) => tooth(x + at, y - 32, 32, 30)),
    ]
  })
const drawTail = (s: Builder): Cut[] => {
  const tells = s.t < TAIL_TELL
  const x = tailX(s)
  const y = tailY(s) + (tells ? shake(s.t, 4) : 0)
  const high = s.isLow ? 24 : 42
  const wide = TAIL_LONG / 6
  const front = x - (s.side * TAIL_LONG) / 2
  const line: Point[] = [
    [0, tailY(s)],
    [PAGE_WIDTH, tailY(s)],
  ]
  const colors = [ORANGE, BLACK, ORANGE, BLUE, ORANGE, BLACK]
  return [
    ...(tells ? dashed(line, RED, 7, 0.3 + 0.6 * part(s.t, 0, 24)) : []),
    ...range(6).map((i): Cut => {
      const left = x - TAIL_LONG / 2 + i * wide
      const tilt = (i % 2 ? 1 : -1) * 3
      return {
        points: [
          [left, y - high + tilt],
          [left + wide, y - high - tilt],
          [left + wide, y + high + tilt],
          [left, y + high - tilt],
        ],
        color: colors[i],
        lift: 5,
      }
    }),
    { points: disc(front, y, high), color: YELLOW, lift: 5 },
    { points: disc(front, y, high * 0.55), color: BLUE, lift: 2 },
    {
      points: bowl(high * 0.55, high * 0.55).map(([u, v]) => [
        front + u,
        y + v,
      ]),
      color: CREAM,
      lift: 0,
    },
  ]
}
const drawClimb = (s: Builder, time: number): Cut[] => {
  const y = lavaY(s)
  const goal =
    s.t < CLIMB_TELL + CLIMB_RISE ? LAVA_ONE : s.t < CLIMB_TOP ? LAVA_TWO : 0
  const shapes: Cut[] = []
  if (y < LAVA_REST - 1) {
    const layers: [number, string][] = [
      [0, "#ffbf4d"],
      [16, "#f58a2c"],
      [46, LAVA],
      [96, RED],
      [160, "#8e1f1a"],
    ]
    layers.forEach(([down, color], index) => {
      const way = index % 2 ? 1 : -1
      const wave = range(41).map((i): Point => {
        const roll = Math.sin(i * 0.9 + way * (time / 13) + index * 2)
        return [i * 32, y + down + roll * (5 + index * 1.5)]
      })
      const ends: Point[] = [
        [PAGE_WIDTH, PAGE_HEIGHT + 20],
        [0, PAGE_HEIGHT + 20],
      ]
      const points = [...wave, ...ends]
      shapes.push({ points, color, alpha: 0.95, lift: -3 })
    })
  }
  if (goal) {
    const line: Point[] = [
      [0, goal],
      [PAGE_WIDTH, goal],
    ]
    shapes.push(...dashed(line, LAVA, 7, time % 16 < 10 ? 0.95 : 0.35))
  }
  // Up!
  if (s.t < CLIMB_TELL + 20) {
    for (const x of [425, 855]) {
      for (const i of range(3)) {
        const top = 515 - i * 24 - (time % 24) * 0.6
        const points: Point[] = [
          [x - 26, top + 20],
          [x, top],
          [x + 26, top + 20],
          [x + 26, top + 31],
          [x, top + 11],
          [x - 26, top + 31],
        ]
        shapes.push({ points, color: TEAL, lift: 2 })
      }
    }
  }
  return shapes
}

/** Everything smaller, but on the ground where it was. */
const shrink = (poses: Poses, size: number): Poses => {
  const { x } = poses.body
  const small = (name: Piece) => {
    const p = poses[name]
    return {
      ...p,
      x: x + (p.x - x) * size,
      y: GROUND_Y + (p.y - GROUND_Y) * size,
      a: p.a * size,
      b: p.b * size,
    }
  }
  return Object.fromEntries(
    PIECES.map((name) => [name, small(name)]),
  ) as unknown as Poses
}
const sizeOf = ({ mood, t }: Builder) =>
  mood === "intro"
    ? mix(SMALL, 1, smooth(part(t, 0, GROWS)))
    : mood === "end"
      ? mix(1, SMALL, smooth(part(t, END.steps - GROWS, GROWS)))
      : 1

const drawAll = (on: On, s: Builder, time: number) => {
  const p = shrink(posesOf(s), sizeOf(s))
  const { mood } = s
  const isUp = mood !== "fly"
  const isMouth = s.build === "mouth" && isUp
  const isHouse = s.build === "house"
  const isTower = s.build === "tower"
  const isFirst = s.turn <= FIRST.length
  const t = clock(s)
  const isDone = (name: Piece) => arrived(s, PIECES.indexOf(name)) >= 1
  const pale = (name: Piece) => (isDone(name) || mood === "reel" ? 1 : PALE)
  const drawHead = (isTurned: boolean) =>
    on.put("head", p.head.x, p.head.y, {
      size: p.head.a,
      wide: isTurned ? -1 : 1,
      turn: isTurned ? -p.head.turn : p.head.turn,
      alpha: pale("head"),
    })

  if (mood === "lava") {
    // Waldo scribbles it over the ground.
    const count = Math.floor(scribbledTo(s.t) * 86)
    const line = range(count).map((i): Point => [
      i * 15.2,
      i % 2 ? 584 + ((i * 7) % 12) : 708 - ((i * 5) % 14),
    ])
    if (count > 1) on.ink([line], 13, LAVA)
    const hot = part(s.t, LAVA_COMES - 40, 40)
    const points = box(0, 578, PAGE_WIDTH, PAGE_HEIGHT)
    const alpha = hot * (0.6 + 0.4 * Math.sin(s.t / 2))
    if (hot > 0) on.cuts([{ points, color: LAVA, alpha, lift: 0 }])
  }
  if (mood === "fly" || (mood === "lava" && s.t < FLY)) on.cuts(plan(s))

  if (isMouth) {
    // The head comes down behind the lip.
    drawHead(false)
    on.cuts(drawThroat(s, jaw(s) * JAW_DROP))
  }

  // In the climb the legs are pale until they carry, and blink before they go.
  const blinks = s.t > CLIMB_GONE - CLIMB_BLINK && s.t % 10 < 5
  const isOff = s.t <= CLIMB_CARRY || s.t >= CLIMB_GONE
  const ghost = mood !== "climb" ? 1 : isOff ? PALE : blinks ? 0.45 : 1
  const drawLegs = (which: readonly number[]) =>
    on.cuts(
      which.flatMap((i) => {
        const name = `leg${i}` as "leg0"
        return leg(p[name], i, Math.min(pale(name), ghost))
      }),
    )
  drawLegs(isTower ? [0, 1] : [0, 1, 2, 3])
  if (mood !== "tail") {
    const { x, y, a, turn } = p.tail
    on.put("tail", x, y, { size: a, turn, alpha: pale("tail") })
  }

  if (isHouse && mood === "stripes") {
    const tells = s.t < HOUSE_TELL
    const back = part(s.t, HOUSE_TELL + HOUSE_STRIKE + 8, 10) * 16
    const out = tells
      ? 10 + part(s.t, 0, HOUSE_TELL) * 14 + shake(s.t, 3)
      : mix(16, STRIPE, strike(s.t, HOUSE_TELL, 4, HOUSE_STRIKE - 4, 10)) - back
    on.cuts(
      range(26).map((i): Cut => {
        const x = p.body.x - HOUSE_HALF + 20 + i * 40
        const points: Point[] = [
          [x - 12, FLOOR_Y + 4],
          [x + 12, FLOOR_Y + 4],
          [x + ((i % 3) - 1) * 4, FLOOR_Y - out],
        ]
        return { points, color: i % 4 === 1 ? RED : BLACK, lift: 4 }
      }),
    )
  }

  const isRaft = s.build === "rafts"
  const swells = mood === "belly" && s.t < HOUSE_TELL && s.t % 12 < 6
  const bars = isRaft ? 6 : isHouse && isUp ? 26 : 7
  on.cuts([
    ...trunk(p.left, YELLOW, [], [isRaft ? 6 : 4, BLACK], pale("left")),
    ...trunk(p.right, BLUE, [], [isRaft ? 6 : 4, YELLOW], pale("right")),
    ...trunk(
      p.body,
      swells ? "#ff9a5c" : ORANGE,
      swells
        ? []
        : [
            [-0.62, -0.2, YELLOW],
            [0.74, 0.99, BLUE],
          ],
      [isMouth ? 0 : bars, BLACK],
      pale("body"),
    ),
  ])
  if (isTower) drawLegs([2, 3])

  // How far it will come, the first time.
  const strikes = mood === "stripes" || mood === "belly"
  if (isHouse && isFirst && strikes && s.t < HOUSE_TELL) {
    const left = p.body.x - HOUSE_HALF + 14
    const right = p.body.x + HOUSE_HALF - 14
    const to = mood === "stripes" ? FLOOR_Y - STRIPE : FLOOR_Y + BELLY_FULL - 4
    const near = part(s.t, 0, 20)
    const line: Point[] = [
      [left, to],
      [right, to],
    ]
    on.cuts([
      {
        points: box(left, FLOOR_Y, right, to),
        color: RED,
        alpha: 0.16 * near,
        lift: 0,
      },
      ...dashed(line, RED, 7, 0.3 + 0.6 * near),
    ])
  }

  if (isMouth) on.cuts(drawTeeth(s))
  if (mood === "timber" && t > LEAN_FROM && t < LIE_FROM) {
    const sure = 0.3 + 0.6 * part(t, LEAN_FROM, LEAN_TELL)
    const at = (far: number) => MIDDLE + s.side * far
    const mark: Cut = {
      points: box(at(110), 584, at(636), 602),
      color: RED,
      alpha: sure,
      lift: 0,
    }
    // The first time with how it comes down, as in a geometry lesson.
    const way = range(15).map((i): Point => {
      const turn = LEAN + (i / 14) * (1.45 - LEAN)
      return [at(Math.sin(turn) * 560), GROUND_Y - Math.cos(turn) * 560]
    })
    const isLesson = isFirst && s.n === 0 && t < FALL_FROM
    on.cuts([mark, ...(isLesson ? dashed(way, RED, 6, sure) : [])])
  }

  // It costs it something.
  const { x, y, a } = p.head
  const ow = mood === "end" ? 0 : s.ow
  if (ow > OW - 24) {
    const size = 0.7 + (ow - OW + 24) * 0.045
    on.put("star", x, y, { size, turn: ow / 9 })
  }
  if (!isMouth) drawHead(isHouse && isUp && s.side < 0)
  const isDown = mood === "timber" && t >= LIE_FROM && t < RISE_FROM
  if (isDown || ow > 0 || (mood === "reel" && s.t > 26)) {
    const eyes: Point[] = [
      [-36 * a, 4 * a],
      [78 * a, -4 * a],
    ]
    for (const [ex, ey] of place(p.head, eyes)) {
      on.put("dazed", ex, ey, { size: a, turn: p.head.turn })
    }
    for (const i of range(3)) {
      const around = time / 7 + i * 2.1
      on.put(
        `dot${i}` as "dot0",
        x + Math.cos(around) * 190 * a,
        y - 175 * a + Math.sin(around) * 26,
      )
    }
  }

  // In front of the head, as they are what counts.
  if (mood === "paws") on.cuts(drawPaws(s))
  if (mood === "tail") on.cuts(drawTail(s))
  if (mood === "climb") on.cuts(drawClimb(s, time))
  const beats = 1 + s.flash * 0.05 + 0.12 * Math.max(0, Math.sin(time / 5))
  on.put("heart", p.heart.x, p.heart.y, { size: (p.heart.a / 25) * beats })
  if (ow > 0) {
    const isHigh = y < 270
    const at = Math.max(110, Math.min(1170, x + (isHigh ? 165 : 0)))
    on.put("ow", at, isHigh ? y - 20 : y - 150, {
      size: 0.72 + (ow > OW - 8 ? 0.2 : 0),
      turn: -0.15,
    })
  }
}

/** Morgan's tiger, cut out of paper. All of it is put where the arena begins. */
export const createBuilderArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const [all, paper] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    Assets.load<Texture>({ src: paperSheet, data }),
  ])
  paper.source.addressMode = "repeat"
  const stage = createStage(cut<keyof typeof places>(all, places), paper)

  return {
    view: stage.view,
    textures: [all, paper],
    show(
      before: Builder | null,
      now: Builder | null,
      alpha: number,
      time: number,
    ) {
      stage.begin()
      if (now) {
        const isSame =
          before?.mood === now.mood &&
          before.n === now.n &&
          before.t <= now.t &&
          before.gap === now.gap
        drawAll(stage, isSame ? blend(before, now, alpha) : now, time)
      }
      stage.end()
    },
  }
}
