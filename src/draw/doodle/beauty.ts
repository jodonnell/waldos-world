import { curve } from "../paint/brush"
import { dab, line, type Point, type Stroke } from "./strokes"

/*
 * Waldo can't leave his bad guys alone: the longer they are there, the more he
 * paints on them. Each stroke that he adds knows from which part on it is there,
 * from 0, as he first scribbled it, to 1, when it is as good as he can do.
 */

export type Paint = Readonly<{
  base: string
  dark: string
  deep: string
  light: string
}>
export const DARK = "#1f1c26"

export const later = (at: number, strokes: readonly Stroke[]): Stroke[] =>
  strokes.map((stroke) => ({ ...stroke, at: Math.max(at, stroke.at ?? 0) }))

const FADE = 0.08

/** The doodle as it is once this part of the work on it is done. */
export const finish = (strokes: readonly Stroke[], part: number): Stroke[] =>
  strokes.flatMap((stroke) => {
    const { at, until = 2 } = stroke
    if (at === undefined && part < until) return [stroke]
    const seen = Math.min(
      1,
      (part - (at ?? -1)) / FADE,
      1 - (part - until) / FADE,
    )
    return seen <= 0 ? [] : [{ ...stroke, alpha: seen * (stroke.alpha ?? 1) }]
  })

export const brush = (
  points: readonly Point[],
  color = DARK,
  width = 3,
): Stroke => ({ ...line(points, color, width), wobble: 0.6, isBrushed: true })

/** Where the light comes from. */
const LIGHT: Point = [0.35, -0.94]

/** The part of a shape's edge that looks a way, and how much it does. */
const facing = (points: readonly Point[], [toX, toY]: Point, least: number) => {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const [left, right] = [Math.min(...xs), Math.max(...xs)]
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
  const middle: Point = [(left + right) / 2, (top + bottom) / 2]
  const all = points.map((point) => {
    const x = (point[0] - middle[0]) / (right - left || 1)
    const y = (point[1] - middle[1]) / (bottom - top || 1)
    const turned = (x * toX + y * toY) / (Math.hypot(x, y) || 1)
    return { point, much: Math.max(0, (turned - least) / (1 - least)) }
  })
  const start = all.findIndex(
    ({ much }, index) => much > 0 && all.at(index - 1)!.much === 0,
  )
  const turned = [...all.slice(start), ...all.slice(0, start)]
  const end = turned.findIndex(({ much }) => much === 0)
  const inwards = ([x, y]: Point, part: number): Point => [
    x + (middle[0] - x) * part,
    y + (middle[1] - y) * part,
  ]
  return { edge: turned.slice(0, end < 0 ? undefined : end), inwards }
}

/** A shape he first only drew. Then it gets color, shadows, and light. */
export const coat = (
  shape: Stroke,
  { base, dark, deep, light }: Paint,
  { from = 0.06, hatch = true, width = shape.width * 1.25 } = {},
): Stroke[] => {
  const points = curve(shape.points, 3)
  const away: Point = [-LIGHT[0], -LIGHT[1]]
  const band = (
    to: Point,
    least: number,
    color: string,
    start: number,
    deepness: number,
  ): Stroke => {
    const { edge, inwards } = facing(points, to, least)
    return dab(
      color,
      ...edge.map(({ point }) => inwards(point, start)),
      ...edge
        .map(({ point, much }) => inwards(point, start + deepness * much))
        .reverse(),
    )
  }
  const { edge, inwards } = facing(points, away, 0.05)
  const lines = hatch
    ? edge
        .filter((_, index) => index % 2 === 1)
        .map(({ point, much }) =>
          brush(
            [
              inwards(point, 0.03),
              inwards([point[0] + 1.5, point[1]], 0.06 + much * 0.17),
              inwards([point[0] + 3, point[1] - 1], 0.08 + much * 0.36),
            ],
            deep,
            1.3,
          ),
        )
    : []
  return [
    shape,
    ...later(from, [dab(base, ...points)]),
    ...later(from + 0.14, [band(away, -0.25, dark, 0, 0.5)]),
    ...later(from + 0.26, [band(away, 0.25, deep, 0, 0.26)]),
    ...later(from + 0.38, lines),
    ...later(from + 0.5, [
      band(LIGHT, 0.3, light, 0.13, 0.24),
      band(LIGHT, 0.86, "#fffdf2", 0.17, 0.1),
    ]),
    ...later(from, [{ ...shape, fill: undefined }]),
    ...later(from + 0.2, [
      { ...shape, fill: undefined, color: DARK, width, isBrushed: true },
    ]),
  ]
}

/** A limb that was a stick, and gets some flesh. */
export const flesh = (
  stick: Stroke,
  width: number,
  { base, dark, light }: Paint,
  from = 0.3,
): Stroke[] => {
  const along = (color: string, wide: number, up = 0): Stroke => ({
    ...stick,
    color,
    width: wide,
    points: stick.points.map(([x, y]): Point => [x + up * 0.4, y - up]),
  })
  return [
    stick,
    ...later(from, [along(DARK, width + 3.4), along(base, width)]),
    ...later(from + 0.2, [along(dark, width * 0.45, -width * 0.24)]),
    ...later(from + 0.4, [along(light, width * 0.24, width * 0.24)]),
  ]
}

/** A star of five points, as those on a wizard. */
export const star = ([x, y]: Point, size: number, color: string): Stroke =>
  dab(
    color,
    ...Array.from({ length: 11 }, (_, index): Point => {
      const angle = (index / 10) * Math.PI * 2 - Math.PI / 2
      const reach = index % 2 ? size * 0.42 : size
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
    }),
  )

/** The outline as a brush draws it, over paint that is there already. */
export const over = (stroke: Stroke): Stroke => ({
  ...stroke,
  color: DARK,
  fill: undefined,
  width: stroke.width * 1.12,
  isBrushed: true,
})
export const flat = (stroke: Stroke, fill = stroke.fill): Stroke => ({
  ...stroke,
  fill,
  width: 0,
})
