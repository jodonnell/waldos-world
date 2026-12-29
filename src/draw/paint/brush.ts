import type { Point } from "../doodle/strokes"

export type Context = CanvasRenderingContext2D

/** Numbers from 0 to 1, always the same ones for a seed. */
export const chance = (seed: number) => {
  let state = seed
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  return (from = 0, to = 1) => from + (to - from) * next()
}
export type Chance = ReturnType<typeof chance>

/** A smooth line through all the points. */
export const curve = (points: readonly Point[], pieces = 8): Point[] => {
  const smooth: Point[] = []
  for (let i = 0; i + 1 < points.length; i += 1) {
    const [b, c] = [points[i], points[i + 1]]
    const a = points[i - 1] ?? b
    const d = points[i + 2] ?? c
    const at = (part: number, axis: 0 | 1) =>
      0.5 *
      (2 * b[axis] +
        (c[axis] - a[axis]) * part +
        (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * part ** 2 +
        (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * part ** 3)
    for (let k = 0; k < pieces; k += 1) {
      smooth.push([at(k / pieces, 0), at(k / pieces, 1)])
    }
  }
  return [...smooth, points[points.length - 1]]
}

/** The two sides of a line that is as wide as `widthAt` tells, from 0 to 1. */
export const sides = (
  points: readonly Point[],
  widthAt: (part: number) => number,
): readonly [left: Point[], right: Point[]] => {
  const left: Point[] = []
  const right: Point[] = []
  points.forEach(([x, y], index) => {
    const [ax, ay] = points[Math.max(0, index - 1)]
    const [bx, by] = points[Math.min(points.length - 1, index + 1)]
    const long = Math.hypot(bx - ax, by - ay) || 1
    const half = widthAt(index / (points.length - 1)) / 2
    const [dx, dy] = [((by - ay) / long) * half, ((bx - ax) / long) * half]
    left.push([x + dx, y - dy])
    right.push([x - dx, y + dy])
  })
  return [left, right]
}

export const outline = (context: Context, points: readonly Point[]) => {
  context.beginPath()
  points.forEach(([x, y]) => context.lineTo(x, y))
  context.closePath()
}

/** A line of a brush, which is thin where it begins and where it ends. */
export const ink = (
  context: Context,
  points: readonly Point[],
  width: number,
  color: string,
) => {
  const [left, right] = sides(
    curve(points),
    (part) => width * (0.25 + 0.75 * Math.sin(Math.PI * part) ** 0.7),
  )
  context.fillStyle = color
  outline(context, [...left, ...right.reverse()])
  context.fill()
}

/** An uneven round shape. */
export const blob = (
  random: Chance,
  [x, y]: Point,
  across: number,
  down: number,
): Point[] =>
  Array.from({ length: 11 }, (_, index): Point => {
    const angle = (index / 11) * Math.PI * 2
    const reach = random(0.8, 1.15)
    return [
      x + Math.cos(angle) * across * reach,
      y + Math.sin(angle) * down * reach,
    ]
  })

/** Watercolor: thin layers on each other, no two with the same edge. */
export const wash = (
  context: Context,
  random: Chance,
  shape: readonly Point[],
  color: string,
  strength: number,
  loose: number,
) => {
  const layers = 9
  context.save()
  context.globalCompositeOperation = "multiply"
  context.globalAlpha = (strength / layers) * 1.7
  context.fillStyle = color
  for (let layer = 0; layer < layers; layer += 1) {
    const off = () => random(-loose, loose)
    const closed = shape.map(([x, y]): Point => [x + off(), y + off()])
    outline(context, curve([...closed, closed[0]], 5))
    context.fill()
  }
  context.restore()
}

/** Color on wet paper, which has no edge. */
export const soak = (
  context: Context,
  [x, y]: Point,
  size: number,
  color: string,
  strength: number,
) => {
  const fade = context.createRadialGradient(x, y, 0, x, y, size)
  for (let i = 0; i <= 6; i += 1) {
    const alpha = Math.round(strength * Math.cos((i / 12) * Math.PI) ** 2 * 255)
    fade.addColorStop(i / 6, color + alpha.toString(16).padStart(2, "0"))
  }
  context.fillStyle = fade
  context.fillRect(x - size, y - size, size * 2, size * 2)
}
