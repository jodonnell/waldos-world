import { line, type Point, type Stroke } from "../doodle/strokes"
import {
  blob,
  chance,
  curve,
  ink,
  outline,
  sides,
  soak,
  wash,
  type Chance,
  type Context,
} from "./brush"

const DARK = "#1f1c26"

type Limb = Readonly<{
  middle: readonly Point[]
  left: readonly Point[]
  right: readonly Point[]
  width: number
}>
type Tree = Readonly<{ limbs: readonly Limb[]; tips: readonly Point[] }>

/** How large a painting of a tree is. The tree stands in the middle, below. */
export const TREE_SIZE = { width: 640, height: 470, foot: 440 }
const SEEDS = [4, 38, 23, 87, 59, 3]
export const TREES = SEEDS.length

/** An old, twisted tree that stands at 0, 0. */
const grow = (kind: number): Tree => {
  const random = chance(SEEDS[kind % TREES])
  const limbs: Limb[] = []
  const tips: Point[] = []
  const branch = (
    from: Point,
    angle: number,
    long: number,
    width: number,
    depth: number,
  ) => {
    const points = [from]
    let [x, y] = from
    let turn = angle
    for (let i = 0; i < 5; i += 1) {
      turn += random(-0.3, 0.3) + (angle > -Math.PI / 2 ? 0.03 : -0.03)
      x += (Math.cos(turn) * long) / 5
      y += (Math.sin(turn) * long) / 5
      points.push([x, y])
    }
    const middle = curve(points, 6)
    const [left, right] = sides(
      middle,
      (part) => width * (1 - part * 0.42) * (1 + 0.1 * Math.sin(part * 27)),
    )
    limbs.push({ middle, left, right, width })
    if (depth === 4) {
      tips.push([x, y], [x + random(-12, 12), y + random(-10, 10)])
      return
    }
    const forks = [
      [1, 0.72],
      [-0.75, 0.68],
      [random(-0.2, 0.25), 0.8],
    ]
    for (const [off, part] of forks.slice(0, depth < 2 ? 3 : 2)) {
      branch(
        [x, y],
        turn + off * random(0.6, 1),
        long * part * random(0.8, 1.05),
        width * 0.57,
        depth + 1,
      )
    }
  }
  branch([0, 5], -Math.PI / 2 + random(-0.12, 0.12), 128, 40, 0)
  return { limbs, tips }
}

const trees = SEEDS.map((_, kind) => grow(kind))

/** What Waldo's pencil draws of a tree, before there is any paint on it. */
export const treeSketch = (kind: number): Stroke[] =>
  trees[kind % TREES].limbs.flatMap(({ middle, left, right, width }) => {
    const thin = (points: readonly Point[]) => ({
      ...line(
        points.filter((_, index) => index % 5 === 0),
        DARK,
        1.8,
      ),
      wobble: 0.6,
    })
    return width > 12 ? [thin(left), thin(right)] : [thin(middle)]
  })

const LEAVES = ["#58806a", "#7d9a5a", "#3f6660"]

export const paintTree = (context: Context, kind: number) => {
  const random = chance(SEEDS[kind % TREES] + 100)
  const { limbs, tips } = trees[kind % TREES]
  context.translate(TREE_SIZE.width / 2, TREE_SIZE.foot)
  context.lineJoin = context.lineCap = "round"
  const shapes = limbs.map(({ left, right }) => [
    ...left,
    ...right.toReversed(),
  ])
  // All the edges first, so that none crosses the tree where limbs meet.
  context.strokeStyle = DARK
  shapes.forEach((shape, index) => {
    outline(context, shape)
    context.lineWidth = Math.max(2.4, limbs[index].width * 0.16)
    context.stroke()
  })
  for (const side of [-1, 1, -0.4]) {
    ink(
      context,
      [
        [side * 16, -20],
        [side * 32, 1],
        [side * 58, 7],
      ],
      7,
      DARK,
    )
  }
  for (const shape of shapes) {
    context.fillStyle = "#8f7053"
    outline(context, shape)
    context.fill()
  }
  // Short lines on the side that is away from the light.
  context.globalAlpha = 0.75
  for (const { middle, right, left, width } of limbs) {
    if (width < 7) continue
    middle.forEach(([x, y], index) => {
      const dark = left[index][0] > right[index][0] ? left : right
      const [toX, toY] = dark[index]
      const bend = random(1, 3)
      const step: Point = [(x + toX) / 2, (y + toY) / 2 + bend]
      ink(context, [[x, y], step, [toX, toY]], 1.5, DARK)
      const next = dark[index + 1]
      const after = middle[index + 1]
      if (!next || width < 14) return
      const from: Point = [(x + after[0]) / 2, (y + after[1]) / 2]
      const to: Point = [(toX + next[0]) / 2, (toY + next[1]) / 2]
      const half: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + bend]
      ink(context, [from, half, to], 1.3, DARK)
    })
  }
  context.globalAlpha = 1
  tips.forEach((tip, index) => {
    if (index % 4 === 0) {
      const leaf = blob(random, tip, random(17, 32), random(12, 22))
      wash(context, random, leaf, LEAVES[(index / 4) % 3], 0.45, 3)
    }
    for (let i = 0; i < 2; i += 1) {
      const [x, y] = [tip[0] + random(-13, 13), tip[1] + random(-10, 10)]
      const angle = random(0, Math.PI * 2)
      const [dx, dy] = [Math.cos(angle) * 6, Math.sin(angle) * 6]
      const bow: Point = [x + dx * 0.6 - dy * 0.4, y + dy * 0.6 + dx * 0.4]
      ink(context, [[x, y], bow, [x + dx, y + dy]], 2.4, DARK)
    }
  })
}

export const FAR_SIZE = { width: 240, height: 330 }
export const FAR_TREES = 5

/** One of those that are seen through the mist, far away. */
export const paintFarTree = (context: Context, kind: number) => {
  const random = chance(kind * 77 + 5)
  const color = "#4e5f72"
  const high = random(190, 300)
  const wide = random(8, 17)
  context.translate(FAR_SIZE.width / 2, FAR_SIZE.height)
  context.fillStyle = color
  const trunk: Point[] = [
    [-wide, 0],
    [-wide * 0.6, -high * 0.5],
    [random(-12, 12), -high],
    [wide * 0.5, -high * 0.5],
    [wide, 0],
  ]
  outline(context, curve(trunk))
  context.fill()
  for (let i = 0; i < 8; i += 1) {
    const y = -high * random(0.35, 0.95)
    const side = i % 2 ? 1 : -1
    const reach = random(38, 85) * (1.25 + y / high / 2)
    const middle: Point = [side * reach * 0.45, y - random(8, 24)]
    const end: Point = [side * reach, y - random(14, 48)]
    ink(context, [[0, y], middle, end], 6, color)
    const twig: Point = [middle[0] + side * 14, middle[1] - random(14, 34)]
    ink(
      context,
      [middle, [middle[0] + side * 4, middle[1] - 10], twig],
      3.5,
      color,
    )
  }
}

export const PUFF_SIZE = 256
export const PUFFS = 3

/** Paint that has run on a wet page. It is white, to be given any color. */
export const paintPuff = (context: Context, kind: number) => {
  const random = chance(kind * 31 + 9)
  for (let i = 0; i < 16; i += 1) {
    const size = random(34, 72)
    const reach = PUFF_SIZE / 2 - size
    const angle = random(0, Math.PI * 2)
    const away = reach * Math.sqrt(random())
    const at: Point = [
      PUFF_SIZE / 2 + Math.cos(angle) * away,
      PUFF_SIZE / 2 + Math.sin(angle) * away,
    ]
    soak(context, at, size, "#ffffff", 0.42)
  }
}

export const GRASS_SIZE = { width: 60, height: 56 }
export const GRASSES = 8

export const paintGrass = (context: Context, kind: number) => {
  const random: Chance = chance(kind * 13 + 3)
  context.translate(GRASS_SIZE.width / 2, GRASS_SIZE.height - 4)
  for (let i = 0; i < 9; i += 1) {
    const x = random(-15, 15)
    const high = random(11, 32)
    const lean = random(-11, 11)
    const blade: Point[] = [
      [x, 3],
      [x + lean * 0.3, -high * 0.5],
      [x + lean, -high],
    ]
    const [left, right] = sides(curve(blade), (part) => 3.2 * (1 - part * 0.95))
    context.fillStyle = i % 2 ? "#4f7a4a" : "#26443a"
    outline(context, [...left, ...right.reverse()])
    context.fill()
  }
}

/** It is as wide as this, and then begins again. */
export const DIRT_SIZE = { width: 1024, height: 170 }

export const paintDirt = (context: Context) => {
  const random = chance(12)
  const { width, height } = DIRT_SIZE
  context.fillStyle = "#b5a27f"
  context.fillRect(0, 0, width, height)
  /** What goes over one end comes back at the other. */
  const around = (paint: () => void) => {
    for (const shift of [-width, 0, width]) {
      context.save()
      context.translate(shift, 0)
      paint()
      context.restore()
    }
  }
  for (let i = 0; i < 26; i += 1) {
    const at: Point = [random(0, width), random(0, height)]
    const size = random(60, 150)
    const color = i % 3 ? "#8d7350" : "#dccaa4"
    around(() => soak(context, at, size, color, 0.3))
  }
  context.globalAlpha = 0.55
  for (let i = 0; i < 95; i += 1) {
    const [x, y] = [random(0, width), random(9, height)]
    const long = random(24, 90)
    const [bend, end, thick] = [random(-3, 3), random(-2, 2), random(1, 2.3)]
    const dash: Point[] = [
      [x, y],
      [x + long / 2, y + bend],
      [x + long, y + end],
    ]
    around(() => ink(context, dash, thick, DARK))
  }
}
