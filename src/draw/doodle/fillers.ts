import { line, type Point, type Stroke } from "./strokes"

/** Faint, so that who plays stands out from it. */
const FAINT = "#8585a0"

const pen = (...points: Point[]): Stroke => ({
  ...line(points, FAINT, 2),
  wobble: 0.8,
})

const round = (
  [x, y]: Point,
  size: number,
  turns = 1.08,
  shrink = 0,
): Stroke => {
  const count = Math.ceil(turns * 12)
  return pen(
    ...Array.from({ length: count + 1 }, (_, index): Point => {
      const angle = (index / 12) * Math.PI * 2 - 1.4
      const reach = size * (1 - (shrink * index) / count)
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]
    }),
  )
}

/** What Waldo draws when he has nothing better to do. The middle is at 0, 0. */
export const FLOATING: readonly (() => Stroke[])[] = [
  // Birds.
  () => [
    pen([-34, -8], [-22, -18], [-13, -6], [-3, -17], [8, -7]),
    pen([10, 14], [19, 6], [26, 15], [34, 6], [43, 14]),
  ],
  // A spiral.
  () => [round([0, 0], 32, 3.6, 0.92)],
  // A star, in one go.
  () => [pen([-20, 28], [1, -32], [20, 27], [-30, -9], [31, -10], [-21, 28])],
  // A rocket.
  () => [
    pen([-12, 24], [-13, -12], [0, -38], [13, -11], [11, 24], [-12, 24]),
    round([0, -7], 6),
    pen([-12, 8], [-25, 28], [-12, 23]),
    pen([12, 8], [25, 27], [11, 23]),
    pen([-7, 27], [-4, 40], [0, 29], [4, 44], [7, 27]),
  ],
  // A fish.
  () => [
    pen(
      [30, -2],
      [8, -19],
      [-18, -9],
      [-37, 12],
      [-36, -16],
      [-17, 6],
      [9, 16],
      [31, 0],
    ),
    round([14, -5], 4),
    pen([-2, -10], [3, 0], [-3, 9]),
  ],
  // A box that is meant to look deep.
  () => [
    pen([-26, -10], [12, -12], [13, 26], [-25, 27], [-26, -12]),
    pen([-26, -10], [-10, -29], [29, -30], [12, -12]),
    pen([29, -30], [30, 9], [13, 26]),
  ],
  // Lightning.
  () => [
    pen(
      [6, -36],
      [-17, 3],
      [1, 1],
      [-10, 36],
      [21, -9],
      [3, -7],
      [20, -36],
      [5, -36],
    ),
  ],
  // A skull.
  () => [
    pen(
      [-14, 14],
      [-27, 2],
      [-25, -21],
      [-3, -32],
      [22, -22],
      [26, 2],
      [13, 14],
      [13, 29],
      [-13, 30],
      [-14, 13],
    ),
    round([-10, -6], 7),
    round([11, -7], 6),
    pen([-3, 9], [1, 3], [4, 9]),
    pen([-5, 20], [-5, 29]),
    pen([4, 20], [4, 29]),
  ],
  // A saucer.
  () => [
    pen([-38, 4], [-14, -7], [16, -8], [39, 3], [14, 14], [-16, 14], [-39, 3]),
    pen([-17, -7], [-11, -25], [11, -26], [18, -8]),
    pen([-12, 17], [-22, 38]),
    pen([12, 17], [21, 37]),
  ],
]

/** And what stands on the ground, which is at 0. */
export const STANDING: readonly (() => Stroke[])[] = [
  // A house.
  () => [
    pen([-34, 0], [-35, -48], [34, -50], [33, 0]),
    pen([-44, -46], [0, -86], [43, -47]),
    pen([-8, 0], [-8, -27], [9, -28], [9, 0]),
    pen([-26, -40], [-13, -40], [-13, -28], [-26, -28], [-26, -41]),
    pen([18, -68], [18, -90], [28, -90], [28, -58]),
  ],
  // A flower.
  () => [
    pen([0, 0], [3, -24], [0, -44]),
    pen([2, -14], [17, -27], [4, -20]),
    round([0, -52], 6),
    ...[0, 1, 2, 3, 4].map((index) => {
      const angle = (index / 5) * Math.PI * 2 - 1.5
      return round([Math.cos(angle) * 13, -52 + Math.sin(angle) * 13], 7)
    }),
  ],
  // Mountains.
  () => [
    pen([-72, 0], [-28, -84], [6, -20], [30, -58], [70, 0]),
    pen([-43, -56], [-32, -64], [-25, -54], [-15, -61]),
  ],
  // Somebody who watches, and waves.
  () => [
    round([0, -50], 11),
    pen([0, -38], [1, -15], [-9, 0]),
    pen([1, -15], [10, 0]),
    pen([-13, -20], [0, -31], [15, -46]),
    pen([-4, -46], [1, -43], [6, -47]),
  ],
  // A cactus.
  () => [
    pen([-8, 0], [-9, -62], [0, -71], [9, -62], [8, 0]),
    pen([-9, -24], [-25, -26], [-26, -46]),
    pen([9, -32], [24, -35], [25, -56]),
  ],
  // A snail.
  () => [
    round([4, -20], 18, 2.6, 0.85),
    pen([26, -2], [-28, 0], [-37, -20], [-26, -23], [-17, -7]),
    pen([-34, -21], [-40, -34]),
    pen([-28, -23], [-26, -36]),
  ],
]
