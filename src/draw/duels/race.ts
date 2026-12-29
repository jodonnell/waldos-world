import { Assets, type Texture } from "pixi.js"
import places from "@/assets/duels/race.json"
import sheet from "@/assets/duels/race.webp"
import { mix, part, smooth } from "@/src/sim/builder"
import {
  BLOCK,
  blockY,
  bannerAt,
  CHANGE,
  FINISH,
  FLAGS,
  flagsOf,
  flagY,
  isLying,
  JAVELIN,
  KICK,
  LANE_Y,
  OW,
  rivalAt,
  STOMP,
  STOMP_STEPS,
  SWOOP,
  tireY,
  TIRE,
  type Race,
  type Thing,
} from "@/src/sim/race"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { blend } from "./blend"
import { box } from "./cuts"
import { hatch, INK, loadKids, plain, putTool, RED, type Name } from "./kids"
import { bend, range } from "./shapes"
import { createStage, cut, type Point, type Stage } from "./stage"

type On = Stage<keyof typeof places | Name>

/** Who has drawn each leg, and what of it there is. */
const LEGS = [
  { style: "real", behind: "stadium", ground: "track", sky: "#3f78ab" },
  { style: "anime", behind: "city", ground: "road", sky: "#1c1450" },
  { style: "weird", behind: "field", ground: "gums", sky: "#dcf2c4" },
] as const
const HURDLES = ["hurdle0", "hurdle1", "hurdle2"] as const
const CRAYON = "#b06fe0"
const NIGHT = "#1b1f3b"
/** A little of it is behind the edges, for whenever the page shakes. */
const EDGE = 60
const DEEP = 300
/** What is far away goes by more slowly. */
const FAR = 0.22
const LANE = LANE_Y + 40
const HURT_STEPS = 5

/** Where something begins that is repeated all the way. */
const tiles = (wide: number, gone: number) =>
  range(Math.ceil((PAGE_WIDTH + EDGE * 2) / wide) + 1).map(
    (i) => i * wide - EDGE - (((gone % wide) + wide) % wide),
  )
const blink = (t: number) => (t % 8 < 4 ? 0.95 : 0.5)

const drawWorld = (on: On, s: Race) => {
  const { behind, ground, sky } = LEGS[s.leg]
  on.cuts([plain(box(-EDGE, -420, PAGE_WIDTH + EDGE, 0), sky)])
  for (const x of tiles(1280, s.far * FAR)) {
    on.put(behind, x, GROUND_Y - 640, { wide: 1 + 2 / 1280 })
  }
  for (const x of tiles(640, s.far)) {
    on.put(ground, x, GROUND_Y, { wide: 1 + 2 / 640 })
  }
  if (s.leg !== 1) return
  // The faster it goes, the more there is of it in the air.
  const streaks = range(9).map((i): Point[] => {
    const x =
      PAGE_WIDTH + 200 - ((s.far * (2.2 + (i % 3) * 0.5) + i * 397) % 1900)
    const y = 270 + ((i * 83) % 290)
    return [
      [x, y],
      [x + 130 + (i % 4) * 40, y],
    ]
  })
  on.ink(streaks, 4, "#ffffff", 0.45)
}

const drawPit = (on: On, { x, wide }: Thing, time: number) => {
  const right = x + wide
  on.cuts([plain(box(x, GROUND_Y - 2, right, GROUND_Y + DEEP), "#4a0f12")])
  on.put("lava", x, GROUND_Y + 26, { wide: wide / 160 })
  const count = Math.ceil(wide / 24)
  const top = range(count + 1).map((i): Point => [
    x + (wide * i) / count,
    GROUND_Y + 26 + Math.sin(time / 9 + i * 1.3) * 5,
  ])
  on.ink([top], 7, "#fff2a0")
  on.ink(
    [
      [
        [x, GROUND_Y],
        [x, GROUND_Y + DEEP],
      ],
      [
        [right, GROUND_Y],
        [right, GROUND_Y + DEEP],
      ],
    ],
    7,
    NIGHT,
  )
}

/** Nobody but him may use it. */
const drawLane = (on: On, s: Race) => {
  if (s.leg === 2 || s.mood === "finish") return
  const wobble = tiles(80, s.far).map((x, i): Point => [
    x,
    LANE + 6 + (i % 2) * 4,
  ])
  on.ink([wobble], 15, "#ffffff", 0.75)
  on.ink([wobble], 8, CRAYON)
  for (const x of tiles(1400, s.far)) on.put("sign", x + 700, LANE + 4)
  if (s.erased > 60) return
  // Something was there a moment ago.
  const x = 1010 + Math.sin(s.erased / 2.4) * 46
  on.put("eraser", x, LANE - 6, { size: 0.42, turn: 0.2 })
  for (const i of range(7)) {
    const down = (s.erased * 4 + i * 31) % 90
    on.put("crumb", 950 + i * 22, LANE + down, { turn: i + s.erased / 9 })
  }
}

const drawThing = (on: On, s: Race, each: Thing) => {
  const { kind, x, y, wide, t } = each
  const middle = x + wide / 2
  switch (kind) {
    case "hurdle":
      return on.put(HURDLES[s.leg], middle, GROUND_Y)
    case "wall":
      return on.put("wall", middle, GROUND_Y)
    case "block": {
      const isTold = t > 0 && t < BLOCK.tell
      if (isTold) hatch(on, [x, x + wide], GROUND_Y - 2, 24, blink(t))
      const jitter = isTold ? Math.sin(t * 1.9) * 4 : 0
      const dust = isLying(each) ? t - BLOCK.tell - BLOCK.fall : 99
      on.put("block", middle + jitter, blockY(each), {
        high: dust < 8 ? 0.9 + dust / 80 : 1,
      })
      if (dust > 18) return
      const puffs = [-1, 1].flatMap((way) =>
        [0, 1].map((i): Point[] => {
          const from = middle + way * (wide / 2 + 8 + dust * 3)
          return [
            [from, GROUND_Y - 6 - i * 16],
            [from + way * 26, GROUND_Y - 10 - i * 26],
          ]
        }),
      )
      return on.ink(puffs, 6, "#ffffff", 1 - dust / 18)
    }
    case "javelin": {
      if (t >= JAVELIN.tell) return on.put("pencil", x, y)
      const [left, right] = [0, PAGE_WIDTH]
      on.cuts([plain(box(left, y - 9, right, y + 9), RED, blink(t) * 0.22)])
      return on.put("pencil", x + Math.sin(t * 1.7) * 4, y)
    }
    case "tire":
    case "hopper": {
      const high = tireY(each)
      const shade = 1 - (GROUND_Y - TIRE.r - high) / 260
      on.cuts([
        plain(
          box(x - 26 * shade, GROUND_Y + 2, x + 26 * shade, GROUND_Y + 8),
          NIGHT,
          0.4,
        ),
      ])
      return on.put("tire", x, high, { turn: x / TIRE.r })
    }
    case "bridge":
      return on.put("plank", middle, y)
    default:
      return
  }
}

const drawRival = (on: On, s: Race, isHurt: boolean) => {
  if (s.leg === 2 || s.mood === "finish") return
  const { x, y } = rivalAt(s)
  const tint = isHurt ? 0xff9a9a : 0xffffff
  const { swoop, ow } = s
  if (swoop !== null && swoop < SWOOP.tell) {
    const high = SWOOP.high / 2
    const low = GROUND_Y - high
    const lane = box(0, low - high, PAGE_WIDTH, GROUND_Y)
    on.cuts([plain(lane, RED, blink(swoop) * 0.24)])
    hatch(on, [20, PAGE_WIDTH - 20], GROUND_Y - 4, 40, 0.5)
  }
  if (ow > 0) {
    on.put("dazed", x, y - 62, { size: 0.6, turn: s.time / 12 })
  }
  if (s.leg === 1) {
    const isBack = swoop !== null && swoop > SWOOP.tell - 24
    const turn =
      ow > 0 ? Math.sin(s.time / 4) * 0.12 : Math.sin(s.time / 6) * 0.03
    const look = { wide: isBack ? -1 : 1, turn, tint }
    on.put("motorcycle", x, y - 6, look)
    const aside = isBack ? -6 : 6
    return on.put("bikeName", x + aside, y - 20, { turn, tint })
  }
  // While he waits at the line there is not much of him to see yet.
  const wide = s.mood === "ready" ? mix(0.35, 1, part(s.t, 230, 20)) : 1
  on.put("blur", x, y + Math.sin(s.time / 3) * 3, { wide, tint })
}

const drawLeg = (on: On, from: Point, foot: Point, way: number) => {
  const knee: Point = [
    (from[0] + foot[0]) / 2 + way * 56,
    (from[1] + foot[1]) / 2 + 10,
  ]
  const ankle: Point = [foot[0], foot[1] - 34]
  const all = bend(from, knee, ankle)
  on.tube(all, 25, "#e9a58c", "#f6c2ac")
  on.tube(all.slice(11), 27, "#ffffff")
  on.put("gateShoe", foot[0], foot[1])
}
const drawGate = (on: On, s: Race, isHurt: boolean) => {
  if (s.leg !== 2 || s.mood === "finish") return
  const { gate } = s
  const { act, t, feet, up } = gate
  const enters =
    s.mood === "change" ? 1 - smooth(part(s.t, CHANGE.turns, 60)) : 0
  const { x, y } = bannerAt(s)
  const side = enters * 620
  const shaky = act === "kick" && t < KICK.tell ? Math.sin(t * 1.8) * 4 : 0
  if (act === "stomp" && t % STOMP_STEPS < STOMP.tell) {
    const i = Math.floor(t / STOMP_STEPS) % 2
    const isLocked = t % STOMP_STEPS >= STOMP.locks
    const edges: Point = [feet[i] - 40, feet[i] + 40]
    hatch(on, edges, GROUND_Y - 2, 30, isLocked ? blink(t) : 0.45)
  }
  if (act === "kick" && t < KICK.tell) {
    hatch(on, [30, feet[0]], GROUND_Y - 2, 26, blink(t) * 0.8)
  }
  if (act === "flags") {
    const { places: spots, t: at } = flagsOf(gate)
    for (const spot of spots) {
      if (at < FLAGS.tell) {
        hatch(on, [spot - 30, spot + 30], GROUND_Y - 2, 28, blink(at))
      }
      const gone = part(at, FLAGS.tell + FLAGS.fall + 4, 8)
      on.put("flag", spot, flagY(at), { alpha: 1 - gone })
    }
  }
  feet.forEach((foot, i) => {
    const hip: Point = [x + side + (i === 0 ? -104 : 104), y + 40]
    const to: Point = [foot + side + shaky, GROUND_Y - up[i] * 200]
    drawLeg(on, hip, to, i === 0 ? -1 : 1)
  })
  on.put(isHurt ? "bannerHurt" : "banner", x + side, y, {
    turn: Math.sin(s.time / 17) * 0.03 + (feet[1] - feet[0] - 290) / 6000,
  })
}

/** It falls over, and Waldo puts up another one, on whoever is there. */
const drawFinish = (on: On, s: Race) => {
  if (s.mood !== "finish") return
  const { t, line } = s
  const falls = part(t, 0, FINISH.falls) ** 2
  const [x, y] = [mix(1045, 1080, falls), mix(132, GROUND_Y - 44, falls)]
  for (const way of [-1, 1]) {
    const foot: Point = [x + way * mix(145, 230, falls), GROUND_Y - falls * 8]
    drawLeg(on, [x + way * 104, y + 30], foot, way)
  }
  on.put("bannerHurt", x, y, { turn: falls * 0.12 + Math.sin(t / 2) * 0.03 })
  if (t < FINISH.says) return
  const down = part(t, FINISH.lands - 14, 14) ** 2
  const shaky = t < FINISH.lands ? Math.sin(t / 5) * 10 : 0
  const comes = smooth(part(t, FINISH.says, 30))
  const top = mix(-20, mix(250, GROUND_Y + 4, down), comes)
  on.put("finnish", line + shaky, top)
  if (t < FINISH.lands) return
  const old = t - FINISH.lands
  for (const i of range(26)) {
    const way = (i / 25 - 0.5) * 2
    const px = line + way * (90 + old * 3.1) + Math.sin(old / 9 + i) * 12
    const py = 330 - Math.sin(Math.min(1, old / 60) * 3) * 190 + old * 1.6
    const color = [CRAYON, "#f9b233", "#19a7ec", "#5fb52f", RED][i % 5]
    const fall = py + ((i * 41) % 120)
    if (fall > GROUND_Y) continue
    on.cuts([plain(box(px - 6, fall - 4, px + 6, fall + 5), color)])
  }
}

/** The next kid draws over all of it, from the right to the left. */
const drawChange = (on: On, s: Race) => {
  if (s.mood !== "change") return
  const isBefore = s.t < CHANGE.turns
  const next = LEGS[Math.min(2, isBefore ? s.leg + 1 : s.leg)].style
  const wide = PAGE_WIDTH + EDGE * 2 + 160
  const comes = part(s.t, CHANGE.turns - 26, 24)
  const goes = part(s.t, CHANGE.turns + 4, 26)
  if (comes === 0 || goes === 1) return
  const left = PAGE_WIDTH + EDGE - comes * wide
  const right = PAGE_WIDTH + EDGE + 160 - goes * wide
  const [top, bottom] = [-60, 780]
  const points = range(29).map((i): Point => [
    (i % 2 ? right : left) + (i % 4) * 14,
    top + ((bottom - top) * i) / 28,
  ])
  on.cuts([plain(box(left + 40, -420, right - 40, 900), INK[next])])
  on.ink([points], 46, INK[next])
  const edge = goes > 0 ? right : left
  putTool(on, next, [edge, 360 + Math.sin(s.t * 1.1) * 210], 2.2)
}

/** Whoever stands still in the race runs all the time, as the page goes by. */
export const runsBy = <Body extends Readonly<{ x: number; vx: number }>>(
  body: Body,
  before: Race,
  now: Race,
  alpha: number,
): Body => {
  const speed = now.far - before.far
  return {
    ...body,
    x: body.x + mix(before.far, now.far, alpha),
    vx: body.vx + speed,
  }
}

const isAlong = (before: Race, now: Race) =>
  before.mood === now.mood &&
  before.leg === now.leg &&
  before.gate.act === now.gate.act &&
  now.time >= before.time

export const createRaceArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const [own, kids] = await Promise.all([
    Assets.load<Texture>({ src: sheet, data }),
    loadKids(),
  ])
  const pieces = { ...kids.pieces, ...cut<keyof typeof places>(own, places) }
  const stage: On = createStage(pieces, kids.paper)
  /** When it was last hit. */
  let hurtAt = -Infinity

  return {
    view: stage.view,
    textures: [own],
    show(before: Race | null, now: Race | null, alpha: number) {
      stage.view.visible = now !== null
      if (!now) return
      if (now.time < hurtAt) hurtAt = -Infinity
      if (before && before.hp > now.hp) hurtAt = now.time
      const isHurt = now.time - hurtAt < HURT_STEPS && now.ow < OW - 20
      const s = before && isAlong(before, now) ? blend(before, now, alpha) : now
      stage.begin()
      drawWorld(stage, s)
      for (const each of s.things) {
        if (each.kind === "pit") drawPit(stage, each, s.time)
      }
      drawLane(stage, s)
      for (const each of s.things) drawThing(stage, s, each)
      drawRival(stage, s, isHurt)
      drawGate(stage, s, isHurt)
      drawFinish(stage, s)
      drawChange(stage, s)
      stage.end()
    },
  }
}
