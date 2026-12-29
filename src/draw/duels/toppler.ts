import { Assets, type Texture } from "pixi.js"
import places from "@/assets/duels/toppler.json"
import sheet from "@/assets/duels/toppler.webp"
import { GROUND_Y } from "@/src/sim/terrain"
import {
  AFRAID,
  bodyAt,
  CHEAT,
  clamp,
  ease,
  END,
  FALL,
  FEET,
  frontOf,
  HALF,
  headAt,
  isStuck,
  KINDS,
  landingZone,
  lean,
  LICK,
  lickTip,
  LODGER,
  LOOSE,
  MARCH,
  marchTo,
  mix,
  mouthAt,
  on as onBody,
  PEEK,
  peekerAt,
  RISE,
  SPEW,
  STOMP,
  TEETER,
  topFoot,
  WRECK,
  type Kind,
  type Loose,
  type Toppler,
} from "@/src/sim/toppler"
import { blend } from "./blend"
import { bend, range, shake, spot } from "./shapes"
import { createStage, cut, type Point, type Stage } from "./stage"

type Piece = keyof typeof places
type On = Stage<Piece>
type Spot = Readonly<{ x: number; y: number }>

const ORANGE = "#ee7f33"
const ORANGE_LIGHT = "#ffb070"
const PINK = "#ea6483"
const PINK_LIGHT = "#ffb3c3"
const RED = 0xffd6cc
const SHADOW = 0x5a1a1a
/** The parts of a leg are this long as they are drawn. */
const LONG = 100
/** From the sole of a shoe to where the leg goes into it. */
const ANKLE = { x: 13, y: -40 }
/** It grows up out of the small one for so long. */
const GROWS = 58

const numbered = (name: "shoe" | "eye", slot: number) =>
  `${name}${slot}` as Piece
/** From one place to another, for a piece that hangs down as it is drawn. */
const stretch = (on: On, name: Piece, from: Point, to: Point, tint: number) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  on.put(name, from[0], from[1], {
    high: Math.hypot(dx, dy) / LONG,
    turn: -Math.atan2(dx, dy),
    tint,
  })
}

/** A leg from the hip to the foot, with a knee that bends more the nearer they are. */
const drawLeg = (
  on: On,
  hip: Spot,
  foot: Spot,
  slot: number,
  way: number,
  {
    ache = 0,
    turn = 0,
    soft = 0.45,
  }: Readonly<{ ache?: number; turn?: number; soft?: number }> = {},
) => {
  const [c, n] = [Math.cos(turn), Math.sin(turn)]
  const ankle: Point = [
    foot.x + ANKLE.x * way * c - ANKLE.y * n,
    foot.y + ANKLE.x * way * n + ANKLE.y * c,
  ]
  const long = Math.hypot(foot.x - hip.x, foot.y - hip.y)
  const out = (slot < 3 ? -1 : 1) * (Math.max(0, 300 - long) * soft + 12)
  const wiggle = ache > 0 ? Math.sin(ache * 2.6) * 9 : 0
  const knee: Point = [
    (hip.x + foot.x) / 2 + out + wiggle,
    (hip.y + foot.y) / 2,
  ]
  const tint = ache > 0 ? RED : 0xffffff
  stretch(on, "thigh", [hip.x, hip.y], knee, tint)
  stretch(on, "shin", knee, ankle, tint)
  on.put(numbered("shoe", slot), foot.x, foot.y, { wide: -way, turn })
}
/** While it tumbles its legs would go through the ground: then they bend. */
const aboveGround = ({ x, y }: Spot): Spot => ({
  x,
  y: Math.min(y, GROUND_Y + 2),
})

/** Molly, Blink or Nigel. */
const drawLodger = (
  on: On,
  kind: Kind,
  { x, y }: Spot,
  time: number,
  way: number,
  swollen = 1,
) => {
  if (kind === "teeth") {
    const gap = 3 + Math.abs(Math.sin(time / 3)) * 13
    on.put("mollyLow", x, y + gap / 2 + 7, { wide: way })
    on.put("mollyTop", x, y - gap / 2 - 3, { wide: way })
    return
  }
  if (kind === "flyer") {
    const flap = Math.sin(time / 3.5) * 0.7
    for (const side of [-1, 1]) {
      on.put("wing", x + side * 20, y - 3, {
        wide: side,
        turn: side * (-0.25 + flap),
      })
    }
    on.put("blink", x, y, { wide: way })
    return
  }
  if (kind === "nose") {
    const isFull = swollen > 1.25
    on.put("nigel", x + shake(time * 0.5, isFull ? 4 : 1), y + 28, {
      size: swollen,
      wide: way,
      tint: isFull ? 0xff9a86 : 0xffffff,
    })
    return
  }
  if (kind === "snot") {
    on.put("snot", x, y, { wide: way * (1 + shake(time * 0.4, 0.1)) })
    return
  }
  on.put("drop", x, y)
}
const suitcaseOf = (kind: Kind) => `suitcase${KINDS.indexOf(kind)}` as Piece

const drawLoose = (on: On, leg: Loose) => {
  const { x, up, slot, hop, t } = leg
  if (leg.flat > 0) {
    on.put("flat", x, GROUND_Y + 2, {
      alpha: clamp((41 - leg.flat) / 10, 0, 1),
    })
    return
  }
  const waits = hop < 0 || leg.isLeaving
  const crouch = !waits && t <= LOOSE.crouch ? ease(t / LOOSE.crouch) * 26 : 0
  const way = leg.to < x || (leg.to === x && slot < 3) ? -1 : 1
  // Where it will come down shows as soon as it crouches.
  if (!waits && t > 0) {
    const near = Math.min(1, t / LOOSE.crouch)
    spot(on, leg.to, 22 + 16 * near, 9, SHADOW, 0.65)
  }
  const foot = { x, y: GROUND_Y - up }
  const top = {
    x: x + (hop < 0 ? Math.sin(t / 4) * 10 : -way * crouch * 0.6),
    y: foot.y - 140 + crouch * 1.5,
  }
  drawLeg(on, top, foot, slot, way, { soft: crouch / 160 })
  on.put(numbered("eye", slot), top.x, top.y - 6, { size: 1.05, wide: way })
}

const drawTongue = (on: On, s: Toppler, mouth: Spot) => {
  const isReady = s.t >= LICK.ready
  const ready = ease(s.t / LICK.ready)
  const tip = lickTip(s)
  const gone = s.reach >= LICK.far ? (s.t - s.times) / LICK.curl : 0
  const curls = isReady ? 0 : Math.sin(s.t / 2.5) * 7 - s.side * 60 * ready
  const end = {
    x: tip.x - s.side * ((1 - ready) * 20 + gone * 300) + curls,
    y: mix(mouth.y + 60, tip.y, isReady ? 1 - gone : ready),
  }
  const middle: Point = [mix(mouth.x, end.x, 0.55), mix(mouth.y, end.y, 0.28)]
  const path = bend([mouth.x, mouth.y + 10], middle, [end.x, end.y])
  on.tube(path, 38, PINK, PINK_LIGHT)
  on.put("tip", end.x, end.y, { wide: s.side })
}

/** Where all falls to shows before it does. */
const drawShadows = (on: On, s: Toppler, head: Spot, isLying: boolean) => {
  if (s.mood === "teeter" || s.mood === "fall") {
    const near = s.mood === "fall" ? 1 : s.t / TEETER
    const zone = landingZone(s)
    const middle = zone.left + zone.width / 2
    const wide = (zone.width / 2) * mix(0.55, 1, near * 3)
    spot(on, middle, wide, 17, SHADOW, 0.25 + 0.4 * near)
  }
  s.legs.forEach((leg, i) => {
    if (leg.hp <= 0 || isLying) return
    const marches = s.mood === "march" && s.t <= MARCH.up
    const x = marches ? marchTo(s, i) : leg.x
    if (leg.up > 8) spot(on, x, 42, 11, SHADOW, 0.3 + leg.up / 400)
    else spot(on, leg.x, 40, 8, SHADOW, 0.22)
  })
  for (const { kind, t, x } of s.critters) {
    if (kind !== "drop" || t < SPEW.rise) continue
    const near = Math.min(1, (t - SPEW.rise) / SPEW.mark)
    spot(on, x, 12 + 18 * near, 9, SHADOW, 0.7)
  }
  if (s.mood === "wreck" && s.t < WRECK.ready) {
    for (const i of range(4)) {
      const dark = 0.12 + 0.35 * (s.t / WRECK.ready) - i * 0.05
      spot(on, head.x + s.side * (120 + i * 90), 28, 10, SHADOW, dark)
    }
  }
}

/** All of them have had enough, and go, each its own way. */
const drawLeaving = (on: On, s: Toppler, time: number) => {
  for (const [i, from] of FEET.entries()) {
    const way = i < 3 ? -1 : 1
    const off = Math.max(0, s.t - 10 - i * 3)
    const x = s.wasAt.x + from + way * off * 8
    const y = GROUND_Y - Math.abs(Math.sin(off / 5 + i)) * 34
    drawLeg(on, { x, y: y - 140 }, { x, y }, i, way)
    on.put(numbered("eye", i), x, y - 146, { size: 1.05, wide: way })
  }
  for (const [i, kind] of KINDS.entries()) {
    const at = s.t - 34 - i * 14
    if (at <= 0) continue
    const way = s.wasAt.x < 640 ? 1 : -1
    const fly = Math.min(1, at / 26)
    const walk = Math.max(0, at - 40) * 5
    const x = s.wasAt.x + way * (fly * (120 + (2 - i) * 85) + walk)
    const bob = Math.abs(Math.sin(walk / 22)) * 9
    const y =
      mix(430, GROUND_Y - HALF[kind], fly) - Math.sin(fly * Math.PI) * 120 - bob
    const ground = fly < 1 ? y + 30 : GROUND_Y - bob * 0.5
    on.put(suitcaseOf(kind), x - way * 56, ground)
    drawLodger(on, kind, { x, y }, time, walk > 0 ? way : -way)
  }
}

const drawAll = (on: On, s: Toppler, time: number) => {
  const front = frontOf(s)
  const wide = s.isFlipped ? -1 : 1
  // As it comes, it grows up from the ground.
  const isNew = s.mood === "rest" && s.shown.length === 0 && !s.isOver
  const grown = isNew ? ease(s.clock / GROWS) : 1
  const grow = ({ x, y }: Spot) => ({
    x: mix(s.x, x, 0.35 + 0.65 * grown),
    y: mix(GROUND_Y - 60, y, grown),
  })
  const size = 0.32 + 0.68 * grown
  const body = { ...bodyAt(s), ...grow(bodyAt(s)) }
  const head = { ...headAt(s), ...grow(headAt(s)) }
  const base = s.isOver ? Math.PI : 0
  const tilt = body.turn - base
  /** A place on it as if it stood straight. */
  const at = (x: number, y: number): Spot => ({
    x: body.x + (x * Math.cos(tilt) - y * Math.sin(tilt)) * size,
    y: body.y + (x * Math.sin(tilt) + y * Math.cos(tilt)) * size,
  })
  const isLying = ["fall", "down", "rise", "end"].includes(s.mood)
  drawShadows(on, s, head, isLying)

  // Which way will it go? Its eye is afraid of falling on its face, and the hand at its back of falling on its bottom.
  const leans = lean(s)
  const isGoing = s.mood === "teeter" || s.mood === "fall"
  const isDone = ["down", "rise", "dizzy", "end"].includes(s.mood)
  const goes = isGoing
    ? s.side
    : isDone || Math.abs(leans) <= AFRAID
      ? 0
      : Math.sign(leans)
  const isTailAfraid = goes === -front
  const tail = grow(onBody(s, 205, -70))
  const hand = {
    x: tail.x - (isTailAfraid ? front * 46 : 0),
    y: tail.y - (isTailAfraid ? 14 : 0),
  }
  on.put("tail", hand.x, hand.y, {
    size: size * (isTailAfraid ? 1.2 : 1),
    wide,
    turn:
      body.turn +
      Math.sin(time / (isTailAfraid ? 3 : 16)) * (isTailAfraid ? 0.42 : 0.22),
  })
  if (isTailAfraid) {
    on.ink(
      [-1, 0, 1].map((side) => {
        const turn = -Math.PI / 2 + side * 0.5
        const from = (far: number): Point => [
          hand.x + Math.cos(turn) * far,
          hand.y + Math.sin(turn) * far,
        ]
        return [from(112), from(136)]
      }),
      5,
    )
  }

  // The legs on its back, that Waldo had drawn.
  const drawn =
    s.mood === "cheat" ? (s.t - CHEAT.reel) / CHEAT.each : s.isCheated ? 6 : 0
  for (const i of range(Math.ceil(clamp(drawn, 0, 6)))) {
    const kick = s.mood === "fall" ? 0 : Math.sin(time / 9 + i * 1.7) * 14
    const foot = topFoot(s, i)
    // The newest one is still growing out of Waldo's pencil.
    const part = s.mood === "cheat" ? ease(drawn - i + 0.25) : 1
    drawLeg(
      on,
      at(FEET[i] * 0.72, -50),
      aboveGround(at(foot.x, mix(-60, foot.y, part))),
      i,
      i % 2 ? 1 : -1,
      { turn: tilt + Math.PI + kick * 0.02 },
    )
  }
  // The legs that it stands on.
  if (s.mood !== "end") {
    s.legs.forEach((leg, i) => {
      if (leg.hp <= 0) {
        const stump = at(FEET[i] * 0.72, isLying ? 60 : 84)
        on.put("stump", stump.x, stump.y, { turn: tilt })
        return
      }
      const hip = at(FEET[i] * 0.72, 55)
      if (s.mood === "rise") {
        const x = mix(hip.x, leg.x, s.t / RISE)
        drawLeg(on, hip, { x, y: GROUND_Y }, i, front)
        return
      }
      if (isLying) {
        // In the air it kicks. Lying down, they stick up.
        const kick = Math.sin(time / 4 + i * 2) * 26
        const isDown = s.mood === "down"
        const foot = isDown
          ? {
              x: hip.x - s.side * 150 + kick * 0.6,
              y: hip.y - 118 + i * 9 + kick,
            }
          : aboveGround(at(FEET[i] * 1.05 + kick, 290))
        const turn = isDown ? -s.side * 1.9 + kick * 0.01 : tilt
        drawLeg(on, hip, foot, i, front, { turn })
        return
      }
      const isHeld =
        s.mood === "stomp" &&
        i === s.leg &&
        s.t > STOMP.up &&
        s.t <= STOMP.up + STOMP.hold
      const x = mix(s.x, leg.x, 0.35 + 0.65 * grown)
      const foot = {
        x: x + (isHeld ? shake(time, 4) : 0),
        y: GROUND_Y - leg.up,
      }
      drawLeg(on, hip, foot, i, front, {
        ache: leg.ache,
        soft: 0.45 * grown,
      })
    })
  }

  // A neck like a sock, where its head hangs or flies.
  const jolt = s.ache > 0 ? Math.sin(s.ache * 2) * 3 : 0
  const isHurt = s.ache > 0 ? RED : 0xffffff
  const isHanging = s.isOver || s.mood === "wreck"
  if (isHanging) {
    const from = onBody(s, -165, 0)
    const middle: Point = [
      (from.x + head.x) / 2 + front * 52,
      Math.min(from.y, head.y) + 10,
    ]
    const neck = bend([from.x, from.y], middle, [head.x, head.y])
    on.tube(neck, 62, ORANGE, ORANGE_LIGHT)
    on.ink(
      neck.flatMap(([x, y], i): Point[][] => {
        if (i % 3 !== 1 || i === neck.length - 1) return []
        // Stripes go across it.
        const [nx, ny] = neck[i + 1]
        const long = Math.hypot(nx - x, ny - y) || 1
        const [ax, ay] = [-(ny - y) / long, (nx - x) / long]
        const from: Point = [x + ax * 28, y + ay * 28]
        return [[from, [x - ax * 6, y - ay * 6 + 3]]]
      }),
      9,
    )
  }

  const breath =
    s.mood === "spew" && s.t < SPEW.ready
      ? 0.1 * (s.t / SPEW.ready)
      : s.mood === "choke"
        ? Math.sin(s.t / 3) * 0.03
        : Math.sin(time / 13) * 0.006
  on.put("body", body.x + jolt, body.y, {
    size: size * (1 + breath),
    wide,
    turn: body.turn,
    tint: s.mood === "choke" ? 0xd3e08c : isHurt,
  })

  const mouth = mouthAt(s)
  const isOnFace = s.mood === "down" && front === s.side
  if (["lodgers", "choke", "spew"].includes(s.mood) || isOnFace) {
    // Wide open, so that one sees that somebody is at home.
    on.put(s.mood === "choke" ? "mawSick" : "maw", mouth.x, mouth.y, {
      high: 0.2 + 0.8 * ease(s.t / 10),
      turn: body.turn,
    })
  }
  if (s.mood === "lodgers") {
    s.peekers.forEach(({ kind, hp }, i) => {
      if (hp <= 0) return
      const peeks = peekerAt(s, i)
      const soon = s.t > PEEK.open - 26 ? Math.sin(s.t * 1.8) * 5 : 0
      const root: Point = [peeks.x * 0.6 + mouth.x * 0.4, mouth.y + 6]
      on.tube([root, [peeks.x, peeks.y]], 17, PINK, PINK_LIGHT)
      const place = { x: peeks.x + soon, y: peeks.y }
      drawLodger(on, kind, place, time, i ? 1 : -1)
    })
  }
  if (s.mood === "lick") drawTongue(on, s, mouth)

  // The head: a big eye.
  const isWild = ["teeter", "dizzy", "down", "end"].includes(s.mood)
  const turn = head.turn + (isWild ? Math.sin(time / 7) * 0.09 : 0)
  const isStrained = s.mood === "wreck" && s.t < WRECK.ready
  on.put("head", head.x + jolt, head.y, {
    size: size * (isStrained ? 1 + s.t / 400 : 1),
    wide,
    turn,
    tint: isHurt,
  })
  if (goes === front) {
    // It looks down with a tiny pupil, and sweats.
    const [c, n] = [Math.cos(turn), Math.sin(turn)]
    const eye = {
      x: head.x - 14 * wide * c - 30 * n,
      y: head.y - 14 * wide * n + 30 * c,
    }
    on.put("afraid", eye.x, eye.y, { wide, turn })
    on.put("pupil", eye.x + front * 5 + shake(time, 2), eye.y + 21)
    for (const i of range(3)) {
      const part = ((time * 1.4 + i * 14) % 42) / 42
      const side = i % 2 ? 1 : -1
      const x = head.x + side * (84 + part * 44)
      const y = head.y - 34 - Math.sin(part * 3) * 26 + part * 40
      on.put("sweat", x, y, { turn: side * -0.6, alpha: 1 - part * 0.6 })
    }
  }
  if (isStuck(s)) {
    const passed = s.t - s.times
    on.put("kissed", head.x, GROUND_Y - 4, { wide: 1 + shake(passed, 0.06) })
    if (passed < 40) {
      const x = clamp(head.x, 130, 1150)
      on.put("mwah", x, 310 - passed * 0.8, {
        turn: 0.12,
        size: 0.7 + Math.min(0.4, passed / 20),
        alpha: clamp((40 - passed) / 10, 0, 1),
      })
    }
  }
  if (isWild && s.mood !== "teeter") {
    // It sees stars, which are eyes, too.
    for (const i of range(3)) {
      const around = time / 9 + i * 2.1
      const x = head.x + Math.cos(around) * 86
      on.put(numbered("eye", i), x, head.y - 108 + Math.sin(around) * 17, {
        size: 0.62,
      })
    }
  }
  if (s.mood === "teeter") {
    on.ink(
      [-1, 1].map((side): Point[] => [
        [body.x + side * 262, body.y - 120],
        [body.x + side * 262 + s.side * 34, body.y - 98],
      ]),
      6,
    )
  }
  if (s.mood === "fall" || (s.mood === "down" && s.t < 30)) {
    const passed = s.mood === "fall" ? s.t : s.t + FALL.steps
    on.put("timber", 640, 130, {
      size: 0.75 + Math.min(0.35, passed / 40),
      turn: s.side * 0.07,
      alpha: clamp((FALL.steps + 30 - passed) / 10, 0, 1),
    })
  }
  const hasLanded = s.mood === "down" || s.mood === "dizzy"
  if ((hasLanded || s.mood === "end") && s.t < 20 + END.drop) {
    const t = s.mood === "end" ? s.t - END.drop : s.t
    const middle = s.mood === "end" ? s.wasAt.x : s.landing
    for (const side of t >= 0 && t < 20 ? [-1, 1] : []) {
      for (const i of range(4)) {
        const x = middle + side * (FALL.dust - 30 + i * 26 + t * 5)
        on.put("puff", x, GROUND_Y - 12 - i * 10 - t * 0.5, {
          size: (1.15 - i * 0.2) * (1 - t / 26),
          alpha: 1 - t / 20,
        })
      }
    }
  }

  for (const leg of s.loose) drawLoose(on, leg)
  for (const { kind, x, y, vx, t, isGrounded } of s.critters) {
    const way = vx < 0 ? -1 : 1
    if (KINDS.includes(kind)) {
      // Thrown out, with all they have, and offended.
      const flies = kind === "flyer"
      const isThrown = !isGrounded && !flies
      const low = flies ? y + 14 : isThrown ? y + 34 : GROUND_Y
      on.put(suitcaseOf(kind), x - way * (isThrown ? 46 : 60), low, {
        turn: isThrown ? Math.sin(t / 6) * 0.5 : 0,
      })
    }
    const swollen =
      kind !== "nose" || !isGrounded
        ? 1
        : t < LODGER.swell
          ? 1 + 0.6 * (t / LODGER.swell)
          : 0.7
    const runs = kind === "teeth" && isGrounded && t > LODGER.wake
    const hop = runs ? Math.abs(Math.sin(t / 5)) * 6 : 0
    drawLodger(on, kind, { x, y: y - hop }, t, way, swollen)
  }
  if (s.mood === "end") drawLeaving(on, s, time)
}

/** Benji's tiger as large as a house. All of it is put where the arena begins. */
export const createTopplerArt = async () => {
  const data = { autoGenerateMipmaps: true }
  const all = await Assets.load<Texture>({ src: sheet, data })
  const stage = createStage(cut<Piece>(all, places))

  return {
    view: stage.view,
    textures: [all],
    show(
      before: Toppler | null,
      now: Toppler | null,
      alpha: number,
      time: number,
    ) {
      stage.begin()
      if (now) {
        const isSame = before?.mood === now.mood && before.t <= now.t
        drawAll(stage, isSame ? blend(before, now, alpha) : now, time)
      }
      stage.end()
    },
  }
}
