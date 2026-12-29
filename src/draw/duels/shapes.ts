import { GROUND_Y } from "@/src/sim/terrain"
import type { Point, Stage } from "./stage"

export const shake = (time: number, by: number) => Math.sin(time * 1.9) * by
export const bend = (a: Point, b: Point, c: Point): Point[] =>
  Array.from({ length: 15 }, (_, index) => {
    const t = index / 14
    const u = 1 - t
    return [
      u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
      u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
    ]
  })
export const range = (count: number) =>
  Array.from({ length: count }, (_, i) => i)
/** A flat round shadow or light on the ground. */
export const spot = (
  on: Readonly<{ put: Stage<"disc">["put"] }>,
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
