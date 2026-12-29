import { boxAround, type Box } from "./box"
import type { Context, Duel, News } from "./duel"
import type { GameEvent } from "./game"
import { GROUND_Y, PAGE_WIDTH } from "./terrain"

/**
 * Morgan's tiger comes apart and puts itself together as something far too big to dodge, with
 * one hole in it. The player has to be where the hole will be: duck or jump through a wall,
 * stand where the gap of a falling bar lands, get inside a rolling ring and run along, be
 * under the column that doesn't stamp. At half health Waldo colors the holes in. But crayon
 * is soft: from then on the player shoots a hole of their own. Its face is always the soft
 * spot, with its red nose.
 */

// ---- What can be tuned
const HP = 490
/** Waldo helps from here on, but not before the last contraption was seen with its holes. */
const HELP_AT = 0.45
/** `self` is when it hits itself: as it falls over, and as the wheel runs into the edge. */
const HURT = { block: 1, head: 2, hub: 3, pop: 6, self: 5 }
export const OW = 40
const WINCE = 26
/** Steps that it stands there as a tiger, wrongly, while its shape tells what comes. */
export const TIGER = { intro: 100, first: 68, helped: 56 }
export const JOIN = 24
export const REEL = 104

export const WALL = {
  half: 62,
  build: 56,
  crayonBuild: 88,
  firstSpeed: 7.8,
  speed: 9,
  helpedSpeed: 9,
  turn: 52,
  edge: 84,
  top: 440,
  second: 62,
  waits: 80,
  plug: 3,
}
/** Heights above the ground of the two holes. Ducked the player is 40 high, and a jump gets its feet to 170. */
export const LOW_HOLE = 58
const WINDOW = { from: 100, to: 290 }
/** The head is a big block: from 130 up as it stands on its head, else over the window. */
const FACE = 280
/** It turns upside down this far from the player, never closer. */
const TURN_AWAY = { near: 280, far: 340 }

export const BAR = {
  long: 600,
  half: 26,
  edge: 1240,
  build: 44,
  lean: 40,
  crayonLean: 64,
  fake: 22,
  fall: 30,
  lie: 22,
  rise: 34,
  gap: 66,
  firstGap: 84,
  dizzy: 46,
  scribble: 26,
  plugs: [200, 420],
  plugGap: 60,
  plug: 4,
}
export const RING = {
  radius: 174,
  half: 17,
  hub: 156,
  edge: 1085,
  build: 40,
  wind: 34,
  speed: 5.6,
  back: 6.4,
  turn: 34,
  open: 0.92,
  plugOpen: 0.86,
  plug: 3,
}
export const STAMP = {
  count: 7,
  tall: 130,
  up: 168,
  build: 34,
  warn: 38,
  helpedWarn: 84,
  slam: 9,
  hold: 15,
  rise: 20,
  plug: 3,
}
/** Which columns come down: 0 the odd ones, 1 the even ones. The last breaks the pattern, and shakes as ever. */
const STAMPS = [0, 1, 0, 0]

// ---- Shifter
export const PARTS = [
  "tail",
  "farFront",
  "farHind",
  "body",
  "nearFront",
  "nearHind",
  "head",
] as const
export const BODY = PARTS.indexOf("body")
export const HEAD = PARTS.indexOf("head")
export type Pose = Readonly<{
  x: number
  y: number
  size: number
  turn: number
}>
type Move = "wall" | "timber" | "wheel" | "stamp"
const MOVES: readonly Move[] = ["wall", "timber", "wheel", "stamp"]
/** With crayon, always in this order, so that it builds up to two walls and the big wheel. */
const LATE: readonly Readonly<{ move: Move; isTwo?: true }>[] = [
  { move: "wall" },
  { move: "timber" },
  { move: "wall", isTwo: true },
  { move: "wheel" },
  { move: "stamp" },
]
export type Side = 1 | -1

export type Wall = Readonly<{
  x: number
  dir: Side
  low: boolean
  stage: "build" | "go" | "turn" | "gone"
  at: number
  left: number
  speed: number
  builds: number
  prank: boolean
  mid: boolean
  plugs: readonly number[] | null
}>
/** `gaps` are how far each gap is from the end that it stands on. */
export type Bar = Readonly<{
  x: number
  dir: Side
  stage: "build" | "lean" | "fall" | "lie" | "rise"
  at: number
  first: boolean
  fake: boolean
  gaps: readonly number[]
  was: readonly number[]
  plugs: readonly number[] | null
  headOnTop: boolean
  guide: boolean
  wide: number
}>
export type Ring = Readonly<{
  x: number
  dir: Side
  stage: "build" | "wind" | "go" | "turn"
  at: number
  left: number
  spin: number
  plugs: readonly number[] | null
}>
export type Stamp = Readonly<{
  stage: "build" | "warn" | "slam" | "hold"
  at: number
  round: number
  order: readonly number[]
  plugs: readonly number[] | null
  was: readonly boolean[]
}>
type Burst = Readonly<{ x: number; y: number; at: number }>
export type Shifter = Readonly<{
  hp: number
  mood: "tiger" | "reel" | "end" | Move
  t: number
  side: Side
  next: Move
  done: number
  isHelped: boolean
  flash: number
  /** How many contraptions there were with crayon, and whether two walls are next. */
  late: number
  isTwo: boolean
  /** Its face: where it looks, and for how long it still hurts. */
  eye: number
  ow: number
  wince: number
  from: readonly Pose[]
  parts: readonly Pose[]
  walls: readonly Wall[]
  bar: Bar | null
  ring: Ring | null
  stamp: Stamp | null
  bursts: readonly Burst[]
}>

export const clamp = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}
/** Goes too far and comes back, as things that snap into place do. */
export const snap = (t: number) => {
  const u = clamp(t, 0, 1) - 1
  return 1 + 2.7 * u * u * u + 1.7 * u * u
}

// ---- Where the shapes of the tiger are. Offsets from its feet, for a tiger that looks to the left.
const K = 0.62
type Place = readonly [number, number, number]
type Figure = Readonly<Record<(typeof PARTS)[number], Place>>
const RIGHT_TIGER: Figure = {
  tail: [180, -136, 0],
  farFront: [25, -36, 0],
  farHind: [109, -36, 0],
  body: [75, -143, 0],
  nearFront: [-17, -36, 0],
  nearHind: [156, -36, 0],
  head: [-102, -161, 0],
}
/** Every wrong tiger looks a bit like the thing it becomes. */
const WRONG: Readonly<Record<Move, Figure>> = {
  // Stacked up like a wall, with its legs in the air.
  wall: {
    nearFront: [-45, -36, 0],
    nearHind: [45, -36, 0],
    head: [0, -165, Math.PI],
    body: [0, -335, 0],
    farFront: [-50, -445, Math.PI],
    farHind: [50, -445, Math.PI],
    tail: [125, -200, 0.4],
  },
  // Its tail is its neck: long and wobbly, like a tree.
  timber: {
    nearFront: [-60, -36, 0],
    farFront: [-20, -36, 0],
    farHind: [25, -36, 0],
    nearHind: [65, -36, 0],
    body: [0, -140, 0],
    tail: [0, -265, 0],
    head: [0, -400, 0.25],
  },
  // A sun: legs all around a face.
  wheel: {
    body: [0, -78, Math.PI],
    head: [0, -215, 0],
    nearFront: [-135, -290, 2.2],
    farFront: [-135, -140, 0.9],
    nearHind: [135, -290, -2.2],
    farHind: [135, -140, -0.9],
    tail: [0, -360, 0],
  },
  // Flat on its back in a row, with the head at the wrong end.
  stamp: {
    body: [0, -78, Math.PI],
    nearFront: [-70, -185, Math.PI],
    farFront: [-25, -185, Math.PI],
    farHind: [25, -185, Math.PI],
    nearHind: [70, -185, Math.PI],
    head: [190, -103, Math.PI],
    tail: [-150, -57, 0],
  },
}
export const homeOf = (side: Side) => (side > 0 ? 1040 : 240)
const figure = (shape: Figure, side: Side, t: number): Pose[] =>
  PARTS.map((part, i) => {
    const [dx, dy, turn] = shape[part]
    // It bobs, and shakes to pieces just before it comes apart.
    return {
      x: homeOf(side) + dx * side,
      y: GROUND_Y + dy * (1 + Math.sin(t / 7) * 0.025),
      size: K,
      turn: turn + Math.sin(t / 9 + i) * 0.05,
    }
  })

// ---- What each contraption is made of
/** What it is made of there. */
export type Color = "orange" | "yellow" | "blue"
type Row = Readonly<{
  id: string
  kind: Kind
  from: number
  to: number
  color: Color
}>
type Kind = "solid" | "head" | "plug"
type Block = Readonly<{
  id: string
  kind: Kind
  boxes: readonly Box[]
  live: boolean
}>
export const rows = (wall: Wall): readonly Row[] =>
  wall.plugs
    ? [
        ...(wall.plugs[0] > 0
          ? [
              {
                id: "0",
                kind: "plug" as const,
                from: 0,
                to: LOW_HOLE,
                color: "blue" as const,
              },
            ]
          : []),
        {
          id: "a",
          kind: "solid",
          from: LOW_HOLE,
          to: WINDOW.from,
          color: "orange",
        },
        ...(wall.plugs[1] > 0
          ? [
              {
                id: "1",
                kind: "plug" as const,
                from: WINDOW.from,
                to: WINDOW.to,
                color: "blue" as const,
              },
            ]
          : []),
        { id: "h", kind: "head", from: WINDOW.to, to: WALL.top, color: "blue" },
      ]
    : wall.low
      ? [
          { id: "a", kind: "solid", from: LOW_HOLE, to: 130, color: "orange" },
          { id: "h", kind: "head", from: 130, to: FACE, color: "blue" },
          { id: "b", kind: "solid", from: FACE, to: WALL.top, color: "yellow" },
        ]
      : [
          { id: "a", kind: "solid", from: 0, to: WINDOW.from, color: "orange" },
          {
            id: "h",
            kind: "head",
            from: WINDOW.to,
            to: WALL.top,
            color: "blue",
          },
        ]

/** With crayon it leans for longer: there is something to shoot first. */
const leanOf = (plugs: Bar["plugs"]) => (plugs ? BAR.crayonLean : BAR.lean)
/** From 0 upright to a quarter turn lying down. Negative on the other side. */
const barTurn = ({ stage, at, fake, dir, plugs }: Bar) => {
  const down = Math.PI / 2
  if (stage === "lean") {
    // It leans over to where it falls. As a joke it first leans the other way.
    const other = fake && at < BAR.fake
    const t = other
      ? Math.sin((at / BAR.fake) * Math.PI)
      : smooth((at - (fake ? BAR.fake : 0)) / leanOf(plugs))
    return dir * (other ? -0.16 * t : 0.1 * t) + Math.sin(at * 1.1) * 0.012
  }
  if (stage === "fall") return dir * mix(0.1, down, (at / BAR.fall) ** 2.2)
  if (stage === "lie") return dir * down
  if (stage === "rise") return -dir * down * (1 - smooth(at / BAR.rise))
  return 0
}
/** Lying there after the second fall, and seeing stars. */
export const isDizzy = ({ stage, at }: Bar) => stage === "lie" && at >= BAR.lie
export const barPoint = (bar: Bar, along: number, across = 0) => {
  const turn = barTurn(bar),
    sin = Math.sin(turn),
    cos = Math.cos(turn)
  return {
    x: bar.x + along * sin + across * cos,
    y: GROUND_Y - BAR.half - along * cos + across * sin,
  }
}
export const barGaps = (bar: Bar) =>
  bar.stage === "lean"
    ? bar.gaps.map((to, i) => mix(bar.was[i], to, smooth(bar.at / 16)))
    : bar.stage === "build" || bar.stage === "fall" || bar.stage === "lie"
      ? bar.gaps
      : bar.was

/** The pieces between the gaps. */
export const barEnds = (bar: Bar): [number, number][] => {
  const half = bar.wide,
    cuts = [
      0,
      ...barGaps(bar)
        .toSorted((a, b) => a - b)
        .flatMap((g) => [g - half, g + half]),
      BAR.long,
    ]
  return Array.from({ length: cuts.length / 2 }, (_, i) => [
    cuts[i * 2],
    cuts[i * 2 + 1],
  ])
}

/** The ring rolls without slipping, so that a hole comes down at the same place each time. */
export const ringAngle = (ring: Ring) => ring.spin + ring.x / RING.hub
export const ringPoint = (
  ring: Ring,
  angle: number,
  r: number = RING.radius,
) => ({
  x: ring.x + Math.cos(angle) * r,
  y: GROUND_Y - RING.hub + Math.sin(angle) * r,
})
const away = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

export const columnWidth = PAGE_WIDTH / STAMP.count
export const columnX = (i: number) => (i + 0.5) * columnWidth
export const comesDown = (stamp: Stamp, i: number) =>
  stamp.plugs ? true : i % 2 === STAMPS[stamp.round]
export const stampY = (stamp: Stamp, i: number) => {
  const low = GROUND_Y - STAMP.tall / 2
  if (stamp.stage === "slam")
    return comesDown(stamp, i)
      ? mix(STAMP.up - 14, low, (stamp.at / STAMP.slam) ** 2)
      : STAMP.up
  if (stamp.stage === "hold") return comesDown(stamp, i) ? low : STAMP.up
  if (stamp.stage === "warn") {
    const risen = stamp.was[i]
      ? mix(low, STAMP.up, smooth(stamp.at / STAMP.rise))
      : STAMP.up
    return (
      risen -
      (comesDown(stamp, i) ? 14 * smooth((stamp.at - STAMP.rise) / 14) : 0)
    )
  }
  return mix(-120, STAMP.up, snap((stamp.at - i * 2) / 20))
}

/** All around the ring, with how far each is from the middle of both holes. */
const RING_PIECES = Array.from({ length: 48 }, (_, i) => {
  const a = i * (Math.PI / 24)
  return { a, first: away(a, 0), second: away(a, Math.PI) }
})
/** The holes are open until Waldo has colored them in. */
export const crayonDone = 62
/** It doesn't stop bullets before it is drawn as big as it is. */
const unseen = ({ stage, at }: Readonly<{ stage: string; at: number }>) =>
  stage === "build" && at < 12
const blocks = (s: Shifter): Block[] => {
  const all: Block[] = []
  s.walls.forEach((wall, w) => {
    if (wall.stage === "gone" || unseen(wall)) return
    for (const { id, kind, from, to } of rows(wall))
      if (kind !== "plug" || wall.stage !== "build" || wall.at >= crayonDone)
        all.push({
          id: `w${w}${id}`,
          kind: kind === "head" && w > 0 ? "solid" : kind,
          live: wall.stage === "go",
          boxes: [
            {
              left: wall.x - WALL.half + 5,
              width: WALL.half * 2 - 10,
              top: GROUND_Y - to + 5,
              height: to - from - 10,
            },
          ],
        })
  })
  if (s.bar && !unseen(s.bar)) {
    const bar = s.bar,
      gaps = barGaps(bar),
      half = bar.wide,
      live = bar.stage !== "build" && !isDizzy(bar)
    const headAt = bar.headOnTop ? BAR.long - 60 : 60
    all.push({
      id: "bh",
      kind: "head",
      live: false,
      boxes: [
        boxAround(barPoint(bar, headAt).x, barPoint(bar, headAt).y, 124, 124),
      ],
    })
    // Just as long as each piece is drawn, so that a gap is as wide as it looks.
    const along = (from: number, to: number) => {
      const count = Math.max(1, Math.ceil((to - from - 40) / 25) + 1)
      return Array.from({ length: count }, (_, i) => {
        const at = barPoint(
          bar,
          count > 1
            ? mix(from + 20, to - 20, i / (count - 1))
            : (from + to) / 2,
        )
        return boxAround(at.x, at.y, 40, 40)
      })
    }
    const ends = barEnds(bar),
      solid = ends.flatMap(([from, to]) => along(from, to)),
      plugs = gaps.map((gap, i) =>
        bar.plugs && bar.plugs[i] > 0 ? along(gap - half, gap + half) : [],
      )
    plugs.forEach((boxes, i) => {
      if (boxes.length > 0) all.push({ id: `b${i}`, kind: "plug", live, boxes })
    })
    all.push({ id: "bs", kind: "solid", live, boxes: solid })
  }
  if (s.ring && !unseen(s.ring)) {
    const ring = s.ring,
      live = ring.stage !== "build" && ring.stage !== "wind",
      turn = ringAngle(ring)
    all.push({
      id: "rh",
      kind: "head",
      live: false,
      boxes: [boxAround(ring.x, GROUND_Y - RING.hub, 136, 136)],
    })
    const solid: Box[] = [],
      plugs: Box[][] = [[], []]
    for (const { a, first, second } of RING_PIECES) {
      const at = ringPoint(ring, a + turn),
        box = boxAround(at.x, at.y, 27, 27)
      if (first < (ring.plugs ? RING.plugOpen : RING.open) + 0.06) {
        if (ring.plugs && ring.plugs[0] > 0) plugs[0].push(box)
      } else if (ring.plugs && second < RING.plugOpen + 0.06) {
        if (ring.plugs[1] > 0) plugs[1].push(box)
      } else solid.push(box)
    }
    plugs.forEach((boxes, i) => {
      if (boxes.length > 0) all.push({ id: `r${i}`, kind: "plug", live, boxes })
    })
    all.push({ id: "rs", kind: "solid", live, boxes: solid })
  }
  if (s.stamp)
    for (let i = 0; i < STAMP.count; i += 1) {
      const crayon = s.stamp.plugs?.[i]
      if (crayon === 0) continue
      all.push({
        id: `s${i}`,
        kind:
          crayon && crayon > 0
            ? "plug"
            : s.stamp.order[i] === 6
              ? "head"
              : "solid",
        live: s.stamp.stage === "slam" || s.stamp.stage === "hold",
        boxes: [
          boxAround(
            columnX(i),
            stampY(s.stamp, i),
            columnWidth - 20,
            STAMP.tall - 8,
          ),
        ],
      })
    }
  return all
}

// ---- Starting things
const begin = (s: Shifter, move: Move, { roll }: Context): Shifter => {
  const base = {
    ...s,
    mood: move,
    t: 0,
    from: s.parts,
    done: s.done + 1,
    late: s.late + Number(s.isHelped),
  }
  const { side, isHelped } = s,
    dir = -side as Side
  if (move === "wall") {
    const wall: Wall = {
      x: side > 0 ? PAGE_WIDTH - WALL.edge : WALL.edge,
      dir,
      low: roll(2) === 0,
      stage: "build",
      at: 0,
      left: isHelped ? 1 : 2,
      builds: isHelped ? WALL.crayonBuild : WALL.build,
      speed: isHelped
        ? WALL.helpedSpeed
        : s.done === 0
          ? WALL.firstSpeed
          : WALL.speed,
      prank: false,
      mid: false,
      plugs: isHelped ? [WALL.plug, WALL.plug] : null,
    }
    const { isTwo } = s
    return {
      ...base,
      walls: isTwo
        ? [
            wall,
            {
              ...wall,
              x: PAGE_WIDTH - wall.x,
              dir: side,
              at: -WALL.second,
              // It stands there pale until the first is gone, so that nobody is caught between the two in a corner.
              builds: wall.builds + WALL.waits,
            },
          ]
        : [wall],
    }
  }
  if (move === "timber") {
    const gaps = isHelped ? BAR.plugs : [170 + roll(4) * 95]
    return {
      ...base,
      bar: {
        x: side > 0 ? BAR.edge : PAGE_WIDTH - BAR.edge,
        dir,
        stage: "build",
        at: 0,
        first: !isHelped,
        fake: false,
        gaps,
        was: gaps,
        plugs: isHelped ? gaps.map(() => BAR.plug) : null,
        headOnTop: false,
        guide: s.done < MOVES.length,
        wide: isHelped
          ? BAR.plugGap
          : s.done < MOVES.length
            ? BAR.firstGap
            : BAR.gap,
      },
    }
  }
  if (move === "wheel") {
    // Where the hole comes down, not under the ring as it stands.
    const spot = side > 0 ? 380 + roll(5) * 90 : 900 - roll(5) * 90
    return {
      ...base,
      ring: {
        x: side > 0 ? RING.edge : PAGE_WIDTH - RING.edge,
        dir,
        stage: "build",
        at: 0,
        left: 2,
        spin: Math.PI / 2 - spot / RING.hub,
        plugs: isHelped ? [RING.plug, RING.plug] : null,
      },
    }
  }
  const head = 1 + roll(STAMP.count - 2),
    order = Array.from(
      { length: STAMP.count },
      (_, i) => (i + STAMP.count + 6 - head) % STAMP.count,
    )
  return {
    ...base,
    stamp: {
      stage: "build",
      at: 0,
      round: 0,
      order,
      plugs: isHelped ? crayons(roll) : null,
      was: order.map(() => false),
    },
  }
}
/** Three columns of crayon, spread out so that one is always near. -1 is no crayon. */
const crayons = (roll: Context["roll"]) => {
  const first = roll(3)
  return Array.from({ length: STAMP.count }, (_, i) =>
    i === first || i === first + 2 || i === first + 4 ? STAMP.plug : -1,
  )
}

const beTiger = (s: Shifter, side: Side): Shifter => {
  // Each once with its hole. Then, with crayon, in a fixed order.
  const late = LATE[s.late % LATE.length],
    next = s.isHelped ? late.move : MOVES[s.done % MOVES.length]
  return {
    ...s,
    mood: "tiger",
    t: 0,
    side,
    next,
    isTwo: s.isHelped && !!late.isTwo,
    from: s.parts,
    walls: [],
    bar: null,
    ring: null,
    stamp: null,
  }
}

// ---- One step of each
const stepWall = (wall: Wall, playerX: number): Wall => {
  const at = wall.at + 1
  if (wall.stage === "gone") return wall
  if (wall.stage === "build")
    return at >= wall.builds ? { ...wall, stage: "go", at: 0 } : { ...wall, at }
  if (wall.stage === "turn") {
    if (at < WALL.turn) return { ...wall, at }
    return {
      ...wall,
      stage: "go",
      at: 0,
      mid: false,
      prank: wall.mid ? false : wall.prank,
    }
  }
  const x = wall.x + wall.dir * wall.speed * smooth(at / 10 + 0.3)
  const ahead = (playerX - x) * wall.dir
  if (wall.prank && ahead > TURN_AWAY.near && ahead < TURN_AWAY.far)
    return { ...wall, x, stage: "turn", at: 0, mid: true, low: !wall.low }
  const out = wall.dir > 0 ? x >= PAGE_WIDTH - WALL.edge : x <= WALL.edge
  if (!out) return { ...wall, x, at }
  return wall.left > 1
    ? {
        ...wall,
        x,
        stage: "turn",
        at: 0,
        left: wall.left - 1,
        speed: WALL.speed,
        dir: -wall.dir as Side,
        low: !wall.low,
        // It comes back the other way up, and once more changes its mind right in front of the player.
        prank: !wall.plugs,
        plugs: wall.plugs ? [WALL.plug, WALL.plug] : null,
      }
    : { ...wall, x, stage: "gone", at: 0 }
}

/** Null when it lies there for the second time. */
const stepBar = (
  bar: Bar,
  { player, roll }: Context,
  later: boolean,
): Bar | null => {
  const at = bar.at + 1,
    on = (stage: Bar["stage"], more: Partial<Bar> = {}): Bar => ({
      ...bar,
      stage,
      at: 0,
      ...more,
    })
  if (bar.stage === "build")
    return at >= BAR.build ? on("lean", { was: bar.gaps }) : { ...bar, at }
  if (bar.stage === "lean")
    return at >= leanOf(bar.plugs) + (bar.fake ? BAR.fake : 0)
      ? on("fall")
      : { ...bar, at }
  if (bar.stage === "fall") return at >= BAR.fall ? on("lie") : { ...bar, at }
  if (bar.stage === "lie") {
    if (at < BAR.lie + (bar.first ? 0 : BAR.dizzy)) return { ...bar, at }
    if (!bar.first) return null
    // Now it stands on its other end.
    const was = bar.gaps.map((gap) => BAR.long - gap)
    return on("rise", {
      x: bar.x + bar.dir * BAR.long,
      first: false,
      was,
      gaps: was,
      headOnTop: !bar.headOnTop,
      guide: false,
    })
  }
  if (at < BAR.rise) return { ...bar, at }
  // Upright again: the gap slides somewhere else, and it leans over to wherever the player is.
  const others = [170, 265, 360, 455].filter(
    (gap) => Math.abs(gap - bar.was[0]) > 80,
  )
  const gaps = bar.plugs ? bar.was : [others[roll(others.length)]]
  return on("lean", { gaps, dir: player.x < bar.x ? -1 : 1, fake: later })
}

const stepRing = (ring: Ring): Ring | null => {
  const at = ring.at + 1
  if (ring.stage === "build")
    return at >= RING.build
      ? { ...ring, stage: "wind", at: 0 }
      : { ...ring, at }
  if (ring.stage === "wind")
    return at >= RING.wind
      ? { ...ring, stage: "go", at: 0 }
      : { ...ring, at, x: ring.x - ring.dir * 0.7 }
  if (ring.stage === "turn")
    return at >= RING.turn ? { ...ring, stage: "go", at: 0 } : { ...ring, at }
  const x =
    ring.x +
    ring.dir * (ring.left > 1 ? RING.speed : RING.back) * smooth(at / 24 + 0.15)
  const out = ring.dir > 0 ? x >= RING.edge : x <= PAGE_WIDTH - RING.edge
  if (!out) return { ...ring, x, at }
  return ring.left > 1
    ? {
        ...ring,
        x,
        stage: "turn",
        at: 0,
        left: ring.left - 1,
        dir: -ring.dir as Side,
      }
    : null
}

const stepStamp = (stamp: Stamp, { roll }: Context): Stamp | null => {
  const at = stamp.at + 1,
    on = (stage: Stamp["stage"], more: Partial<Stamp> = {}): Stamp => ({
      ...stamp,
      stage,
      at: 0,
      ...more,
    })
  if (stamp.stage === "build")
    return at >= STAMP.build ? on("warn") : { ...stamp, at }
  if (stamp.stage === "warn")
    return at >= (stamp.plugs ? STAMP.helpedWarn : STAMP.warn)
      ? on("slam")
      : { ...stamp, at }
  if (stamp.stage === "slam")
    return at >= STAMP.slam ? on("hold") : { ...stamp, at }
  if (at < STAMP.hold) return { ...stamp, at }
  if (stamp.round + 1 >= (stamp.plugs ? 2 : STAMPS.length)) return null
  return on("warn", {
    round: stamp.round + 1,
    was: stamp.order.map((_, i) => comesDown(stamp, i)),
    plugs: stamp.plugs ? crayons(roll) : null,
  })
}

/** Where the shapes of the tiger go. In a contraption they sit on it, as if it was made of them. */
const poses = (s: Shifter): Pose[] => {
  if (s.mood === "reel")
    return PARTS.map((part, i) => {
      // A heap.
      const x = homeOf(s.side) + (i - 3) * 46 * s.side
      return {
        x,
        y: GROUND_Y - (part === "head" ? 92 : part === "body" ? 66 : 34),
        size: K,
        turn:
          [1.5, 1.6, -1.4, 0.3, 1.2, -1.7, 2.6][i] +
          Math.sin(s.t / 5 + i) * 0.08,
      }
    })
  const tiger = figure(
    s.done === 0 || s.mood === "end" ? RIGHT_TIGER : WRONG[s.next],
    s.side,
    s.t,
  )
  if (s.walls.length > 0)
    return PARTS.map((part, i) => {
      const second =
          s.walls.length > 1 &&
          (part === "body" || part === "tail" || i % 2 === 1),
        wall = s.walls[second ? 1 : 0]
      const x = wall.x,
        up = (h: number) => GROUND_Y - h,
        flipped = !wall.plugs && wall.low,
        run = wall.stage === "go" ? Math.sin(wall.at / 2.2 + i * 1.6) * 0.5 : 0
      if (part === "head")
        return {
          x,
          y: up(flipped ? 205 : 365),
          size: 0.47,
          turn: flipped ? Math.PI : 0,
        }
      if (part === "body")
        return {
          x,
          y: up(second ? 365 : 360),
          size: 0.42,
          turn: flipped ? Math.PI : 0,
        }
      if (part === "tail")
        return {
          x: x - wall.dir * 80,
          y: up(flipped ? 360 : second ? 350 : 50),
          size: 0.5,
          turn: run * 0.4,
        }
      const place = [0, -45, -15, 0, 15, 45][i]
      return {
        x: x + place,
        y: up(flipped || wall.plugs ? 470 : 28),
        size: 0.5,
        turn: (flipped || wall.plugs ? Math.PI : 0) + run,
      }
    })
  if (s.bar) {
    const bar = s.bar,
      turn = barTurn(bar),
      on = (
        along: number,
        across: number,
        size: number,
        more: number,
      ): Pose => ({
        ...barPoint(bar, bar.headOnTop ? BAR.long - along : along, across),
        size,
        turn: turn * s.side + more,
      })
    return [
      on(585, 0, 0.5, 0),
      on(150, -44, 0.42, 1.57),
      on(150, 44, 0.42, -1.57),
      on(560, 0, 0.27, 0),
      on(20, -50, 0.42, 1.57),
      on(20, 50, 0.42, -1.57),
      on(60, 0, 0.47, 0),
    ]
  }
  if (s.ring) {
    const { x } = s.ring,
      y = GROUND_Y - RING.hub,
      a = ringAngle(s.ring)
    return PARTS.map((part, i) => {
      if (part === "head")
        return { x, y, size: 0.52, turn: Math.sin(s.t / 12) * 0.15 }
      if (part === "body") return { x, y: y - 10, size: 0.3, turn: a * s.side }
      const angle = a + i * 1.25,
        r = part === "tail" ? 100 : 92
      return {
        x: x + Math.cos(angle) * r,
        y: y + Math.sin(angle) * r,
        size: 0.36,
        turn: (angle - Math.PI / 2) * s.side,
      }
    })
  }
  if (s.stamp) {
    const stamp = s.stamp
    return PARTS.map((part, i) => {
      const column = stamp.order.indexOf(i)
      return {
        x: columnX(column),
        y: stampY(stamp, column),
        size: part === "head" ? 0.46 : 0.36,
        turn: 0,
      }
    })
  }
  return tiger
}
const settle = (s: Shifter): Shifter => {
  const t = smooth(s.t / JOIN),
    to = poses(s)
  // They fly apart in arcs, one a bit after the other.
  const parts = to.map((pose, i) => {
    const from = s.from[i],
      hop = Math.sin(t * Math.PI) * (40 + ((i * 37) % 90))
    return t >= 1
      ? pose
      : {
          x: mix(from.x, pose.x, t),
          y: mix(from.y, pose.y, t) - hop,
          size: mix(from.size, pose.size, t),
          turn:
            mix(from.turn, pose.turn, t) +
            Math.sin(t * Math.PI) * (i % 2 ? 1 : -1),
        }
  })
  return { ...s, parts }
}

const ouch = (s: Shifter): Shifter => ({
  ...s,
  hp: Math.max(0, s.hp - HURT.self),
  ow: OW,
})
const step = (before: Shifter, context: Context): Shifter => {
  const s: Shifter = {
    ...before,
    t: before.t + 1,
    flash: Math.max(0, before.flash - 1),
    ow: Math.max(0, before.ow - 1),
    wince: Math.max(0, before.wince - 1),
    eye: context.player.x,
    bursts: before.bursts
      .filter((b) => b.at < 34)
      .map((b) => ({ ...b, at: b.at + 1 })),
  }
  const farSide: Side = context.player.x < PAGE_WIDTH / 2 ? 1 : -1
  if (s.mood === "end") return settle(s)
  // It has had enough, and at last is put together as it was asked for.
  if (s.hp <= 0)
    return settle({
      ...s,
      mood: "end",
      t: 0,
      side: farSide,
      from: s.parts,
      walls: [],
      bar: null,
      ring: null,
      stamp: null,
    })
  // Never before the last of them has stamped twice.
  if (
    !s.isHelped &&
    s.hp <= HP * HELP_AT &&
    (s.done > MOVES.length || (s.stamp && s.stamp.round >= 2))
  )
    return settle({
      ...s,
      isHelped: true,
      mood: "reel",
      t: 0,
      side: farSide,
      from: s.parts,
      walls: [],
      bar: null,
      ring: null,
      stamp: null,
    })
  if (s.mood === "reel") return settle(s.t >= REEL ? beTiger(s, s.side) : s)
  if (s.mood === "tiger")
    return settle(
      s.t >=
        (s.done === 0 ? TIGER.intro : s.isHelped ? TIGER.helped : TIGER.first)
        ? begin(s, s.next, context)
        : s,
    )
  if (s.walls.length > 0) {
    const walls = s.walls.map((wall) => stepWall(wall, context.player.x))
    return settle(
      walls.every(({ stage }) => stage === "gone")
        ? beTiger(s, walls.at(-1)!.x > PAGE_WIDTH / 2 ? 1 : -1)
        : { ...s, walls },
    )
  }
  if (s.bar) {
    const bar = stepBar(s.bar, context, s.done > MOVES.length)
    const lands = bar?.stage === "lie" && bar.at === 0
    return settle(
      bar
        ? { ...(lands ? ouch(s) : s), bar }
        : beTiger(s, s.bar.x + s.bar.dir * BAR.long > PAGE_WIDTH / 2 ? 1 : -1),
    )
  }
  if (s.ring) {
    const ring = stepRing(s.ring)
    const bumps = !ring || (ring.stage === "turn" && ring.at === 0),
      now = bumps ? ouch(s) : s
    return settle(
      ring
        ? { ...now, ring }
        : beTiger(now, s.ring.x > PAGE_WIDTH / 2 ? 1 : -1),
    )
  }
  if (s.stamp) {
    const stamp = stepStamp(s.stamp, context)
    return settle(stamp ? { ...s, stamp } : beTiger(s, farSide))
  }
  return settle(s)
}

/** The tiger itself, while it stands there wrongly or lies in a heap. */
const flesh = (s: Shifter) =>
  s.mood !== "tiger" && s.mood !== "reel"
    ? []
    : [
        { id: "head", box: boxAround(s.parts[6].x, s.parts[6].y, 150, 150) },
        { id: "body", box: boxAround(s.parts[3].x, s.parts[3].y, 190, 120) },
        ...[0, 1, 2, 4, 5].map((i) => ({
          id: "leg",
          box: boxAround(s.parts[i].x, s.parts[i].y, 40, 74),
        })),
      ]

const less = (all: readonly number[], at: number) =>
  all.map((v, i) => (i === at ? v - 1 : v))
const hit = (
  s: Shifter,
  id: string,
  shot: Readonly<{ x: number; y: number }> = { x: PAGE_WIDTH / 2, y: 0 },
): Shifter => {
  const hurtBy = (by: number, more: Partial<Shifter> = {}): Shifter => ({
    ...s,
    ...more,
    hp: Math.max(0, s.hp - by),
    flash: 5,
  })
  if (id === "head") return hurtBy(HURT.head)
  const block = blocks(s).find((one) => one.id === id)
  if (block?.kind === "head") return hurtBy(id === "rh" ? HURT.hub : HURT.head)
  if (block?.kind !== "plug") return hurtBy(HURT.block)
  const i = Number(id.at(-1)),
    w = Number(id[1])
  const left =
    id[0] === "w"
      ? s.walls[w].plugs![i]
      : id[0] === "b"
        ? s.bar!.plugs![i]
        : id[0] === "r"
          ? s.ring!.plugs![i]
          : s.stamp!.plugs![i]
  const more: Partial<Shifter> =
    id[0] === "w"
      ? {
          walls: s.walls.map((wall, at) =>
            at === w ? { ...wall, plugs: less(wall.plugs!, i) } : wall,
          ),
        }
      : id[0] === "b"
        ? { bar: { ...s.bar!, plugs: less(s.bar!.plugs!, i) } }
        : id[0] === "r"
          ? { ring: { ...s.ring!, plugs: less(s.ring!.plugs!, i) } }
          : { stamp: { ...s.stamp!, plugs: less(s.stamp!.plugs!, i) } }
  if (left > 1) return hurtBy(HURT.block, more)
  return hurtBy(HURT.pop, {
    ...more,
    wince: WINCE,
    bursts: [...s.bursts, { x: shot.x, y: shot.y, at: 0 }],
  })
}

/** What was not so before, and is now. */
const news = (before: Shifter, after: Shifter): News => {
  const events: GameEvent[] = []
  const starts = (mood: Shifter["mood"]) =>
    after.mood === mood && before.mood !== mood
  const isNow = (check: (s: Shifter) => boolean) =>
    check(after) && !check(before)
  const hasPopped = after.bursts.some(({ at }) => at === 1)
  const isBuilding =
    after.mood !== before.mood && !["tiger", "reel"].includes(after.mood)
  if (isBuilding) events.push("rustle")
  if (starts("tiger")) events.push("rustle")
  if (starts("reel")) events.push("reel")
  const isColoring = (s: Shifter) =>
    (s.mood === "reel" && s.t > 26) ||
    (s.isHelped &&
      s.mood !== "tiger" &&
      s.mood !== "end" &&
      s.mood !== "reel" &&
      s.t > 10) ||
    (s.stamp?.plugs != null && s.stamp.stage === "warn")
  if (isNow(isColoring)) events.push("scribble")
  after.walls.forEach((wall, i) => {
    const was = before.walls[i]
    if (was && was.stage !== wall.stage) {
      if (wall.stage === "go") events.push("charge")
      if (wall.stage === "turn") events.push("rustle")
    }
  })
  if (isNow(({ bar }) => bar?.stage === "lean")) events.push("creak")
  if (isNow(({ bar }) => bar?.stage === "lie")) events.push("crash")
  if (isNow(({ ring }) => ring?.stage === "go")) events.push("growl")
  if (after.ow > before.ow) events.push(before.ring ? "crash" : "smack")
  if (isNow(({ stamp }) => stamp?.stage === "hold")) events.push("slam")
  if (hasPopped) events.push("pop")
  if (isNow((s) => s.mood === "end" && s.t > JOIN)) events.push("smack")
  const beat =
    before.done === 0 && after.t === 1 && after.mood === "tiger"
      ? "normal"
      : starts("tiger") && !after.isHelped
        ? "front"
        : starts("reel")
          ? "holes"
          : hasPopped
            ? "colored"
            : isNow(({ walls }) => walls.length > 1)
              ? "twoOfThem"
              : isNow((s) => s.mood === "end" && s.t > JOIN)
                ? "atLast"
                : undefined
  return { events, beat }
}

/** Where they overlap, what is worth most is hit. */
const RANK: Readonly<Record<Kind, number>> = { head: 0, plug: 1, solid: 2 }
const start = figure(RIGHT_TIGER, 1, 0)
/** For so long the right one stands there. */
export const END_STEPS = 140

export const SHIFTER: Duel<Shifter> = {
  create: () => ({
    hp: HP,
    mood: "tiger",
    t: 0,
    side: 1,
    next: "wall",
    done: 0,
    isHelped: false,
    flash: 0,
    late: 0,
    isTwo: false,
    eye: 260,
    ow: 0,
    wince: 0,
    from: start,
    parts: start,
    walls: [],
    bar: null,
    ring: null,
    stamp: null,
    bursts: [],
  }),
  step,
  hazards: (s) =>
    blocks(s)
      .filter(({ live }) => live)
      .flatMap(({ boxes }) => boxes),
  targets: (s) =>
    s.mood === "end"
      ? []
      : [
          ...flesh(s),
          ...blocks(s)
            .toSorted((a, b) => RANK[a.kind] - RANK[b.kind])
            .flatMap(({ id, boxes }) => boxes.map((box) => ({ id, box }))),
        ],
  hit,
  // It isn't over before it is a tiger again.
  health: (s) =>
    s.mood === "end" && s.t >= END_STEPS ? 0 : Math.max(1, s.hp) / HP,
  land: () => ({ pits: [], platforms: [] }),
  news,
}
