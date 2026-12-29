import type { Artist } from "./beast"
import { boxAround, type Box } from "./box"

/** The four kids who draw. */
export type Style = Exclude<Artist, "waldo">
export const STYLES: readonly Style[] = ["anime", "abstract", "real", "weird"]
export type PartName =
  "head" | "body" | "tail" | "nearFront" | "nearHind" | "farFront" | "farHind"
type Joint = Exclude<PartName, "head" | "body"> | "neck"
type Anatomy = Readonly<{
  ground: number
  joints: Readonly<Record<Joint, readonly number[]>>
  /** The middle of each part, and how wide and high its picture is. */
  parts: Readonly<Record<PartName, readonly number[]>>
}>
/** How each kid's tiger is put together, as it is drawn: see assets/tigers. */
const ANATOMY: Readonly<Record<Style, Anatomy>> = {
  anime: {
    ground: 561,
    joints: {
      neck: [410, 375],
      tail: [708, 362],
      nearFront: [455, 462],
      nearHind: [671, 462],
      farFront: [524, 455],
      farHind: [619, 455],
    },
    parts: {
      head: [363.1, 258.1, 287, 289],
      body: [561.9, 398.1, 293, 173],
      tail: [765.0, 293.8, 102, 144],
      nearFront: [448.1, 507.5, 61, 90],
      nearHind: [665.0, 507.5, 62, 90],
      farFront: [518.8, 498.1, 56, 83],
      farHind: [613.8, 498.1, 56, 83],
    },
  },
  abstract: {
    ground: 570,
    joints: {
      neck: [395, 335],
      tail: [782, 398],
      nearFront: [410, 428],
      farFront: [498, 428],
      farHind: [665, 428],
      nearHind: [763, 428],
    },
    parts: {
      head: [235.0, 245.0, 348, 330],
      body: [591.2, 282.5, 372, 252],
      tail: [802.5, 296.2, 94, 184],
      nearFront: [405.0, 496.9, 58, 119],
      nearHind: [755.6, 496.9, 59, 119],
      farFront: [490.6, 496.9, 59, 119],
      farHind: [660.0, 496.9, 58, 119],
    },
  },
  real: {
    ground: 530,
    joints: {
      neck: [295, 245],
      tail: [588, 255],
      nearFront: [336, 326],
      farFront: [318, 317],
      nearHind: [584, 293],
      farHind: [519, 287],
    },
    parts: {
      head: [202.5, 188.1, 244, 223],
      body: [400.6, 278.8, 383, 230],
      tail: [622.5, 238.8, 130, 126],
      nearFront: [323.8, 406.2, 124, 222],
      nearHind: [585.0, 358.1, 102, 203],
      farFront: [324.4, 376.9, 103, 189],
      farHind: [508.1, 346.9, 111, 191],
    },
  },
  weird: {
    ground: 574,
    joints: {
      neck: [318, 372],
      tail: [785, 322],
      nearFront: [352, 425],
      farFront: [455, 430],
      farHind: [640, 430],
      nearHind: [752, 405],
    },
    parts: {
      head: [235.0, 211.9, 280, 339],
      body: [553.8, 408.8, 418, 262],
      tail: [821.9, 210.0, 95, 204],
      nearFront: [335.6, 500.0, 67, 122],
      nearHind: [738.8, 489.4, 72, 139],
      farFront: [441.2, 504.4, 140, 115],
      farHind: [627.5, 499.4, 150, 123],
    },
  },
}
/** Their pictures are this much smaller than those measures. */
const RATIO = 0.8
/** With this all four tigers are about as large. */
const EVEN: Readonly<Record<Style, number>> = {
  anime: 1,
  abstract: 0.93,
  real: 1.1,
  weird: 0.93,
}

/** One part by one kid, by its middle. Angles are for a tiger that looks to the left, as they are drawn. */
export type Piece = Readonly<{
  style: Style
  part: PartName
  x: number
  y: number
  size: number
  turn: number
  isTurned: boolean
}>
type Way = Readonly<{ isTurned?: boolean; turn?: number }>

/** A part that hangs by its joint: a head by its neck, a leg by its hip. A body is put by its middle. */
export const hang = (
  style: Style,
  part: PartName,
  x: number,
  y: number,
  size: number,
  { isTurned = false, turn = 0 }: Way = {},
): Piece => {
  const [cx, cy] = ANATOMY[style].parts[part],
    even = size * EVEN[style],
    way = isTurned ? -1 : 1
  const [jx, jy] =
    part === "body"
      ? [cx, cy]
      : ANATOMY[style].joints[part === "head" ? "neck" : part]
  const dx = (cx - jx) * RATIO * even,
    dy = (cy - jy) * RATIO * even
  return {
    style,
    part,
    x: x + way * (dx * Math.cos(turn) - dy * Math.sin(turn)),
    y: y + dx * Math.sin(turn) + dy * Math.cos(turn),
    size: even,
    turn,
    isTurned,
  }
}
/** Where a joint is on a body whose middle is at x and y. */
const jointAt = (
  style: Style,
  joint: Joint,
  x: number,
  y: number,
  size: number,
  { isTurned = false, turn = 0 }: Way,
) => {
  const [cx, cy] = ANATOMY[style].parts.body,
    [jx, jy] = ANATOMY[style].joints[joint],
    even = size * EVEN[style] * RATIO
  const dx = (jx - cx) * even,
    dy = (jy - cy) * even
  return {
    x: x + (isTurned ? -1 : 1) * (dx * Math.cos(turn) - dy * Math.sin(turn)),
    y: y + dx * Math.sin(turn) + dy * Math.cos(turn),
  }
}
/** Who has drawn what of it. */
export type Mix = Readonly<{
  head: Style
  body: Style
  front: Style
  hind: Style
  tail: Style
}>
export type Swing = Readonly<Partial<Record<PartName, number>>>
/** A whole tiger out of the parts of several kids, from the back to the front. `swing` turns single parts. */
export const chimera = (
  mix: Mix,
  x: number,
  y: number,
  size: number,
  {
    isTurned = false,
    turn = 0,
    swing = {},
  }: Way & Readonly<{ swing?: Swing }> = {},
): Piece[] => {
  const on = (part: Exclude<PartName, "body">, style: Style) => {
    const at = jointAt(mix.body, part === "head" ? "neck" : part, x, y, size, {
      isTurned,
      turn,
    })
    return hang(style, part, at.x, at.y, size, {
      isTurned,
      turn: turn + (swing[part] ?? 0),
    })
  }
  return [
    on("tail", mix.tail),
    on("farFront", mix.front),
    on("farHind", mix.hind),
    hang(mix.body, "body", x, y, size, { isTurned, turn }),
    on("nearFront", mix.front),
    on("nearHind", mix.hind),
    on("head", mix.head),
  ]
}
/** How high its picture is on the page. */
export const tallOf = ({ style, part, size }: Piece) =>
  ANATOMY[style].parts[part][3] * size
/** A little smaller than it is drawn. Lying on its side, wide becomes high. */
export const pieceBox = ({ style, part, x, y, size, turn }: Piece): Box => {
  const [, , wide, high] = ANATOMY[style].parts[part],
    c = Math.abs(Math.cos(turn)),
    n = Math.abs(Math.sin(turn))
  return boxAround(
    x,
    y,
    (wide * c + high * n) * size * 0.86,
    (high * c + wide * n) * size * 0.88,
  )
}
