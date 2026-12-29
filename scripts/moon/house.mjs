/* The mansion in pieces, as it gets up and fights. Each stands on 0, 0. */
import { curve } from "../../src/draw/paint/brush.ts"
import {
  base,
  box,
  GOLD,
  LIGHT,
  part,
  round,
  THINGS,
  tower,
  TOWERS,
} from "./things.mjs"

const DARK = "#2c2347"
const CREAM = "#f7efdc"
const arch = (w, high, foot = 4) => [
  [-w, foot],
  [-w, -high],
  ...round(0, -high, w, w, Math.PI, Math.PI * 2, 12),
  [w, foot],
]
const towers = Object.fromEntries(
  Object.entries(TOWERS).map(([name, [, ...rest]]) => [
    name,
    tower(0, ...rest),
  ]),
)
const toe = (x, y) => part(GOLD, round(x, y, 13, 15), { wide: 4 })

export const HOUSE = {
  ...towers,
  base,
  /** What one sees once its door is open: nothing. */
  doorway: [
    part(GOLD, arch(27, 42), { plain: true }),
    part(DARK, arch(20, 40), { plain: true, wide: 3 }),
  ],
  eye: [
    part(GOLD, round(0, 0, 25), { plain: true }),
    part(LIGHT, round(0, 0, 19), { plain: true, wide: 3 }),
  ],
  brow: [
    part(
      GOLD,
      curve(
        [
          [-31, 6],
          [-24, -7],
          [0, -12],
          [24, -7],
          [31, 6],
          [0, 1],
          [-31, 6],
        ],
        5,
      ),
      { plain: true, wide: 4 },
    ),
  ],
  /** Such as those that a very rich bathtub has. */
  paw: [
    part(
      GOLD,
      curve(
        [
          [-17, -50],
          [-20, -30],
          [-38, -16],
          [-36, 2],
          [36, 2],
          [38, -16],
          [20, -30],
          [17, -50],
        ],
        5,
      ),
    ),
    toe(-26, -11),
    toe(0, -10),
    toe(26, -11),
  ],
  tub: [
    ...[-42, 42].map((x) => part(GOLD, round(x, -8, 13, 11), { wide: 4 })),
    part(
      GOLD,
      curve(
        [
          [-66, -80],
          [-62, -44],
          [-44, -16],
          [0, -10],
          [44, -16],
          [62, -44],
          [66, -80],
        ],
        6,
      ),
    ),
    part("#f7e2a4", box(-72, -88, 72, -74), { plain: true }),
    part(CREAM, round(0, -46, 15, 12), { plain: true, wide: 3 }),
  ],
  duck: [
    part(
      "#ffd23b",
      curve(
        [
          [-34, -2],
          [-38, -20],
          [-18, -18],
          [2, -22],
          [30, -14],
          [28, 6],
          [6, 16],
          [-20, 14],
          [-34, -2],
        ],
        5,
      ),
    ),
    part("#ffd23b", round(16, -28, 17)),
    part("#ee7f33", [
      [30, -34],
      [47, -27],
      [30, -21],
    ]),
    part(DARK, round(20, -32, 3), { plain: true, wide: 2 }),
  ],
  /** One of its windows, as it flies. */
  pane: [
    part(GOLD, box(-20, -20, 20, 20), { plain: true, wide: 4 }),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((y) =>
        part(LIGHT, box(x * 9 - 7, y * 9 - 7, x * 9 + 7, y * 9 + 7), {
          plain: true,
          wide: 2.4,
        }),
      ),
    ),
  ],
  /** Behind its front there is a bulb, a cobweb, and where pictures hung. */
  inside: [
    part("#8f86b8", box(-232, -214, 232, 4)),
    part("#6f659c", box(-232, -14, 232, 4), { plain: true }),
    ...[
      [-196, -150, -132, -96],
      [96, -166, 134, -112],
      [160, -136, 206, -100],
    ].map((frame) => part("#aaa2cf", box(...frame), { plain: true, wide: 2 })),
    part(DARK, box(-1, -214, 1, -168), { plain: true, wide: 2.4 }),
    part(LIGHT, round(0, -156, 11, 13), { plain: true, wide: 3 }),
    ...[1, 0.68, 0.36].map((size) =>
      part(
        "#c9c3e2",
        [
          [-230, -212],
          [-230 + 62 * size, -212],
          [-230 + 34 * size, -212 + 34 * size],
          [-230, -212 + 58 * size],
        ],
        { plain: true, wide: 1.8 },
      ),
    ),
    part(GOLD, box(-240, -224, 240, -212), { plain: true }),
  ],
  toilet: THINGS.toilet,
  sofa: THINGS.sofa,
  piano: THINGS.piano,
}
export const HOUSE_SIZE = { width: 560, height: 430, at: [280, 400] }
