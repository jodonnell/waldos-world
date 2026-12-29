import { Assets, type Texture } from "pixi.js"
import places from "@/assets/duels/eater.json"
import sheet from "@/assets/duels/eater.webp"
import {
  chompWarn,
  clamp,
  EATEN,
  ease,
  FEET,
  fishY,
  footX,
  GARY,
  GROW,
  GUM_Y,
  HANG,
  isBiting,
  isStuck,
  isThere,
  jaw,
  JAW_SHUT,
  KISS,
  LICK,
  lift,
  mix,
  MOLAR,
  MOLARS,
  REST,
  roll,
  SLAM,
  SPAT,
  SPIT,
  TENANT,
  TOOTH_HP,
  TOOTH_LONG,
  toothX,
  UVULA,
  type Eater,
  type Fish,
  type Gary,
  type Tenant,
} from "@/src/sim/eater"
import { GROUND_Y, PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"
import { blend } from "./blend"
import { createStage, cut, type Point, type Stage } from "./stage"

type Piece = keyof typeof places
type On = Stage<Piece>

const SKIN = "#f0b39d"
const ORANGE = "#ee7f33"
const ORANGE_LIGHT = "#ffb070"
const PINK = "#ea6483"
const PINK_LIGHT = "#ffb3c3"
const RED = 0xffd6cc
const SPITTLE = 0xb9dc6c
const MIDDLE = PAGE_WIDTH / 2
/** The game says how long it waits first, from when it is there on. */
const COMES = { from: -30, to: REST }
/** Its knees are this far above the soles. */
const KNEE = 200
const THIGH = 200
/** What is as large as the page is a little larger, as the page shakes. */
const ROOM = 80
const HEAD_TOP = 66

const shake = (time: number, by: number) => Math.sin(time * 1.9) * by
const bend = (a: Point, b: Point, c: Point): Point[] =>
  Array.from({ length: 15 }, (_, index) => {
    const t = index / 14
    const u = 1 - t
    return [
      u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
      u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
    ]
  })
const range = (count: number) => Array.from({ length: count }, (_, i) => i)
/** Something as large as the page, in one color. */
const cover = (on: On, tint: number, alpha: number) =>
  on.put("plain", -ROOM, -ROOM, {
    wide: (PAGE_WIDTH + ROOM * 2) / 16,
    high: (PAGE_HEIGHT + ROOM * 2) / 16,
    tint,
    alpha,
  })
/** A flat round shadow or light on the ground. */
const spot = (
  on: On,
  x: number,
  wide: number,
  high: number,
  tint: number,
  alpha: number,
) =>
  on.put("disc", x, GROUND_Y + 6, {
    wide: wide / 62,
    high: high / 62,
    tint,
    alpha,
  })

/** One of those that walk on two feet of their own. */
const walker = (
  on: On,
  at: Readonly<{ x: number; y: number; way: number; stride: number }>,
  size: number,
  look: Readonly<{ turn: number; isMum: boolean; lift: number }>,
) => {
  const { x, y, way, stride } = at
  const { turn, isMum } = look
  const head = y - HEAD_TOP * size - 24 - look.lift
  for (const [index, side] of [-15, 15].entries()) {
    const foot = x + side + Math.sin(stride + index * Math.PI) * 20
    const up = Math.max(0, Math.cos(stride + index * Math.PI)) * 9
    if (turn === 0)
      on.tube(
        [
          [x + side * 0.6, head + 40],
          [foot, y - up - 14],
        ],
        8,
        SKIN,
      )
    on.put(isMum ? "shoe6" : "shoe2", foot, y - up, {
      size: 0.34,
      wide: -way,
      turn,
    })
  }
  on.put("head", x, head, { size: size * 0.95, wide: -way, turn })
  if (isMum) {
    const top = 126 * size * 0.95
    on.put("bun", x + Math.sin(turn) * top, head - Math.cos(turn) * top)
  }
  return head
}

const drawLeg = (
  on: On,
  s: Eater,
  i: number,
  time: number,
  body: Readonly<{ x: number; y: number }>,
  comes: number,
) => {
  const hang = HANG[s.beat] ?? 0
  const isStomp = s.mood === "stomp"
  // One foot after the other comes down on the page as it arrives.
  const landing = ease(clamp(comes * 1.9 - ((i * 3) % FEET) * 0.12, 0, 1))
  const isUp = isStomp && s.up.includes(i)
  const up = lift(s, i) + (1 - landing) * 640
  const shivers = isUp && s.t > hang - 22 && s.t < hang
  const isAlone =
    isStomp && s.beat === 2 && !isUp && s.up.length === FEET - 1 && s.t < hang
  const isWeak = s.mood === "eaten" || s.mood === "spat"
  const knock = isWeak ? shake(time + i * 2, 5) : isAlone ? shake(time, 5) : 0
  const x = footX(i) + (shivers ? shake(time + i, 5) : 0) + knock * 0.4
  const y = GROUND_Y - up

  if (isUp && s.t < hang + SLAM) {
    // This is where it will come down.
    const near = clamp(s.t / hang, 0, 1)
    spot(on, footX(i), 30 + 42 * near, 6 + 6 * near, 0x3a1420, 0.5)
  } else spot(on, footX(i), 70 * landing, 9, 0x3a1420, 0.28 * landing)

  const hip: Point = [mix(footX(i), body.x, 0.36), body.y + 30]
  const knee: Point = [
    x + 20 + knock * 3 + (up > 0 ? 40 * Math.min(1, up / 90) : 0),
    y - KNEE,
  ]
  const [dx, dy] = [knee[0] - hip[0], knee[1] - hip[1]]
  on.put("thigh", hip[0], hip[1], {
    high: Math.hypot(dx, dy) / THIGH,
    turn: -Math.atan2(dx, dy),
  })
  const ankle: Point = [x + 36, y - 58]
  const [sx, sy] = [knee[0] - ankle[0], knee[1] - ankle[1]]
  on.put("shin", ankle[0], ankle[1], { turn: Math.atan2(sx, -sy) })
  const after = s.t - hang - SLAM
  const squash = isUp && after >= 0 ? 1 - clamp(after / 9, 0, 1) : 0
  on.put(`shoe${i}` as Piece, x, y, {
    wide: 1 + squash * 0.12,
    high: 1 - squash * 0.3,
  })
  if (isUp && after >= 0 && after < 16) {
    for (const side of [-1, 1]) {
      for (const n of [0, 1]) {
        on.put(
          "disc",
          x + side * (66 + after * (3 + n * 1.6)),
          y - 8 - n * 9 - after,
          {
            size: (0.24 - n * 0.07) * (1 - after / 20),
            tint: 0xfff6e4,
            alpha: 1 - after / 16,
          },
        )
      }
    }
  }
}

const drawTenant = (on: On, { x, y, vx, age }: Tenant) => {
  const flies = y < GROUND_Y - TENANT.r
  const kick = Math.sin(age / 3) * 9
  if (flies)
    on.put("parasol", x + 18, y - 8, { turn: Math.sin(age / 16) * 0.12 })
  for (const side of [-1, 1]) {
    const foot = x + side * (8 + kick * (flies ? 0.4 : 1))
    on.ink(
      [
        [
          [x + side * 8, y + 12],
          [foot, y + TENANT.r - 4],
        ],
      ],
      5,
    )
    on.put("shoe0", foot, y + TENANT.r, { size: 0.16, wide: vx > 0 ? -1 : 1 })
  }
  on.put("lodger", x, y - 3, {
    wide: vx < 0 ? -1 : 1,
    turn: flies ? 0 : Math.sin(age / 3) * 0.12,
  })
}

const drawTongues = (
  on: On,
  s: Eater,
  time: number,
  body: Readonly<{ x: number; y: number }>,
) => {
  for (const side of s.sides) {
    const end = roll(s, side)
    if (!end) continue
    const wag = s.t < LICK.warn ? shake(time, 6) : 0
    const mouth: Point = [body.x + 10, body.y + 52]
    const ground = GROUND_Y - 14
    const drop = bend(
      mouth,
      [MIDDLE + side * 4, 470],
      [MIDDLE + side * 60, ground],
    )
    const reaches = Math.abs(end.x - MIDDLE) > 60
    const path: Point[] = !end.flat
      ? [mouth, [end.x + wag, end.y]]
      : reaches
        ? [...drop, [end.x, ground]]
        : bend(mouth, [MIDDLE, 440], [end.x, end.y])
    on.tube(path, 27, PINK, PINK_LIGHT)
    on.put("roll", end.x + wag, end.y, {
      turn: end.x / LICK.r + (s.t < LICK.warn ? s.t / 6 : 0),
    })
  }
}

const drawHead = (
  on: On,
  s: Eater,
  time: number,
  body: Readonly<{ x: number; y: number }>,
  shift: Readonly<{ x: number; y: number }>,
) => {
  const { t } = s
  const falls = KISS.follow + KISS.pucker
  const isKiss = s.mood === "kiss"
  const puckers = isKiss && t >= KISS.follow && t < falls
  const tight = puckers ? clamp((t - KISS.follow) / KISS.pucker, 0, 1) : 0
  const x = s.head.x + shift.x + (puckers ? shake(time, 6) : 0)
  const y = s.head.y + shift.y
  const from: Point = [body.x - 390, body.y - 6]
  const neck = bend(from, [mix(from[0], x, 0.5), -70 + shift.y], [x, y - 84])
  on.tube(neck, 46, ORANGE, ORANGE_LIGHT)
  on.ink(
    neck
      .filter((_, index) => index % 3 === 1)
      .map(([nx, ny]) => [
        [nx - 15, ny - 11],
        [nx + 14, ny + 12],
      ]),
    9,
  )
  if (puckers) spot(on, s.head.x, 92, 14, 0xd3264a, 0.3 + 0.5 * tight)
  const stuck = isStuck(s)
  const isSick = s.mood === "spat"
  const turn = stuck
    ? shake(time, 0.06)
    : puckers
      ? 0
      : Math.sin(time / 27) * 0.08
  // It is pressed flat where it hits the ground.
  const flat = stuck ? 0.1 * Math.max(0, 1 - (t - falls - KISS.plunge) / 10) : 0
  on.put("head", x, y, {
    turn,
    size: 1 - 0.07 * tight,
    wide: 1 + flat,
    high: 1 - flat,
    tint: isSick ? 0xc5dc92 : s.ouch > 0 ? RED : 0xffffff,
  })
  if (isSick)
    on.put("lid", x, y + 20, { size: 0.98, turn: Math.sin(time / 27) * 0.08 })
  if (isKiss && t > 16 && t < falls + KISS.plunge) {
    on.put("lips", x, y + 112, { size: puckers ? 1 + 0.5 * tight : 0.9 })
  }
  if (!stuck) return
  const at = t - falls - KISS.plunge
  on.put("kissed", s.head.x, GROUND_Y - 6, { size: 0.95 })
  if (at < 36) {
    on.put(
      "mwah",
      s.head.x + (s.head.x > MIDDLE ? -160 : 160),
      GROUND_Y - 150 - at,
      {
        turn: 0.15,
        size: 0.7 + Math.min(0.4, at / 20),
        alpha: clamp((36 - at) / 10, 0, 1),
      },
    )
  }
}

const drawOutside = (on: On, s: Eater, time: number) => {
  const isNew = s.last === "rest" && !s.isInside && s.mood === "rest"
  const comes = isNew
    ? clamp((s.t - COMES.from) / (COMES.to - COMES.from), 0, 1)
    : 1
  const away = (1 - ease(comes)) * -420
  const isAlone = s.mood === "stomp" && s.beat === 2
  const reel =
    s.mood === "eaten"
      ? shake(time, 14)
      : s.mood === "spat"
        ? shake(time, 5)
        : 0
  const body = {
    x:
      660 +
      Math.sin(time / 40) * 14 +
      (isAlone ? shake(time * 0.12, 26) : 0) +
      reel,
    y: 62 + Math.sin(time / 23) * 5 + (s.mood === "spat" ? 34 : 0) + away,
  }
  // Too many legs, also at the back: these only dangle and kick.
  for (const i of range(4)) {
    on.put(
      "legs",
      270 + i * 250 + Math.sin(time / 17 + i) * 8,
      236 + (i % 3) * 14 + away,
      {
        turn: Math.sin(time / 11 + i * 1.7) * 0.25,
        tint: 0xc9b7bd,
        size: 0.95,
      },
    )
  }
  // Its tail is a hand, and calls for help while it stands on one leg.
  on.put("tail", 1196, (isAlone ? 150 : 100) + away, {
    size: isAlone ? 1.15 : 1,
    turn: isAlone ? Math.sin(time / 3.5) * 0.5 : Math.sin(time / 14) * 0.3,
  })
  for (const i of range(FEET)) drawLeg(on, s, i, time, body, comes)
  const isGulping = s.mood === "lick" && s.t < LICK.warn
  const puff = isGulping
    ? 0.07 * ease(s.t / LICK.warn)
    : s.mood === "tenants" && s.t < TENANT.warn
      ? 0.04 + shake(time, 0.015)
      : Math.sin(time / 23) * 0.008
  on.put("body", body.x, body.y, {
    size: 1 + puff,
    high: 1 - puff * 0.4,
    tint: s.ouch > 0 ? RED : 0xffffff,
  })
  // Somebody looks out of there now and then.
  if (s.mood !== "lick") {
    for (const [i, x] of [-96, 128].entries()) {
      const peek = Math.sin(time / 31 + i * 2.1)
      if (peek > 0) {
        on.put("lodger", body.x + x, body.y + 34 - peek * 6, {
          size: 0.62 * Math.min(1, peek * 3),
        })
      }
    }
  }
  drawTongues(on, s, time, body)
  const kick = s.ouch > 0 ? shake(time, 4) : 0
  drawHead(on, s, time, body, { x: kick + reel, y: away })
  for (const tenant of s.tenants) drawTenant(on, tenant)
}

const drawTooth = (on: On, s: Eater, i: number, time: number) => {
  const tooth = s.teeth[i]
  const grown = tooth.grown / GROW
  if (grown <= 0.05) return
  const warn = chompWarn(s)
  const warns = s.mood === "chomp" && s.t < warn && s.t > warn - 30
  const loose = isThere(tooth) ? 1 - tooth.hp / TOOTH_HP : 0
  const x = toothX(i) + shake(time + i, loose * 7 + (warns ? 4 : 0))
  const y = GUM_Y + jaw(s) + 2
  const look = {
    wide: 0.5 + grown / 2,
    high: grown * (TOOTH_LONG / 126),
    turn: shake(time * 0.6 + i, loose * 0.05),
  }
  on.put(i === 7 ? "goldTooth" : "tooth", x, y, look)
  if (loose > 0.5) on.put("cracks", x, y, look)
  else if (loose > 0.15) on.put("crack", x, y, look)
}

const drawGary = (on: On, gary: Gary, isMum: boolean, time: number) => {
  const { x, way, wait, gone } = gary
  const size = isMum ? 0.52 : 0.46
  if (wait > 0) {
    if (wait > GARY.warn) return
    // He looks out of his hole in the cheek first, broom ready.
    const out = clamp((GARY.warn - wait) / 14, 0, 1)
    const side = way > 0 ? 0 : PAGE_WIDTH
    const nods = shake(wait, 4)
    on.put("door", side, GROUND_Y - 60, { size: out })
    const head = side + way * (56 * out - 14)
    on.put("head", head, GROUND_Y - 62 + nods, { size: size * out, wide: -way })
    if (isMum)
      on.put("bun", head, GROUND_Y - 62 + nods - 124 * size, { size: out })
    on.put("alarm", side + way * 142, GROUND_Y - 142 + nods, { size: out })
    return
  }
  const high = gone ? gone * 9 - (gone * gone) / 6 : 0
  const y = GROUND_Y - high
  const stride = x / 24
  if (!gone) {
    // His suds.
    for (const i of range(5)) {
      on.put(
        "foam",
        x - way * (52 + i * 21),
        GROUND_Y - 9 - ((i * 7 + time) % 11),
        {
          size: 1.1 - i * 0.16,
          alpha: 1 - i * 0.14,
        },
      )
    }
  }
  const lifts = Math.abs(Math.sin(stride)) * 6
  const head = walker(on, { x: x - way * 14, y, way, stride }, size, {
    turn: gone / 6,
    isMum,
    lift: lifts,
  })
  // A toothbrush as a broom.
  const hand: Point = [x + way * 32, y - 74 - lifts]
  if (!gone) on.tube([[x + way * 4, head + 34], hand], 8, SKIN)
  on.put("brush", hand[0], hand[1], { wide: way, turn: -way * gone * 0.3 })
}

const drawFish = (on: On, { x, t }: Fish) => {
  if (t < SPIT.bubbles) {
    for (const i of range(9)) {
      const up = (t * 2 + i * 17) % 60
      on.put("bubble", x - 64 + i * 16, MOLAR.y - 6 - up, {
        size: (0.6 + (i % 3) * 0.35) * Math.min(1, (60 - up) / 14),
      })
    }
    on.put("alarm", x, MOLAR.y + 54, { size: 0.85 + t * 0.008 })
    return
  }
  // It dives back in with its mouth first, too.
  const over = clamp(((t - SPIT.bubbles) / SPIT.leap - 0.42) / 0.16, 0, 1)
  on.put("fish", x, fishY(t), {
    turn: over * Math.PI,
    high: 1 + Math.sin(t / 2) * 0.05,
  })
}

/** How high the spit is, and the molars that come up with it. */
const floodOf = (s: Eater) => {
  const ends = s.t - SPIT.warn - SPIT.flood
  const gone = clamp(ends / SPIT.drain, 0, 1)
  const deep = clamp((s.t - 10) / (SPIT.warn - 10), 0, 1) * (1 - gone)
  return { molars: ease(s.t / 44) * (1 - gone), deep }
}

const drawInside = (on: On, front: On, s: Eater, time: number) => {
  on.put("backdrop", 0, 0)
  const down = jaw(s)
  const isSick = s.mood === "spat"
  // The dangly bit. It has a face, as everything has.
  const ouch = s.ouch > 0 ? shake(time, 7) : 0
  const swing = shake(time * (isSick ? 0.34 : 0.045), isSick ? 33 : 7) + ouch
  const long = UVULA.bottom + 40
  const lean = Math.asin(clamp(swing / long, -1, 1))
  const stem: Point = [
    UVULA.x + swing - Math.sin(lean) * 150,
    UVULA.bottom - Math.cos(lean) * 150,
  ]
  on.tube([[UVULA.x, -40], stem], 30, "#e5607e", PINK_LIGHT)
  on.put(
    s.ouch > 0 || isSick ? "uvulaHurt" : "uvula",
    UVULA.x + swing,
    UVULA.bottom,
    {
      turn: -lean,
    },
  )
  on.put("cheek", 0, 330, { wide: 1 + Math.sin(time / 30) * 0.05 })
  on.put("cheek", PAGE_WIDTH, 330, { wide: -1 - Math.sin(time / 30) * 0.05 })
  if (s.mood === "spit") {
    // Drool runs down first, so that everybody sees what is coming.
    const { molars } = floodOf(s)
    if (s.t < SPIT.warn) {
      for (const x of [150, 340, 640, 940, 1130]) {
        on.put("drool", x + shake(time + x, 2), 130, {
          high: ease(s.t / 60) * 2.2,
          wide: 1.1,
          alpha: 0.9,
        })
      }
    }
    for (const x of MOLARS) {
      const shakes = s.fish.some(
        (fish) => fish.x === x && fish.t < SPIT.bubbles,
      )
      const y = mix(PAGE_HEIGHT + 20, MOLAR.y, molars)
      on.put("molar", x + (shakes ? shake(time, 5) : 0), y, { size: 1.04 })
    }
    for (const fish of s.fish) drawFish(on, fish)
  }
  // The tongue is the floor.
  on.put("floor", 0, GROUND_Y + 3 + Math.sin(time / 20) * 2)

  // The upper jaw. Where a tooth is missing it is hollow, which is the room for who stands there.
  s.teeth.forEach((tooth, i) => {
    if (isThere(tooth)) drawTooth(on, s, i, time)
  })
  on.put("jaw", 0, GUM_Y + down)
  s.teeth.forEach((tooth, i) => {
    if (isThere(tooth)) return
    const open = 1 - tooth.grown / GROW
    const high = (34 + 170 * clamp(down / JAW_SHUT, 0, 1)) * open
    if (open > 0.05)
      on.put("hole", toothX(i), GUM_Y + down + 4, { high: high / 98 })
    drawTooth(on, s, i, time)
  })
  const warn = chompWarn(s)
  if (s.mood === "chomp" && s.t < warn) {
    s.teeth.forEach((tooth, i) => {
      if (tooth.isOut) spot(on, toothX(i), 58, 12, 0xfff3c4, 0.9)
      else spot(on, toothX(i), 52, 9, 0x3b0a18, 0.15 + 0.5 * (s.t / warn))
    })
  }
  if (isBiting(s))
    on.put("chomp", MIDDLE, 290, { turn: -0.06 + shake(time, 0.01) })
  for (const { x, y, vx, vy, size } of s.fallen) {
    on.put("fallen", x, y, {
      size,
      turn: (y / 90) * (vx < 0 ? -1 : 1) + vy * 0.01,
    })
  }
  s.garys.forEach((gary, i) => drawGary(on, gary, i === 1, time))

  // In front of the player: what one falls into, and the lower teeth.
  if (s.mood === "spit") {
    const { deep } = floodOf(s)
    if (deep > 0) {
      const level = mix(PAGE_HEIGHT + 40, GROUND_Y - 4, deep)
      front.put(
        "spit",
        Math.sin(time / 26) * 30,
        level + Math.sin(time / 9) * 3,
      )
    }
  }
  front.put("lower", 0, 690)
  if (!isSick) return
  // It turns green, and the wave comes up from the throat.
  const gag = clamp(s.t / SPAT.gag, 0, 1)
  cover(front, 0x7fb03a, 0.4 * gag)
  if (gag > 0.1) {
    const size = 7 * gag ** 3
    front.put("wave", MIDDLE, 420, { size, turn: shake(time * 0.2, 0.06) })
  }
}

/** Its mouth shuts around you, then it is dark, and then you see where you are. */
const drawBite = (on: On, s: Eater) => {
  const shut = clamp((s.t - EATEN.reel) / (EATEN.shut - EATEN.reel), 0, 1) ** 2
  if (shut <= 0) return
  if (s.t >= EATEN.shut) {
    // It opens again for one to look around.
    const light = clamp((s.t - EATEN.open) / 12, 0, 1)
    if (light < 1) cover(on, 0x21040c, 1 - light)
    if (s.t < EATEN.open) {
      on.put("gulp", MIDDLE, 290, {
        size: 1 + (s.t - EATEN.shut) / 40,
        turn: shake(s.t, 0.03),
      })
    }
    return
  }
  for (const way of [1, -1]) {
    const at =
      way > 0 ? mix(-140, 470, shut) : mix(PAGE_HEIGHT + 140, 455, shut)
    for (const i of range(9)) {
      const x = i * 160 + (way > 0 ? 80 : 0)
      on.put(i === 3 && way > 0 ? "goldTooth" : "tooth", x, at - way * 160, {
        size: 1.28,
        high: way,
      })
    }
    on.put("jaw", 0, at - way * 150, { high: way })
    cover(on, 0x21040c, 0.25 * shut)
  }
}

/** It is sick, and all that lived in there has to look for another home. */
const drawSpat = (on: On, front: On, s: Eater, time: number) => {
  const t = s.t - SPAT.gag
  on.put("puddle", s.puddle, GROUND_Y + 6)
  const home = s.puddle < 700 ? 1 : -1
  for (const [i, land] of [130, 260].entries()) {
    const at = t - i * 12
    if (at <= 0) continue
    // Out of the mouth in a bow, and then off with their things.
    const fly = clamp(at / SPAT.land, 0, 1)
    const walk = Math.max(0, at - SPAT.land - 26) * 5
    const huff = walk === 0 && fly === 1 ? shake(time, 3) : 0
    const x = mix(670, 670 + home * land, fly) + home * walk + huff
    const y = mix(110, GROUND_Y, fly) - Math.sin(fly * Math.PI) * 60
    const stride = walk > 0 ? at / 4 : 0
    const bob = Math.abs(Math.sin(stride)) * 7
    const turn = fly < 1 ? fly * Math.PI * 2 : 0
    on.put(i ? "suitcase1" : "suitcase0", x - home * 62, y - bob * 0.6, {
      turn,
    })
    walker(on, { x, y, way: home, stride }, i ? 0.52 : 0.46, {
      turn,
      isMum: i === 1,
      lift: bob,
    })
  }
  // The wave that carries everybody out hides the change of place.
  if (t < 26) cover(front, SPITTLE, clamp(1 - (t - 8) / 18, 0, 1))
  if (t < 60) {
    front.put("bleugh", MIDDLE, 300, {
      size: 0.85 + t / 130,
      turn: -0.08,
      alpha: clamp((60 - t) / 20, 0, 1),
    })
  }
}

/** Benji's tiger that is larger than the page. All of it is put where the arena begins. */
export const createEaterArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const all = await Assets.load<Texture>({ src: sheet, data })
  const pieces = cut<Piece>(all, places)
  const behind = createStage(pieces)
  const front = createStage(pieces)

  return {
    behind: behind.view,
    front: front.view,
    textures: [all],
    show(before: Eater | null, now: Eater | null, alpha: number, time: number) {
      behind.begin()
      front.begin()
      if (now) {
        const isSame = before?.mood === now.mood && before.beat === now.beat
        const s = isSame ? blend(before, now, alpha) : now
        const isOut = s.mood === "spat" && s.t >= SPAT.gag
        const isSwallowed = s.mood === "eaten" && s.t >= EATEN.open
        if ((s.isInside && !isOut) || isSwallowed)
          drawInside(behind, front, s, time)
        else drawOutside(behind, s, time)
        if (s.mood === "eaten") drawBite(front, s)
        if (isOut) drawSpat(behind, front, s, time)
      }
      behind.end()
      front.end()
    },
  }
}
