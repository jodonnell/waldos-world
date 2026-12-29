import { Assets, Container, Graphics, type Texture } from "pixi.js"
import paperSheet from "@/assets/duels/paper.webp"
import tigerPlaces from "@/assets/duels/tigers.json"
import tigerSheet from "@/assets/duels/tigers.webp"
import places from "@/assets/duels/war.json"
import sheet from "@/assets/duels/war.webp"
import type { Box } from "@/src/sim/box"
import { mix, smooth as ease } from "@/src/sim/builder"
import { chimera, pieceBox, type Piece, type Style } from "@/src/sim/chimera"
import { clamp } from "@/src/sim/shifter"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import {
  after,
  BELLY,
  countOf,
  DIVE,
  DRAWS,
  ERASER,
  eraserLift,
  headOf,
  idOf,
  isMess,
  isSoft,
  METEOR,
  meteorY,
  mixOf,
  moreHeads,
  onFeet,
  PARTS,
  PAW,
  poseOf,
  shapesOf,
  SIZE,
  SLASH,
  STAR,
  TIMES,
  WEAR,
  type PartId,
  type Thing,
  type War,
} from "@/src/sim/war"
import { blend } from "./blend"
import { BLACK, box, disc, ORANGE, place, TEAL, YELLOW } from "./cuts"
import { range } from "./shapes"
import { createStage, cut, type Cut, type Point, type Stage } from "./stage"

type On = Stage<keyof typeof places | keyof typeof tigerPlaces>

const RED = "#e0202b"
const GOLD = "#ffc21a"
const DARK = "#3a1420"
const PAPER = "#fffdf4"
/** What color each kid scribbles in. */
const INK: Readonly<Record<Style, string>> = {
  anime: "#19a7ec",
  abstract: BLACK,
  real: "#8a5326",
  weird: "#5fb52f",
}
const PAGE: Readonly<Record<Style, string>> = {
  anime: "#ffdcec",
  abstract: "#f4e3b2",
  real: "#93a7ab",
  weird: "#dcf2c4",
}
/** Their pages go on past the edges of the arena. */
const MARGIN = 420
const TOP = -420
const LEFT = -MARGIN
const RIGHT = PAGE_WIDTH + MARGIN

const smooth = (part: number) => ease(clamp(part, 0, 1))
const plain = (points: readonly Point[], color: string, alpha = 1): Cut => ({
  points,
  color,
  alpha,
  lift: 0,
  isPlain: true,
})
const middle = ({ left, top, width, height }: Box): Point => [
  left + width / 2,
  top + height / 2,
]

const putPiece = (on: On, piece: Piece, alpha = 1) =>
  on.put(`${piece.style}/${piece.part}`, piece.x, piece.y, {
    size: piece.size,
    wide: piece.isTurned ? -1 : 1,
    turn: piece.isTurned ? -piece.turn : piece.turn,
    alpha,
  })

/** What a kid draws with, by its tip. */
const putTool = (
  on: On,
  style: Style,
  [x, y]: Point,
  size: number,
  turn = 0.5,
) => on.put(`${style}Tool`, x, y, { size, turn })

/** How far somebody has scribbled over a box, from 0 to 1. */
const zigzag = (area: Box, part: number, rows = 7): Point[] => {
  const all = range(rows * 2).map((i): Point => [
    area.left + (i % 4 === 0 || i % 4 === 3 ? 0 : area.width),
    area.top + (Math.floor((i + 1) / 2) / rows) * area.height,
  ])
  const at = clamp(part, 0, 1) * (all.length - 1)
  const i = Math.min(all.length - 2, Math.floor(at))
  const [from, to] = [all[i], all[i + 1]]
  return [
    ...all.slice(0, i + 1),
    [mix(from[0], to[0], at - i), mix(from[1], to[1], at - i)],
  ]
}

/** Red strokes on what will hurt. */
const hatch = (
  on: On,
  [from, to]: Point,
  y: number,
  tall: number,
  alpha: number,
) =>
  on.ink(
    range(Math.floor((to - from) / 24)).map((i) => [
      [from + i * 24, y],
      [from + i * 24 + 18, y - tall],
    ]),
    6,
    RED,
    alpha,
  )

// ---- The page, which is of whoever is winning

const drawPage = (on: On, style: Style, s: War, x: number) => {
  const { clock } = s
  on.cuts([plain(box(LEFT, TOP, RIGHT, GROUND_Y), PAGE[style])])
  if (style === "anime") {
    range(6).forEach((i) => {
      on.put("dots", LEFT + i * 400, TOP, { alpha: 0.5 })
      on.put("dots", LEFT + i * 400, GROUND_Y, { high: -0.8, alpha: 0.35 })
    })
    on.cuts(
      range(28).map((i) => {
        const turn = (i / 28) * Math.PI * 2 + Math.sin(i * 7) * 0.1
        const near = 330 + ((i * 53 + clock * 5) % 90)
        const at = (far: number, by: number): Point => [
          x + Math.cos(turn + by) * far,
          300 + Math.sin(turn + by) * far,
        ]
        const ray = [at(near, 0), at(2000, -0.03), at(2000, 0.03)]
        const low = ray.map(([a, b]): Point => [a, Math.min(b, GROUND_Y)])
        return plain(low, "#ffffff", 0.85)
      }),
    )
  }
  if (style === "abstract") {
    const lean = Math.sin(clock / 90) * 0.02
    on.cuts([
      { points: box(LEFT, TOP, 270, 250), color: TEAL, alpha: 0.55, lift: 7 },
      {
        points: box(980, 330, RIGHT, GROUND_Y),
        color: "#5b7fb0",
        alpha: 0.7,
        lift: 7,
      },
      { points: disc(1080, 150, 105), color: ORANGE, alpha: 0.6, lift: 9 },
      { points: disc(1080, 150, 52), color: YELLOW, alpha: 0.8, lift: 5 },
      {
        points: place({ x: 120, y: 430, turn: 0.1 + lean }, [
          [-110, 150],
          [0, -90],
          [110, 150],
        ]),
        color: "#d98a92",
        alpha: 0.7,
        lift: 7,
      },
      ...[-0.12, -0.04, 0.05].map((turn, i) => ({
        points: place(
          { x: 560 + i * 60, y: TOP, turn: turn + lean },
          box(-7, 0, 7, 620),
        ),
        color: BLACK,
        alpha: 0.35,
        lift: 4,
      })),
    ])
  }
  if (style === "real") {
    on.put("mist", LEFT, TOP, {
      wide: (RIGHT - LEFT) / 1000,
      high: (GROUND_Y - TOP) / 600,
    })
    const wind = (i: number, much: number) => Math.sin(clock / 45 + i) * much
    range(6).forEach((i) =>
      on.put("grassFar", LEFT + i * 380, GROUND_Y, { high: 1 + wind(i, 0.03) }),
    )
    range(6).forEach((i) =>
      on.put("grassNear", LEFT + 90 + i * 370, GROUND_Y + 2, {
        high: 1 + wind(i * 2, 0.04),
        alpha: 0.95,
      }),
    )
  }
  if (style === "weird") {
    range(15).forEach((i) => {
      const [px, py] = [LEFT + 60 + i * 145, -20 + ((i * 197) % 480)]
      const size = 0.55 + ((i * 7) % 5) * 0.12
      const isShut = (clock + i * 47) % 190 < 9
      const turn = Math.atan2(GROUND_Y - 60 - py, s.look - px)
      if (isShut) on.put("lid", px, py, { size, alpha: 0.75 })
      else on.put("peeper", px, py, { size, turn, alpha: 0.6 })
    })
  }
}

// ---- The tiger

const isLeg = (id: PartId) => id === "front" || id === "hind"

/** It gleams where it is hurt more. */
const gleam = (on: On, area: Box, clock: number) => {
  const [x, y] = middle(area)
  const pulse = 1 + 0.08 * Math.sin(clock / 4)
  const rays = range(12).map((i): Point[] => {
    const turn = (i / 12) * Math.PI * 2 + clock / 40
    const [c, n] = [Math.cos(turn), Math.sin(turn)]
    const [wide, high] = [area.width * 0.56 * pulse, area.height * 0.56 * pulse]
    return [
      [x + c * wide, y + n * high],
      [x + c * (wide + 28), y + n * (high + 28)],
    ]
  })
  on.ink(rays, 15, DARK)
  on.ink(rays, 9, GOLD)
}

const drawTiger = (on: On, s: War) => {
  const owners = mixOf(s)
  const mode = isMess(s) ? "mess" : "calm"
  const pieces = shapesOf(s)
  const areas = new Map<PartId, Box>()
  for (const piece of pieces) {
    const id = idOf(piece)
    // The legs that are nearer come later.
    if (!piece.part.startsWith("far")) areas.set(id, pieceBox(piece))
    if (isSoft(s, id) && !isLeg(id)) gleam(on, pieceBox(piece), s.clock)
  }
  pieces.forEach((piece, i) => {
    const id = idOf(piece)
    const { next, at, wear } = s.parts[id]
    if (next && at < 0) return putPiece(on, piece, 0.13)
    if (!next) return putPiece(on, piece, 1 - (0.35 * wear) / WEAR[mode])
    const part = clamp(at / DRAWS[mode], 0, 1)
    putPiece(on, piece, 0.65 * (1 - part))
    putPiece(on, shapesOf(s, { ...owners, [id]: next })[i], part)
  })
  for (const head of moreHeads(s)) putPiece(on, head)

  for (const id of PARTS) {
    const area = areas.get(id)!
    const { owner, next, at, wear } = s.parts[id]
    const [x, y] = middle(area)
    const coming = next ?? after(owner)
    if (next && at < 0) {
      // Whoever is quickest comes to the empty place.
      const high = mix(y, -40, -at / 46)
      putTool(on, coming, [x + Math.sin(s.clock / 3) * 30, high], 1)
    } else if (next) {
      const line = zigzag(area, at / DRAWS[mode])
      on.ink([line], 9, INK[next], 0.8)
      const turn = 0.5 + Math.sin(s.clock) * 0.15
      putTool(on, next, line.at(-1)!, 1.25, turn)
    } else if (wear / WEAR[mode] > 0.25) {
      // The drawing comes off, and the next kid can hardly wait.
      const part = wear / WEAR[mode]
      const scratches = range(Math.ceil(part * 6)).map((k): Point[] => {
        const sx = area.left + area.width * (0.15 + ((k * 0.37) % 0.7))
        const sy = area.top + area.height * (0.15 + ((k * 0.29) % 0.7))
        return [
          [sx - 17, sy + 9],
          [sx + 2, sy - 5],
          [sx + 16, sy - 12],
        ]
      })
      on.ink(scratches, 8, PAPER)
      const tip: Point = [
        area.left + area.width * 0.6 + Math.sin(s.clock / 2) * 4 * part,
        mix(area.top - 90, area.top + 14, part),
      ]
      putTool(on, coming, tip, 0.6 + 0.4 * part, 0.35)
    }
  }
}

/** Whoever has drawn most of it wears it, and the more they have the larger it is. */
const drawCrown = (on: On, s: War) => {
  if (s.mood === "end" || (s.mood === "swell" && s.t < TIMES.silence)) return
  const style = s.mood === "mess" ? s.kid : s.boss
  const jump = Math.max(0, 1 - (s.clock - s.since) / 24)
  const { dive } = s
  if (dive && dive.stage !== "rise") {
    // Upside down it has fallen off, and lies next to it.
    if (dive.stage !== "stuck") return
    const x = dive.x + (dive.x > PAGE_WIDTH - 260 ? -200 : 200)
    return on.put(`${style}Crown`, x, GROUND_Y - 2, { turn: 0.14 })
  }
  const own = moreHeads(s).find((head) => head.style === style)
  const area = pieceBox((isMess(s) && own) || headOf(s))
  const shake = s.mood === "tell" ? 0.25 + 0.12 * Math.sin(s.clock / 2) : 0
  const count = isMess(s) ? 4 : countOf(s.parts, style)
  const size = (0.72 + 0.13 * count + shake) * (1 + jump * 0.8)
  const [x] = middle(area)
  const y = Math.max(area.top + 16 - jump * 70, isMess(s) ? 60 : 100)
  const turn = Math.sin(s.clock / 14) * 0.08
  putTool(on, style, [x + 34 * size, y - 26 * size], 0.85 * size)
  on.put(`${style}Crown`, x, y, { size, turn })
}

// ---- What flies around

const drawPaw = (on: On, { t, x, vx, a }: Thing) => {
  const lane = a === 1 ? PAW.high : PAW.low
  const isWinding = t < PAW.wind
  if (isWinding) {
    const blink = t % 8 < 4 ? 0.34 : 0.22
    on.cuts([plain(box(0, lane - 38, PAGE_WIDTH, lane + 38), RED, blink)])
    hatch(on, [70, PAGE_WIDTH - 70], lane + 30, 60, 0.6)
  } else {
    const long = Math.min(620, (t - PAW.wind) * PAW.speed)
    on.cuts(
      [-26, 0, 26].map((by) =>
        plain(
          [
            [x - vx * 60, lane + by - 7],
            [x - vx * 60, lane + by + 7],
            [x - vx * long, lane + by],
          ],
          "#1d1a1a",
          0.7,
        ),
      ),
    )
  }
  const shaky = isWinding ? Math.sin(t) * 5 : 0
  on.put("dot", x + shaky, lane, {
    wide: 3.4,
    high: 1.55,
    tint: isWinding ? 0x777777 : 0xe0202b,
    alpha: 0.85,
  })
  on.put("real/nearFront", x - vx * 6 + shaky, lane, {
    size: 0.86,
    wide: vx > 0 ? -1 : 1,
    turn: (-vx * Math.PI) / 2,
  })
  on.put("claws", x + vx * 80 + shaky, lane, { wide: -vx })
}

const drawTooth = (on: On, { t, x, y, vx }: Thing) => {
  const open = 4 + 4 * Math.sin(t / 2.5)
  for (const [i, by] of [-11, 11].entries()) {
    const step = Math.sin(t / 3 + i * Math.PI) * 4
    on.put("boot", x + by, y + 24 + Math.min(0, step), { wide: vx })
  }
  on.put("toothLow", x, y + open + 6, { wide: vx, size: 0.88 })
  on.put("toothTop", x, y - open - 2, { wide: vx, size: 0.88 })
}

const drawEraser = (on: On, one: Thing) => {
  const { t } = one
  const down = ERASER.follow + ERASER.lock
  const isLocked = t >= ERASER.follow && t < down
  const x = one.a + (isLocked ? Math.sin(t * 1.7) * 5 : 0)
  const [left, right] = [x - ERASER.half, x + ERASER.half]
  if (t < down) {
    const alpha = isLocked ? 0.24 : 0.1
    on.cuts([plain(box(left, 40, right, GROUND_Y), RED, alpha)])
    const blink = t % 8 < 4 ? 1 : 0.55
    hatch(on, [left, right], GROUND_Y - 2, 24, isLocked ? blink : 0.4)
  }
  const lift = eraserLift(one)
  on.put("eraser", x, GROUND_Y - lift * 460, {
    turn: t > down && lift < 0.1 ? Math.sin(t / 4.5) * 0.06 : 0,
  })
  if (lift > 0.9 || t < down) return
  for (const i of range(16)) {
    const up = (i * 37 + t * 6) % 170
    on.put("crumb", one.x + ((i * 61) % 280) - 140, GROUND_Y - 8 - up, {
      turn: i + t / 20,
    })
  }
}

const drawThing = (on: On, one: Thing) => {
  const { kind, t, x, y, vx, vy } = one
  switch (kind) {
    case "star": {
      const isFlying = t > STAR.waits
      for (const i of isFlying ? [3, 2, 1] : []) {
        const [bx, by] = [x - vx * i * 3, y - vy * i * 3]
        on.put("star", bx, by, { size: 0.9 - i * 0.2, turn: t / 6, alpha: 0.3 })
      }
      const size = isFlying ? 0.95 : 0.3 + (t / STAR.waits) * 0.6
      return on.put("star", x, y, { size, turn: t / 6 })
    }
    case "block":
      return on.put("block", x, y, { size: 0.92, turn: x / 28 })
    case "eye":
      return on.put("ball", x, y, { turn: x / 24 })
    case "slash": {
      const spots = [-28, 0, 28]
      if (t < SLASH.mark) {
        const lines = spots.map((by): Point[] => [
          [x + by + 17, y - 62],
          [x + by - 17, y + 62],
        ])
        return on.ink(lines, 5, RED, t % 8 < 4 ? 0.95 : 0.55)
      }
      const old = (t - SLASH.mark - SLASH.cut) / 12
      for (const by of spots) {
        on.put("slash", x + by, y, { alpha: old > 0 ? 0.6 - old * 0.6 : 1 })
      }
      return
    }
    case "shock":
      return on.put("shock", x, GROUND_Y, { wide: vx, size: 0.95 })
    case "bob": {
      const name =
        one.a < 500 ? "bobRound" : one.a > 700 ? "bobSquare" : "bobThree"
      const string: Point[] = [
        [one.a, -300],
        [one.a, -30],
        [x, y],
      ]
      on.ink([string], 5, BLACK)
      const turn = name === "bobSquare" ? t / 60 : (one.a - x) / 700
      return on.put(name, x, y, { turn })
    }
    case "paw":
      return drawPaw(on, one)
    case "tooth":
      return drawTooth(on, one)
    case "meteor": {
      if (t < 0) return
      const edge: Point = [x - METEOR.half, x + METEOR.half]
      hatch(on, edge, GROUND_Y - 2, 22, t % 8 < 4 ? 0.95 : 0.55)
      if (t < METEOR.mark) {
        const beam: Point[] = [
          [x, -200],
          [x, GROUND_Y - 20],
        ]
        return on.ink([beam], 4, RED, 0.35)
      }
      const at = meteorY(one)
      const old = Math.max(0, (t - METEOR.mark - METEOR.fall) / METEOR.after)
      on.put("comet", x, at, { alpha: 1 - old })
      return on.put("meteor", x, at, { turn: t / 9, alpha: 1 - old * 0.7 })
    }
    case "eraser":
      return drawEraser(on, one)
  }
}

const drawDive = (on: On, s: War) => {
  if (!s.dive) return
  const { stage, at, x } = s.dive
  if (stage === "hang") {
    const isLocked = at >= DIVE.follow
    const [left, right] = [x - DIVE.half, x + DIVE.half]
    const alpha = isLocked ? 0.2 : 0.08
    on.cuts([plain(box(left, 180, right, GROUND_Y), RED, alpha)])
    const blink = at % 8 < 4 ? 1 : 0.6
    hatch(on, [left, right], GROUND_Y - 2, 26, isLocked ? blink : 0.4)
  }
  if (stage === "fall") {
    const { y } = poseOf(s)
    on.cuts(
      [-135, -80, -20, 45, 100, 150].map((by, i) => {
        const low = y - 40 - ((i * 47) % 90)
        const streak: Point[] = [
          [x + by, low],
          [x + by - 9, low - 130],
          [x + by, low - 460],
          [x + by + 9, low - 130],
        ]
        return plain(streak, i % 2 ? "#5fd0ff" : "#ffffff", 0.9)
      }),
    )
  }
}
/** The hole that its head is in. */
const drawHole = (on: On, { dive }: War) => {
  if (dive?.stage !== "stuck") return
  const { at, x } = dive
  on.put("hole", x, GROUND_Y + 2, { high: 1.25 })
  if (at > 26) return
  for (const i of range(8)) {
    const side = i % 2 ? 1 : -1
    const far = 50 + i * 16 + at * (1 + i * 0.6)
    const up = at * (15 - i) - at * at * 0.55
    on.put("clod", x + side * far, GROUND_Y - 14 - up, { turn: at / 6 + i })
  }
}
const drawYell = (on: On, { dive }: War) => {
  if (dive?.stage !== "hang" || dive.at <= DIVE.follow) return
  const grown = Math.min(1, (dive.at - DIVE.follow) / 5)
  const x = dive.x + (dive.x > PAGE_WIDTH / 2 ? -400 : 400)
  on.put("yell", x + Math.sin(dive.at * 2) * 3, 190, {
    size: 0.6 + grown * 0.4,
  })
}

// ---- How it begins and ends

/** Everybody at once, each somewhere else. */
const drawIntro = (on: On, s: War) => {
  const part = clamp((s.t - 14) / 95, 0, 1)
  const pieces = shapesOf(s)
  for (const piece of pieces) putPiece(on, piece, part)
  if (part >= 1 || part <= 0) return
  for (const piece of pieces) {
    if (piece.part.startsWith("far")) continue
    const line = zigzag(pieceBox(piece), part)
    on.ink([line], 8, INK[piece.style], 0.75)
    const turn = 0.5 + Math.sin(s.clock) * 0.2
    putTool(on, piece.style, line.at(-1)!, 1.25, turn)
  }
}

/** From when each of them draws their part of the little one, and for how long. */
const LITTLE = { from: 128, each: 20, away: 212, glad: 220 }
const ORDER: readonly Style[] = ["real", "abstract", "weird", "anime"]
const SCRAPS = [0xffdcec, 0xf2c230, 0xe78a2e, 0xbfe39a]

const drawRip = (on: On, s: War) => {
  const { t } = s
  const far = Math.max(0, t - 60)
  const shaky = t < 60 ? Math.sin(t * 2.3) * t * 0.14 : 0
  ;[...shapesOf(s), ...moreHeads(s)].forEach((piece, i) => {
    const way = i * 0.9 + 3.4
    const flown = {
      ...piece,
      x: piece.x + shaky + Math.cos(way) * far * 13,
      y: piece.y + Math.sin(way) * far * 9 + far * far * 0.05,
      turn: piece.turn + far * 0.03 * (i % 2 ? 1 : -1),
    }
    putPiece(on, flown, Math.max(0, 1 - far / 80))
  })
  if (t <= 34 || t >= 82) return
  const crack = range(11).map((i): Point => [
    PAGE_WIDTH / 2 + (i % 2 ? 26 : -26),
    40 + i * 54,
  ])
  on.ink([crack], 14 + far * 4, DARK, 1 - far / 30)
  on.ink([crack], 6 + far * 4, PAPER, 1 - far / 30)
  on.put("rip", PAGE_WIDTH / 2, 300, {
    size: 0.7 + far * 0.03,
    alpha: Math.min(1, (82 - t) / 12),
  })
}

/** All four make one little tiger together, taking turns. */
const drawLittle = (on: On, s: War) => {
  const { t } = s
  const isGlad = t > LITTLE.glad
  const hop = isGlad ? Math.abs(Math.sin((t - LITTLE.glad) / 9)) * 16 : 0
  const little = onFeet(
    chimera(
      {
        head: "anime",
        front: "abstract",
        body: "real",
        tail: "real",
        hind: "weird",
      },
      PAGE_WIDTH / 2,
      GROUND_Y - BELLY * SIZE.little,
      SIZE.little,
      {
        swing: {
          tail: Math.sin(t / 7) * 0.4,
          head: isGlad ? Math.sin(t / 9) * 0.12 : 0,
        },
      },
    ),
  )
  for (const piece of little) {
    const from = LITTLE.from + ORDER.indexOf(piece.style) * LITTLE.each
    const part = clamp((t - from) / 16, 0, 1)
    if (part > 0) putPiece(on, { ...piece, y: piece.y - hop }, part)
  }
  const away = smooth((t - LITTLE.away) / 24)
  ORDER.forEach((style, i) => {
    const from = LITTLE.from + i * LITTLE.each
    const isBusy = t >= from && t < from + LITTLE.each
    const own = little.findLast((piece) => piece.style === style)!
    const side = i === 0 || i === 3 ? -80 : PAGE_WIDTH + 80
    const wait = [470, 560, 740, 830][i]
    const [x, y] = isBusy
      ? [own.x + Math.sin(t * 1.3) * 34, own.y + Math.cos(t * 0.9) * 26]
      : [mix(side, wait, smooth((t - 105) / 22)), 330]
    // Then they lie down next to it.
    const rest = [390, 460, 830, 900][i]
    const turn = mix(isBusy ? 0.6 : 0.2, i < 2 ? -1.35 : 1.35, away)
    const tip: Point = [mix(x, rest, away), mix(y, GROUND_Y - 14, away)]
    putTool(on, style, tip, 0.95, turn)
  })
  if (t <= 236) return
  for (const i of range(4)) {
    const part = ((t - 236 + i * 19) % 76) / 76
    on.put("spark", 590 + i * 34 + Math.sin(t / 10 + i) * 8, 440 - part * 130, {
      size: 0.8,
      turn: t / 20,
      alpha: 1 - part ** 3,
    })
  }
}

const drawEnd = (on: On, s: War) => {
  if (s.t < 140) drawRip(on, s)
  if (s.t >= 60) {
    for (const i of range(30)) {
      const fallen = (s.t - 60) * (1.6 + (i % 5) * 0.5) * 1.6
      const y = -40 - ((i * 53) % 300) + fallen
      // They stay where they come down.
      const floor = GROUND_Y - 4 + (i % 4) * 5
      const x = ((i * 97) % PAGE_WIDTH) + Math.sin(Math.min(y, floor) / 40) * 30
      on.put("scrap", x, Math.min(y, floor), {
        turn: Math.min(y, floor) / 60 + i,
        tint: SCRAPS[i % SCRAPS.length],
      })
    }
  }
  if (s.t >= 105) drawLittle(on, s)
}

/** `low` can be in the ground, where nothing of it is seen. */
const drawAll = (low: On, on: On, s: War) => {
  if (s.mood === "end") return drawEnd(on, s)
  if (s.mood === "intro") return drawIntro(on, s)
  drawDive(low, s)
  drawTiger(low, s)
  drawHole(on, s)
  drawCrown(on, s)
  drawYell(on, s)
  const isBehind = ({ kind }: Thing) => kind === "bob" || kind === "paw"
  const things = [
    ...s.things.filter(isBehind),
    ...s.things.filter((one) => !isBehind(one)),
  ]
  for (const one of things) drawThing(on, one)
}

/** Whether what is between two states is somewhere between them. */
const isAlong = (before: War, now: War) =>
  before.mood === now.mood &&
  before.t <= now.t &&
  before.dive?.stage === now.dive?.stage &&
  before.things.map(({ id }) => id).join() ===
    now.things.map(({ id }) => id).join()

export const createWarArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const [all, tigers, paper] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    Assets.load<Texture>({ src: tigerSheet, data }),
    Assets.load<Texture>({ src: paperSheet, data }),
  ])
  paper.source.addressMode = "repeat"
  const pieces = { ...cut(all, places), ...cut(tigers, tigerPlaces) }
  const stageOf = (): On => createStage(pieces, paper)
  const [under, over] = [stageOf(), stageOf()]
  const [low, stage] = [stageOf(), stageOf()]
  const hole = new Graphics()
  const pages = new Container()
  pages.addChild(under.view, over.view, hole)
  over.view.mask = hole
  const view = new Container()
  const ground = new Graphics()
  ground.rect(LEFT, TOP, RIGHT - LEFT, GROUND_Y - TOP).fill("#ffffff")
  view.addChild(pages, low.view, ground, stage.view)

  /** The page of whoever wins now spreads over the one from before. */
  const showPages = (s: War) => {
    const style = s.mood === "mess" ? s.kid : s.boss
    const { x } = poseOf(s)
    const wide = Math.max(0, (s.clock - s.since) * 46 + 40)
    const isDone = wide > 2000
    under.begin()
    if (!isDone) drawPage(under, s.was, s, x)
    under.end()
    over.begin()
    drawPage(over, style, s, x)
    over.end()
    hole.clear()
    hole.circle(x, 300, Math.min(wide, 2200)).fill("#ffffff")
  }

  return {
    view,
    textures: [all, tigers],
    show(before: War | null, now: War | null, alpha: number) {
      view.visible = now !== null
      if (!now) return
      const s = before && isAlong(before, now) ? blend(before, now, alpha) : now
      const isQuiet = s.mood === "swell" && s.t < TIMES.silence
      pages.visible = s.mood !== "intro" && s.mood !== "end" && !isQuiet
      if (pages.visible) showPages(s)
      const isDeep = s.dive?.stage === "stuck" || s.dive?.stage === "fall"
      low.view.mask = isDeep ? ground : null
      ground.visible = isDeep
      low.begin()
      stage.begin()
      drawAll(low, stage, s)
      low.end()
      stage.end()
    },
  }
}
