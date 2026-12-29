import { Assets, type Texture } from "pixi.js"
import places from "@/assets/moon/house.json"
import sheet from "@/assets/moon/house.webp"
import {
  ease,
  FIST,
  fistAt,
  FLOOD,
  HOP,
  isInSpace,
  isTurned,
  LEG,
  mix,
  onHouse,
  ORBIT,
  PIVOT,
  orbitsOf,
  PUNCH,
  RAM,
  SIT,
  surfaceOf,
  tubsOf,
  WARN,
  waterOf,
  type House,
  type ThingKind,
} from "@/src/sim/house"
import { CEILING_Y, flipY, GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { blend } from "./blend"
import { plain } from "./kids"
import { bend, range, shake } from "./shapes"
import { createStage, cut, type Point, type Stage } from "./stage"

type Piece = keyof typeof places
type On = Stage<Piece>
type Spot = Readonly<{ x: number; y: number }>

/** The paintings are of the house as it stood on the moon, and this large in the fight. */
const SIZE = 0.95
/** It was larger as long as it only stood there. */
const STOOD = 1.28 / SIZE
const INK = "#1f1c26"
const CARPET = "#b8394a"
const CARPET_LIGHT = "#ec8a86"
const WATER = "#4aa3cf"
const RED = 0xffb9b0
const DANGER = "#e0202b"
const PAST = 90

/** Its towers, by where they stand on it and which arm they are. */
const TOWERS = [
  { name: "sideLeft", x: -196, tall: 212 },
  { name: "sideRight", x: 196, tall: 240 },
] as const
const FISTS = [
  { name: "fistLeft", x: -104, arm: -1 },
  { name: "fistRight", x: 112, arm: 1 },
] as const
/** As a fist, a tower is only so tall, or it wouldn't fit on the page. */
const FIST_TALL = 185
const FULL_TALL = 285
const HIPS = [-118, 118]
const EYES = [-21, 21]
const THINGS: Readonly<Record<ThingKind, { piece: Piece; size: number }>> = {
  lamp: { piece: "pane", size: 0.95 },
  duck: { piece: "duck", size: 0.72 },
  toilet: { piece: "toilet", size: 0.58 },
  sofa: { piece: "sofa", size: 0.46 },
  piano: { piece: "piano", size: 0.48 },
}

/** On the ground, under what comes down there. */
const mark = (on: On, x: number, wide: number, part: number) => {
  const points = range(19).map((i): Point => {
    const turn = (i / 18) * Math.PI * 2
    return [x + Math.cos(turn) * wide, GROUND_Y + 5 + Math.sin(turn) * 9]
  })
  on.cuts([plain(points, DANGER, 0.2 + 0.45 * part)])
}

const drawLegs = (on: On, s: House, time: number, grown: number) => {
  if (grown < 0.05) return
  const kicks = isTurned(s) || isInSpace(s) || s.mood === "right"
  HIPS.forEach((side, i) => {
    const hip = onHouse(s, side, -4)
    const kick = kicks ? Math.sin(time / 7 + i * 2.4) * 30 : 0
    const end = onHouse(s, side + kick, LEG * grown)
    const foot = { x: end.x, y: kicks ? end.y : Math.min(end.y, GROUND_Y) }
    const long = Math.hypot(foot.x - hip.x, foot.y - hip.y)
    if (long < 8) return
    const out =
      (i ? 1 : -1) * Math.max(0, LEG * s.size - long) * 0.9 * grown ** 2
    const [c, n] = [Math.cos(s.turn), Math.sin(s.turn)]
    // The ankle, as the paw is painted from its sole.
    const up = Math.min(long, 38 * s.size)
    const ankle: Point = [foot.x + up * n, foot.y - up * c]
    const knee: Point = [
      (hip.x + ankle[0]) / 2 + out * c * 2,
      (hip.y + ankle[1]) / 2 + out * n * 2,
    ]
    const path = bend([hip.x, hip.y], knee, ankle)
    on.tube(path, 30 * s.size, "#e8dcc4", "#fff8ea")
    on.put("paw", foot.x, foot.y, { size: 1.05 * s.size, turn: s.turn })
  })
}

/** An arm of carpet, which its fist is on the end of. */
const drawArm = (on: On, s: House, index: number, tint: number) => {
  const { name, x, arm } = FISTS[index]
  const fist = fistAt(s)
  const isUsed = s.mood === "punch" && s.arm === arm && fist.part > 0
  const home = onHouse(s, x * SIZE, -70 * SIZE)
  if (!isUsed) {
    on.put(name, home.x, home.y, {
      size: SIZE * s.size,
      high: (FULL_TALL - 70) / FULL_TALL,
      turn: s.turn,
      tint,
    })
    return
  }
  const { part } = fist
  const root = { x: s.aim, y: fist.y + FIST.high / 2 - FIST_TALL }
  const at =
    part === 1
      ? root
      : { x: mix(home.x, s.aim, part), y: mix(home.y, root.y, part) }
  const isHeld = s.t > PUNCH.track && s.t < PUNCH.hold
  const jitter = isHeld ? shake(s.t, 5) : 0
  const elbow: Point = [
    (home.x + at.x) / 2 + arm * 60,
    Math.min(home.y, at.y) - 60 * part,
  ]
  const path = bend([home.x, home.y], elbow, [at.x + jitter, at.y])
  on.tube(path, 34, CARPET, CARPET_LIGHT)
  on.put(name, at.x + jitter, at.y, {
    size: SIZE,
    wide: 1.15,
    high: mix(1, FIST_TALL / FULL_TALL, part),
    turn: arm * Math.PI * part,
    tint,
  })
}

const drawFace = (on: On, s: House, time: number, look: Spot) => {
  const size = SIZE * s.size
  const isDizzy = isTurned(s) || s.mood === "bonk"
  const isDone = s.mood === "end"
  // They open as it wakes up, and close as it sits down.
  const open = isDone
    ? 1 - ease((s.t - SIT * 0.4) / 40)
    : s.mood === "rise"
      ? ease((s.t - 14) / 14)
      : 1
  if (open <= 0.02) return
  const isAfraid = s.mood === "warn" || s.mood === "lift"
  const isCharged = s.mood === "lamps" || s.mood === "ram" || s.mood === "burst"
  EYES.forEach((x, i) => {
    const eye = onHouse(s, x * SIZE, -196 * SIZE)
    const swell = isCharged
      ? 1.08 + Math.sin(time / 2.5) * 0.08
      : isAfraid
        ? 1.25
        : 1
    on.put("eye", eye.x, eye.y, {
      size: size * 0.86 * swell,
      high: open,
      turn: s.turn,
      tint: isCharged ? 0xffffff : 0xfff1d6,
    })
    if (isDizzy) {
      const cross = [-1, 1].map((way): Point[] => [
        [eye.x - 8 * size, eye.y - 8 * way * size],
        [eye.x + 8 * size, eye.y + 8 * way * size],
      ])
      on.ink(cross, 5 * size, INK)
    } else {
      const [dx, dy] = [look.x - eye.x, look.y - eye.y]
      const long = Math.hypot(dx, dy) || 1
      const [px, py] = [
        eye.x + (dx / long) * 7 * size,
        eye.y + (dy / long) * 7 * open * size,
      ]
      const wide = (isAfraid ? 4 : 8) * size
      const pupil = range(13).map((n): Point => {
        const turn = (n / 12) * Math.PI * 2
        return [px + Math.cos(turn) * wide, py + Math.sin(turn) * wide * open]
      })
      on.cuts([plain(pupil, INK)])
    }
    const lifted = isAfraid || isDizzy
    const brow = onHouse(s, x * 1.15 * SIZE, (lifted ? -238 : -217) * SIZE)
    const lean = (i ? -1 : 1) * (lifted ? -0.35 : 0.36) * (isDone ? 0 : 1)
    on.put("brow", brow.x, brow.y, {
      size: size * 0.75,
      turn: s.turn + lean,
      alpha: open,
    })
  })
}

/** How far its door is open, from 0 to 1. */
const doorOf = (s: House) => {
  if (s.mood === "rise") return ease((s.t - 40) / 12) * ease((92 - s.t) / 14)
  if (s.mood === "flood") {
    return ease((s.t - 6) / 12) * ease((FLOOD.full - s.t) / 20)
  }
  if (s.mood === "burst" || s.mood === "bonk") return 0.6
  return s.mood === "end" ? ease((s.t - SIT) / 24) : 0
}

const drawHouse = (on: On, s: House, time: number, look: Spot) => {
  const grown = s.mood === "rise" ? ease((s.t - 30) / 20) : 1
  const isDown = s.mood === "end" && s.t > SIT * 0.7
  const tint = s.ache > 0 ? RED : 0xffffff
  const size = SIZE * s.size
  if (!isDown) drawLegs(on, s, time, grown)
  const orbits = orbitsOf(s)
  const isAway = orbits.length > 0
  if (!isAway) {
    TOWERS.forEach(({ name, x }) => {
      const at = onHouse(s, x * SIZE, 0)
      on.put(name, at.x, at.y, { size, turn: s.turn, tint })
    })
    FISTS.forEach(({ arm }, index) => {
      const isUsed = s.mood === "punch" && s.arm === arm
      if (!isUsed) drawArm(on, s, index, tint)
    })
  }
  const breath = Math.sin(time / 15) * 0.008
  const swell = s.mood === "burst" && s.t < 44 ? 0.12 * (s.t / 44) : breath
  const foot = onHouse(s, 0, 0)
  on.put("keep", foot.x, foot.y, {
    size,
    wide: 1 + swell,
    high: 1 + swell,
    turn: s.turn,
    tint,
  })
  // It is empty behind all that, as one sees once one goes in.
  const seen = ease(s.inside / 30)
  on.put("base", foot.x, foot.y, { size, turn: s.turn, tint })
  drawFace(on, s, time, look)
  const door = doorOf(s)
  if (door > 0.03) {
    const large = s.mood === "end" ? 1 + 0.75 * door : 1.25
    on.put("doorway", foot.x, foot.y, {
      size: size * large,
      wide: 0.7 + 0.3 * door,
      high: door,
      turn: s.turn,
    })
  }
  if (seen > 0) on.put("inside", foot.x, foot.y, { size, alpha: seen })
  if (s.mood === "punch") {
    const index = FISTS.findIndex(({ arm }) => arm === s.arm)
    drawArm(on, s, index, tint)
  }
  if (isAway) {
    const all = [TOWERS[0], FISTS[0], TOWERS[1], FISTS[1]]
    orbits.forEach(({ x, y, open, angle }, index) => {
      const turn = angle + Math.PI / 2
      const long = 52 * open
      const at = {
        x: x - Math.cos(angle) * long,
        y: y - Math.sin(angle) * long,
      }
      on.put(all[index].name, at.x, at.y, { size: 0.44, turn, tint })
    })
  }
}

/** What is about to hurt, and where. */
const drawMarks = (on: On, s: House) => {
  if (s.mood === "punch" && s.t < PUNCH.slam) {
    const part = s.t / PUNCH.slam
    mark(on, s.aim, 30 + 26 * part, part)
  }
  if (s.mood === "hop" && s.t < HOP.crouch + HOP.air) {
    const part = s.t / (HOP.crouch + HOP.air)
    for (const side of [-112, 112]) mark(on, s.to + side, 24 + 22 * part, part)
  }
  if (s.mood === "flood" && s.t < FLOOD.rise) {
    const part = s.t / FLOOD.rise
    for (const x of range(17)) mark(on, x * 80, 34, part * 0.6)
  }
  if (s.mood === "ram" && s.t < RAM.ready) {
    const from = onHouse(s, 0, -80)
    const long = Math.hypot(s.aim - from.x, s.aimY - from.y) || 1
    const [dx, dy] = [(s.aim - from.x) / long, (s.aimY - from.y) / long]
    const part = s.t / RAM.ready
    const dashes = range(9).map((i): Point[] => {
      const [near, far] = [150 + i * 62, 184 + i * 62]
      return [
        [from.x + dx * near, from.y + dy * near],
        [from.x + dx * far, from.y + dy * far],
      ]
    })
    on.ink(dashes, 9, DANGER, 0.25 + 0.55 * part)
  }
  if (s.mood === "orbit" && s.t < ORBIT.out) {
    const middle = onHouse(s, 0, -80)
    const ring = range(33).map((i): Point => {
      const turn = (i / 32) * Math.PI * 2
      const wide = ORBIT.near + 20
      return [
        middle.x + Math.cos(turn) * wide,
        middle.y + Math.sin(turn) * wide,
      ]
    })
    on.ink([ring], 6, DANGER, 0.5 * (1 - s.t / ORBIT.out))
  }
}

const drawWater = (on: On, s: House, time: number) => {
  const { t } = s
  // Out of the door, before it stands everywhere.
  if (s.mood === "flood" && t > 14 && t < FLOOD.full) {
    const from = onHouse(s, 0, -24)
    const reach = ease((t - 14) / 26)
    const y = mix(from.y, GROUND_Y, reach)
    const wide = 22 * ease((FLOOD.full - t) / 24)
    const spread = reach * ease((t - 34) / 50)
    /** It gets wider as it falls, and then runs off to both sides. */
    const fall = (side: number) =>
      range(9).map((i): Point => {
        const part = i / 8
        const off = wide * (1 + part * 0.7) + shake(t + i * 2, 3)
        return [from.x + side * off, mix(from.y, y, part)]
      })
    const foot: Point[] = [
      [from.x + 60 + 190 * spread, y + 6],
      [from.x - 60 - 190 * spread, y + 6],
    ]
    if (wide > 2) {
      const [near, far] = [fall(-1), fall(1)]
      const body = [...far, ...(reach === 1 ? foot : []), ...near.toReversed()]
      on.cuts([plain(body, WATER, 0.85)])
      on.ink([near, far], 5, "#f2fbff", 0.9)
      const inside = [-0.35, 0.3].map((side) => fall(side))
      on.ink(inside, 4, "#d8f3ff", 0.7)
      for (const i of reach === 1 ? range(9) : []) {
        const turn = (t / 5 + i * 1.7) % 6.3
        const x = from.x + (i - 4) * (18 + 34 * spread)
        const size = 9 + Math.sin(turn) * 4
        const foam = range(9).map((n): Point => {
          const at = (n / 8) * Math.PI * 2
          return [x + Math.cos(at) * size, y - 2 + Math.sin(at) * size]
        })
        on.cuts([plain(foam, "#f2fbff", 0.9)])
      }
    }
  }
  if (waterOf(s) <= 0) return
  const top = surfaceOf(s)
  const edge = (shift: number, high: number) =>
    range(55).map((i): Point => {
      const x = -PAST + i * ((PAGE_WIDTH + PAST * 2) / 54)
      return [x, top + shift + Math.sin(x / 38 + time / 11 + shift) * high]
    })
  const bottom: Point[] = [
    [PAGE_WIDTH + PAST, 740],
    [-PAST, 740],
  ]
  on.cuts([
    plain([...edge(0, 5), ...bottom], WATER, 0.72),
    plain([...edge(20, 4), ...bottom], "#2b6fa8", 0.4),
  ])
  on.ink([edge(0, 5)], 6, "#f2fbff", 0.9)
}

/** What is thrown up where something heavy came down. */
const drawWaves = (on: On, s: House) => {
  for (const { x, vx, age } of s.waves) {
    const way = Math.sign(vx)
    const high = 46 + Math.sin(age / 3) * 6
    const crest: Point[] = [
      [x - way * 46, GROUND_Y + 4],
      [x - way * 14, GROUND_Y - high * 0.55],
      [x + way * 8, GROUND_Y - high],
      [x + way * 22, GROUND_Y - high * 0.72],
      [x + way * 13, GROUND_Y - high * 0.4],
      [x + way * 24, GROUND_Y + 4],
    ]
    on.cuts([plain(crest, "#cfc3ee")])
    on.ink([crest], 5, INK)
    for (const i of range(3)) {
      const back = 40 + i * 24 + ((age * 3) % 24)
      const size = 9 - i * 2
      const puff = range(9).map((n): Point => {
        const turn = (n / 8) * Math.PI * 2
        return [
          x - way * back + Math.cos(turn) * size,
          GROUND_Y - 10 - i * 5 + Math.sin(turn) * size,
        ]
      })
      on.cuts([plain(puff, "#f4eeff", 0.75 - i * 0.2)])
    }
  }
}

/** Where Waldo's pencil has got to with it, from 0 to 1. */
export const ceilingDrawn = ({ mood, t, hasCeiling }: House) =>
  hasCeiling ? 1 : mood === "warn" ? Math.min(1, t / (WARN / 2)) : 0

/** Paper with boards on it, as he draws one. */
const drawCeiling = (on: On, s: House, time: number) => {
  const part = ceilingDrawn(s)
  if (part === 0) return
  const from = -PAST
  const to = mix(from, PAGE_WIDTH + PAST, part)
  const wobble = (i: number) =>
    Math.sin(i * 12.9 + Math.floor(time / 8) * 4) * 1.6
  const count = Math.max(2, Math.ceil((to - from) / 40))
  const edge = range(count + 1).map((i): Point => [
    from + ((to - from) * i) / count,
    CEILING_Y - 3 + wobble(i),
  ])
  on.cuts([plain([[from, -60], ...edge, [to, -60]], "#fbf6e6")])
  const boards = range(Math.floor((to - from) / 112)).map((i): Point[] => {
    const x = from + (i + 1) * 112
    return [
      [x + wobble(i), -60],
      [x + 5 + wobble(i + 3), CEILING_Y - 5],
    ]
  })
  on.ink([...boards], 3, "#8a7f74", 0.8)
  on.ink([edge], 7, INK)
}

const drawThings = (on: On, s: House) => {
  for (const { kind, x, y, vx, age, id } of s.things) {
    const { piece, size } = THINGS[kind]
    if (kind === "duck") {
      const turn = Math.sin(age / 9) * 0.16
      on.put(piece, x, y + 8, { size, wide: vx < 0 ? -1 : 1, turn })
      continue
    }
    const turn = (age / (kind === "lamp" ? 9 : 26)) * (id % 2 ? 1 : -1)
    // Those that stand on their feet as they are painted turn around their middle.
    const up = kind === "lamp" ? 0 : 76 * size
    const [c, n] = [Math.cos(turn), Math.sin(turn)]
    on.put(piece, x - n * up, y + c * up, { size, turn })
  }
}

/** The house of Waldo's dad. All of it is put where the arena begins. */
export const createHouseArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const all = await Assets.load<Texture>({ src: sheet, data })
  const pieces = cut<Piece>(all, places)
  const own = createStage(pieces)
  const page = createStage(pieces)
  const water = createStage(pieces)

  return {
    behind: [page.view, own.view],
    /** What is before whoever plays. */
    front: water.view,
    textures: [all],
    show(
      before: House | null,
      now: House | null,
      alpha: number,
      time: number,
      player: Spot,
    ) {
      for (const stage of [page, own, water]) stage.begin()
      if (now) {
        const isSame = before?.mood === now.mood && before.t <= now.t
        const s = isSame ? blend(before, now, alpha) : now
        drawCeiling(page, s, time)
        for (const { view } of [own, water]) {
          // What is up is down.
          view.scale.y = s.isFlipped ? -1 : 1
          view.y = s.isFlipped ? flipY(0) : 0
        }
        const look = {
          x: player.x,
          y: s.isFlipped ? flipY(player.y + 60) : player.y - 60,
        }
        drawMarks(own, s)
        const stood = s.mood === "rise" ? mix(STOOD, 1, s.t / 36) : 1
        const jolt = s.mood === "rise" && s.t < 44 ? shake(s.t, 3) : 0
        const shown = {
          ...s,
          x: s.x + jolt,
          // It stays on the ground, however large it is.
          y: s.y - PIVOT * (stood - 1),
          size: s.size * stood,
        }
        drawHouse(own, shown, time, look)
        for (const { x, y, part } of tubsOf(s)) {
          const turn = part < 1 ? (1 - part) * 5 : 0
          const sunk = ease((s.t - FLOOD.dry) / 16)
          own.put("tub", x, y, { turn, alpha: 1 - sunk })
        }
        drawWaves(own, s)
        drawThings(own, s)
        drawWater(water, s, time)
      }
      for (const stage of [page, own, water]) stage.end()
    },
  }
}
