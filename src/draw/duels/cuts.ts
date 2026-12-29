/* What Morgan cuts out of paper. */
import { mix } from "@/src/sim/builder"
import { range } from "./shapes"
import type { Cut, Point } from "./stage"

export const RED = "#c1121f"
export const BLUE = "#1d4e89"
export const YELLOW = "#f9b233"
export const ORANGE = "#f26419"
export const BLACK = "#1c1815"
export const CREAM = "#f6efdc"
export const PINK = "#eab8c0"
export const TEAL = "#2a9d8f"

export const place = (
  { x, y, turn }: Readonly<{ x: number; y: number; turn: number }>,
  points: readonly Point[],
): Point[] =>
  points.map(([px, py]) => [
    x + px * Math.cos(turn) - py * Math.sin(turn),
    y + px * Math.sin(turn) + py * Math.cos(turn),
  ])
export const box = (l: number, t: number, r: number, b: number): Point[] => [
  [l, t],
  [r, t],
  [r, b],
  [l, b],
]

/** Half of something round, flat on top. The bigger `n`, the squarer. */
export const bowl = (rx: number, ry: number, n = 2): Point[] =>
  range(29).map((i) => {
    const c = Math.cos((i / 28) * Math.PI)
    const s = Math.sin((i / 28) * Math.PI)
    return [Math.sign(c) * Math.abs(c) ** (2 / n) * rx, s ** (2 / n) * ry]
  })
export const disc = (x: number, y: number, r: number): Point[] =>
  range(26).map((i) => {
    const turn = (i / 26) * Math.PI * 2
    return [x + Math.cos(turn) * r, y + Math.sin(turn) * r]
  })

/** Strips of paper along a line, in Morgan's way to say: here. */
export const dashed = (
  points: readonly Point[],
  color: string,
  width = 6,
  alpha = 0.9,
): Cut[] =>
  points.slice(1).flatMap((to, i): Cut[] => {
    const from = points[i]
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const [ax, ay] = [
      ((from[1] - to[1]) / far) * (width / 2),
      ((to[0] - from[0]) / far) * (width / 2),
    ]
    const count = Math.max(1, Math.round(far / 34))
    return range(count).map((n) => {
      const at = (k: number, side: number): Point => [
        mix(from[0], to[0], k / count) + ax * side,
        mix(from[1], to[1], k / count) + ay * side,
      ]
      const strip = [at(n, 1), at(n + 0.55, 1), at(n + 0.55, -1), at(n, -1)]
      return { points: strip, color, alpha, lift: 0 }
    })
  })

/** A tooth is folded along its middle, so that one half is in the shade. */
export const tooth = (
  x: number,
  y: number,
  long: number,
  wide: number,
): Cut[] =>
  Math.abs(long) < 3
    ? []
    : [
        {
          points: [
            [x - wide / 2 + 1, y],
            [x + wide / 2 - 1, y],
            [x, y + long],
          ],
          color: CREAM,
          lift: 5,
        },
        {
          points: [
            [x, y],
            [x + wide / 2 - 1, y],
            [x, y + long],
          ],
          color: "#dccfae",
          lift: 0,
        },
      ]
