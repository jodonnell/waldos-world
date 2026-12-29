import { Assets, Container, Graphics, Sprite, type Texture } from "pixi.js"
import art from "@/assets/tigers/parts.json"
import {
  ARTISTS,
  CHEAT_STEPS,
  REDRAWN_STEPS,
  THROWS_AT,
  type Artist,
  type Beast,
} from "@/src/sim/beast"
import { allBy, STYLES, type Artists, type Style } from "./artists"

const FILES = import.meta.glob<string>("@/assets/tigers/*/*.webp", {
  eager: true,
  import: "default",
})

const LEGS = ["farFront", "farHind", "nearFront", "nearHind"] as const
type Leg = (typeof LEGS)[number]
type Joint = "neck" | "tail" | Leg
type Part = "head" | "tail" | "body" | "bald" | Leg

/** Where its feet are under its middle, which is where the game says it is. */
const FEET = 45
/** Those whose near legs are in front of the body. On the others they are under it. */
const HAS_SHOULDERS: readonly Style[] = ["anime", "real"]
/** How long it puffs up for as somebody else has drawn it. */
const POP_STEPS = 16
/** On its back it lies on its head, which is larger than it is. */
const OVER = 30
const RED = 0xff8f80
const SKATE = "#d8392b"

/** Who is seen to have drawn it: for a while, it is torn between two of them. */
const drawnBy = ({ mood, artist, since }: Beast): Artist => {
  if (mood !== "redrawn") return artist
  const part = since / REDRAWN_STEPS
  const isNew = part > 0.8 || Math.floor(part * part * 22) % 2 === 1
  return isNew ? artist : ARTISTS[ARTISTS.indexOf(artist) - 1]
}

/** How it holds itself. Angles are for a tiger that looks to the left, as they are drawn. */
const poseOf = ({ mood, plan, since, vy, hurt }: Beast, time: number) => {
  const run = time * 0.42
  const swing = (size: number, speed = 1) =>
    [0, 2.4, Math.PI, 5.2].map((at) => Math.sin(run * speed + at) * size)
  const still = {
    lift: 0,
    squash: 1,
    turn: 0,
    head: Math.sin(time * 0.07) * 0.03,
    reach: 0,
    tail: Math.sin(time * 0.12) * 0.16,
    legs: [0, 0, 0, 0],
  }
  switch (mood) {
    case "prowl":
      if (plan === "pounce") {
        const tail = Math.sin(time * 0.6) * 0.2
        return { ...still, squash: 0.84, head: -0.06, tail }
      }
      if (plan === "stripes") return { ...still, squash: 1.05, tail: 0.3 }
      // It paws at the ground with one foot, its head down.
      return {
        ...still,
        turn: -0.05,
        head: -0.22,
        legs: [0, 0, Math.sin(run * 1.6) * 0.4, 0],
      }
    case "gleam": {
      const isHigh = plan === "fly"
      return {
        ...still,
        squash: isHigh ? 1 : 0.8,
        head: isHigh ? 0.12 : -0.1,
        tail: 0.45,
        legs: isHigh ? [0.8, 0.5, 0.65, 0.35] : [0.2, -0.3, 0.3, -0.2],
      }
    }
    case "zip":
      return {
        ...still,
        squash: 0.86,
        reach: -14,
        tail: 0.5,
        legs: [0.95, -0.95, 0.8, -0.8],
      }
    case "yell": {
      const shake = Math.sin(time * 2.3) * Math.min(1, since / 90)
      return {
        ...still,
        turn: 0.06 + shake * 0.02,
        head: 0.16 + shake * 0.06,
        legs: [0.25, -0.2, 0.2, -0.25],
        tail: 0.5 + shake * 0.1,
      }
    }
    case "beam":
      return {
        ...still,
        turn: -0.04 + Math.sin(time * 2.7) * 0.02,
        head: -0.08,
        reach: 6 + Math.sin(time * 2.1) * 2,
        legs: [0.35, -0.35, 0.3, -0.3],
        tail: 0.6,
      }
    case "charge": {
      const lift = -Math.abs(Math.sin(run)) * 8
      const reach = -6
      return {
        ...still,
        lift,
        reach,
        legs: swing(0.65),
        tail: 0.3,
        turn: Math.sin(run) * 0.05,
        head: -0.1,
      }
    }
    case "shake": {
      // Itself off, as when it is wet, and then it gets its breath back.
      const much = Math.max(0, 1 - since / 70)
      return {
        ...still,
        turn: Math.sin(time * 1.5) * 0.1 * much,
        squash: 1 + Math.sin(time * 0.3) * 0.02 - much * 0.05,
        head: Math.sin(time * 1.5 + 1.2) * 0.3 * much + 0.08,
        tail: Math.sin(time * 1.5 + 2) * 0.5 * much,
      }
    }
    case "leap":
    case "pounce":
      return {
        ...still,
        turn: Math.max(-0.35, Math.min(0.35, -vy * 0.02)),
        reach: -8,
        legs: [0.7, -0.7, 0.55, -0.55],
        tail: 0.4,
        squash: 1.06,
      }
    case "skate":
      return {
        ...still,
        turn: -0.08,
        legs: [0.3, -0.3, 0.2, -0.2],
        head: Math.sin(time * 0.5) * 0.12,
        tail: 0.5,
      }
    case "redrawn":
      return {
        ...still,
        turn: Math.sin(time * 1.9) * 0.07,
        squash: 1 + Math.sin(time * 1.3) * 0.12,
        head: Math.sin(time * 1.1) * 0.25,
        legs: swing(0.3, 2),
      }
    case "reeling":
      return {
        ...still,
        turn: 0.22 + Math.sin(time * 0.5) * 0.08,
        head: Math.sin(time * 0.35) * 0.25,
        legs: swing(0.25, 1.4),
      }
    case "dizzy":
      return {
        ...still,
        turn: Math.PI + Math.sin(time * 0.2) * 0.08,
        head: Math.sin(time * 0.2) * 0.2,
        legs: swing(0.3, 0.7),
      }
    case "stripes":
      return { ...still, squash: 1 + Math.sin(since * 0.9) * 0.05, tail: 0.3 }
    case "bald":
      return {
        ...still,
        squash: 0.88 + Math.sin(time * 1.6) * 0.015,
        head: 0.12,
        tail: -0.3,
      }
    case "rest":
      return { ...still, squash: 0.95 + Math.sin(time * 0.25) * 0.03 }
    default:
      return { ...still, turn: hurt * 0.01 }
  }
}

const skateOn = (pen: Graphics, x: number, y: number, roll: number) => {
  pen
    .moveTo(x - 13, y - 5)
    .lineTo(x + 9, y - 5)
    .stroke({ color: SKATE, width: 4, cap: "round" })
  for (const wheel of [x - 9, x + 5]) {
    pen
      .circle(wheel, y, 5)
      .fill({ color: "#fff6e6" })
      .stroke({ color: SKATE, width: 3 })
      .moveTo(wheel, y)
      .lineTo(wheel + Math.cos(roll) * 4, y + Math.sin(roll) * 4)
      .stroke({ color: SKATE, width: 2 })
  }
}

/** The tiger as the kids have drawn it, to be put where it is. */
export const createTigerArt = async () => {
  const load = async (style: Style) => {
    const parts = Object.keys(art[style].parts) as Part[]
    const textures = await Promise.all(
      parts.map(async (part) => {
        const src = FILES[`/assets/tigers/${style}/${part}.webp`]
        const data = { autoGenerateMipmaps: true }
        return [part, await Assets.load<Texture>({ src, data })] as const
      }),
    )
    return [style, Object.fromEntries(textures)] as const
  }
  const textures = Object.fromEntries(
    await Promise.all(STYLES.map(load)),
  ) as Record<Style, Record<Part, Texture>>

  const view = new Container()
  view.visible = false
  /** All are drawn looking to the left, and whoever shows it wants it to the right. */
  const rig = new Container({ scale: { x: -1, y: 1 } })
  view.addChild(rig)

  const jointOf = (style: Style, joint: Joint): readonly number[] =>
    art[style].joints[joint]
  /** Where a joint of the body is, from its middle. */
  const onBody = (style: Style, joint: Joint) => {
    const { middle, ground, scale } = art[style]
    const [x, y] = jointOf(style, joint)
    return { x: (x - middle) * scale, y: FEET - (ground - y) * scale }
  }

  /** A part that turns around the joint that holds it. */
  const hang = (style: Style, part: Part, joint: Joint, scale: number) => {
    const sprite = new Sprite(textures[style][part])
    const [x, y] = jointOf(style, joint)
    const [left, top] = art[style].parts[part]
    sprite.pivot.set((x - left) * art.ratio, (y - top) * art.ratio)
    sprite.scale.set(scale / art.ratio)
    return sprite
  }

  const build = (artists: Artists) => {
    const { body } = artists
    const { scale } = art[body]
    const [head, tail] = [
      hang(artists.head, "head", "neck", art[artists.head].scale),
      hang(artists.tail, "tail", "tail", art[artists.tail].scale),
    ]
    const legs = LEGS.map((leg) => {
      const style = leg.endsWith("Front") ? artists.front : artists.back
      const at = onBody(body, leg)
      // However long it is where it comes from, here it reaches the ground.
      const long = art[style].feet[leg] - jointOf(style, leg)[1]
      const down = (FEET - at.y) / long
      const sprite = hang(style, leg, leg, down)
      if (style === body) sprite.scale.x = scale / art.ratio
      const holder = new Container()
      const skate = new Graphics()
      holder.addChild(sprite, skate)
      return { holder, skate, at, long: FEET - at.y }
    })
    const trunk = new Container()
    const [whole, bald] = (["body", "bald"] as const).map((part) => {
      const sprite = new Sprite(textures[body][part])
      const { middle, ground } = art[body]
      const [left, top] = art[body].parts[part]
      sprite.position.set(
        (left - middle) * scale,
        FEET - (ground - top) * scale,
      )
      sprite.scale.set(scale / art.ratio)
      return sprite
    })
    trunk.addChild(bald, whole)
    const [far, near] = [legs.slice(0, 2), legs.slice(2)].map((pair) =>
      pair.map(({ holder }) => holder),
    )
    const order = HAS_SHOULDERS.includes(body)
      ? [tail, ...far, trunk, ...near, head]
      : [tail, ...far, ...near, trunk, head]
    const all = new Container()
    all.addChild(...order)
    rig.addChild(all)
    return { all, head, tail, legs, whole, body }
  }

  const rigs = new Map(STYLES.map((style) => [style, build(allBy(style))]))
  let shown: { style: Style; since: number } | null = null

  return {
    view,
    textures: Object.values(textures).flatMap((parts) => Object.values(parts)),
    /** Shows it, if it isn't Waldo's own. */
    show(beast: Beast | null, time: number): boolean {
      const artist = beast?.kind === "tiger" ? drawnBy(beast) : "waldo"
      view.visible = artist !== "waldo"
      if (!beast || artist === "waldo") {
        shown = null
        return false
      }
      if (shown?.style !== artist) shown = { style: artist, since: time }
      const made = rigs.get(artist)!
      for (const each of rigs.values()) each.all.visible = each === made
      const { head, tail, legs, whole, body } = made
      const pose = poseOf(beast, time)
      const { mood, isCheating, since, hurt } = beast
      const age = Math.max(0, time - shown.since)
      const pop = 1 + 0.35 * Math.max(0, 1 - age / POP_STEPS)

      rig.pivot.set(0, FEET)
      const isOver = mood === "dizzy"
      const [x, y] = [hurt * 1.6, isOver ? -FEET - OVER : FEET]
      rig.position.set(-x, y + pose.lift)
      rig.rotation = pose.turn + hurt * 0.01
      const size = pop * (1 + hurt * 0.008)
      rig.scale.set(-size, size * pose.squash)

      const neck = onBody(body, "neck")
      head.position.set(neck.x + pose.reach, neck.y)
      head.rotation = pose.head
      const end = onBody(body, "tail")
      tail.position.set(end.x, end.y)
      tail.rotation = pose.tail
      const drawn = mood === "cheated" ? since / CHEAT_STEPS : 1
      const hasSkates = isCheating && beast.artist === "anime"
      const roll = mood === "skate" || isOver ? time * 0.9 : 0
      legs.forEach(({ holder, skate, at, long }, index) => {
        holder.position.set(at.x, at.y)
        holder.rotation = pose.legs[index]
        skate.clear()
        if (hasSkates && index < drawn * legs.length) {
          skateOn(skate, 0, long, roll)
        }
      })
      const thrown = THROWS_AT.filter((step) => step <= since).length
      whole.alpha =
        mood === "bald"
          ? 0
          : mood === "stripes"
            ? 1 - thrown / THROWS_AT.length
            : 1
      rig.tint = hurt > 3 ? RED : 0xffffff
      return true
    },
  }
}
