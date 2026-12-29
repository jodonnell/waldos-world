import { sides } from "../paint/brush"

/** A place on a doodle, with x going right and y going down. */
export type Point = readonly [x: number, y: number]

/** One line of a pencil or crayon. A doodle is a list of them. */
export type Stroke = Readonly<{
  points: readonly Point[]
  color: string
  width: number
  /** Colors in what the line goes around. */
  fill?: string
  /** How unsteady the hand is, if it isn't as usual: less for small things. */
  wobble?: number
  /** Of a brush: thicker where the hand presses, and thin at its ends. */
  isBrushed?: boolean
  alpha?: number
  /** From and until which part of the work on a bad guy it is there. */
  at?: number
  until?: number
}>

export const INK = "#33333d"

export const line = (
  points: readonly Point[],
  color = INK,
  width = 3.5,
  fill?: string,
): Stroke => ({ points, color, width, fill })

/** Thin paint without a line around it. */
export const dab = (color: string, ...points: Point[]): Stroke => ({
  points,
  color,
  width: 0,
  fill: color,
  wobble: 0.4,
})

export const ring = (
  [x, y]: Point,
  across: number,
  down = across,
  color = INK,
  width = 3.5,
  fill?: string,
): Stroke => {
  // It goes on a little past where it began, as a child's circle does.
  const points = Array.from({ length: 14 }, (_, index): Point => {
    const angle = (index / 12.6) * Math.PI * 2 - 1.2
    return [x + Math.cos(angle) * across, y + Math.sin(angle) * down]
  })
  return line(points, color, width, fill)
}

/** Slanted crayon lines inside a shape, not too neatly. */
export const crayon = (
  shape: readonly Point[],
  color: string,
  gap = 8,
  width = 5,
): Stroke[] => {
  const strokes: Stroke[] = []
  const sums = shape.map(([x, y]) => x + y)
  for (
    let sum = Math.min(...sums) + gap / 2;
    sum < Math.max(...sums);
    sum += gap
  ) {
    const crossings: Point[] = []
    shape.forEach(([ax, ay], index) => {
      const [bx, by] = shape[(index + 1) % shape.length]
      const from = ax + ay - sum
      const to = bx + by - sum
      if (from < 0 === to < 0) return
      const part = from / (from - to)
      crossings.push([ax + (bx - ax) * part, ay + (by - ay) * part])
    })
    crossings.sort(([a], [b]) => a - b)
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      // It stops short of the outline, so that this stays whole.
      const [[ax, ay], [bx, by]] = [crossings[i], crossings[i + 1]]
      const short = (width / 2 + 2) / (Math.hypot(bx - ax, by - ay) || 1)
      if (short > 0.4) continue
      const [dx, dy] = [(bx - ax) * short, (by - ay) * short]
      const ends: Point[] = [
        [ax + dx, ay + dy],
        [bx - dx, by - dy],
      ]
      strokes.push(line(ends, color, width))
    }
  }
  return strokes
}

/** From 0 to 1, and not the same for one number and the next. */
export const spread = (index: number) => {
  const wave = Math.sin(index * 91.7) * 9301.3
  return wave - Math.floor(wave)
}

/** The jagged star of a comic, as large as `size`. */
export const burst = (
  size: number,
  seed: number,
  color = INK,
  fill = "#ffffff",
): Stroke => {
  const points = Array.from({ length: 17 }, (_, index): Point => {
    const angle = (index / 16) * Math.PI * 2 + spread(seed)
    const reach = index % 2 ? 0.42 : 0.8 + spread(seed + index) * 0.45
    return [Math.cos(angle) * size * reach, Math.sin(angle) * size * reach]
  })
  return { ...line(points, color, 2.8, fill), wobble: 0.5 }
}

export const place = (
  strokes: readonly Stroke[],
  [x, y]: Point,
  { scale = 1, flip = false, turn = 0 } = {},
): Stroke[] => {
  const cos = Math.cos(turn) * scale
  const sin = Math.sin(turn) * scale
  const side = flip ? -1 : 1
  return strokes.map((stroke) => ({
    ...stroke,
    width: stroke.width * Math.sqrt(scale),
    points: stroke.points.map(([px, py]): Point => [
      x + (px * cos - py * sin) * side,
      y + px * sin + py * cos,
    ]),
  }))
}

/** The first part of a doodle, from 0 to 1, as while it is being drawn. */
export const drawnSoFar = (
  strokes: readonly Stroke[],
  part: number,
): Stroke[] => {
  const reached = Math.max(0, Math.min(1, part)) * strokes.length
  return strokes.slice(0, Math.ceil(reached)).map((stroke, index) => {
    const count = Math.ceil((reached - index) * stroke.points.length)
    return count >= stroke.points.length
      ? stroke
      : { ...stroke, fill: undefined, points: stroke.points.slice(0, count) }
  })
}

/** From -1 to 1: always the same for the same numbers. */
const noise = (a: number, b: number) => {
  const wave = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return (wave - Math.floor(wave)) * 2 - 1
}

const STEP = 16
const WOBBLE = 1.3
/** How much more than that all of it shakes, as it is drawn again and again. */
const SHAKE = 1.6

/** A pen of Pixi or of a canvas. */
type Pen = Readonly<{
  moveTo: (x: number, y: number) => unknown
  quadraticCurveTo: (cx: number, cy: number, x: number, y: number) => unknown
  lineTo: (x: number, y: number) => unknown
}>

/** The line as an unsteady hand draws it. */
const unsteady = (
  { points, wobble = WOBBLE }: Stroke,
  seed: number,
): Point[] => {
  const shaky: Point[] = []
  const reach = wobble * SHAKE
  // The line as a whole is off as well, and not only each part of it.
  const [offX, offY] = [noise(seed, 0.3) * reach, noise(seed, 0.7) * reach]
  const add = (x: number, y: number) => {
    const index = shaky.length + points.length * 7
    shaky.push([
      x + offX * 0.7 + noise(seed, index) * reach,
      y + offY * 0.7 + noise(seed + 0.5, index) * reach,
    ])
  }
  points.forEach(([x, y], index) => {
    const from = points[index - 1]
    if (from) {
      const pieces = Math.floor(Math.hypot(x - from[0], y - from[1]) / STEP)
      for (let i = 1; i < pieces; i += 1) {
        add(
          from[0] + ((x - from[0]) * i) / pieces,
          from[1] + ((y - from[1]) * i) / pieces,
        )
      }
    }
    add(x, y)
  })
  return shaky
}

/** Draws a line with an unsteady hand. Another seed is another try at it. */
export const trace = (pen: Pen, stroke: Stroke, seed: number): void => {
  const shaky = unsteady(stroke, seed)
  if (shaky.length === 0) return
  pen.moveTo(...shaky[0])
  for (let i = 1; i < shaky.length - 1; i += 1) {
    const [x, y] = shaky[i]
    const [nextX, nextY] = shaky[i + 1]
    pen.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2)
  }
  pen.lineTo(...shaky[shaky.length - 1])
}

/** The same line as `trace` draws, as points along it. */
const along = (stroke: Stroke, seed: number): Point[] => {
  const points: Point[] = []
  const pen: Pen = {
    moveTo: (x, y) => points.push([x, y]),
    lineTo: (x, y) => points.push([x, y]),
    quadraticCurveTo: (cx, cy, x, y) => {
      const [fromX, fromY] = points[points.length - 1]
      for (const part of [0.33, 0.67, 1]) {
        const [a, b, c] = [(1 - part) ** 2, 2 * part * (1 - part), part ** 2]
        points.push([a * fromX + b * cx + c * x, a * fromY + b * cy + c * y])
      }
    },
  }
  trace(pen, stroke, seed)
  return points
}

/** The edge of the line, if a brush draws it. */
export const brushed = (stroke: Stroke, seed: number): Point[] => {
  const { points, width } = stroke
  const [left, right] = sides(
    along(stroke, seed),
    (part) =>
      width *
      (0.5 + 0.65 * Math.sin(Math.PI * part) ** 0.6) *
      // Where it presses depends on the line, and stays as it is.
      (1 + 0.18 * Math.sin(part * 8 + points.length)),
  )
  return [...left, ...right.reverse()]
}

/** Draws a doodle on a canvas. With an edge, it is like cut out of paper. */
export const paint = (
  context: CanvasRenderingContext2D,
  strokes: readonly Stroke[],
  seed: number,
  edge = 0,
): void => {
  context.lineCap = "round"
  context.lineJoin = "round"
  const each = (draw: (stroke: Stroke) => void) =>
    strokes.forEach((stroke, index) => {
      context.beginPath()
      trace(context, stroke, seed + index)
      draw(stroke)
    })
  if (edge > 0) {
    context.strokeStyle = context.fillStyle = "#ffffff"
    each(({ width, fill }) => {
      context.lineWidth = width + edge * 2
      if (fill) context.fill()
      context.stroke()
    })
  }
  each(({ color, width, fill }) => {
    if (fill) {
      context.fillStyle = fill
      context.fill()
    }
    context.strokeStyle = color
    context.lineWidth = width
    context.stroke()
  })
}
