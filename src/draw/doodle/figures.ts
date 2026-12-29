import { DRAWN_STEPS, type Beast } from "@/src/sim/beast"
import type { Goon } from "@/src/sim/goon"
import { RUN_SPEED, type Player } from "@/src/sim/player"
import type { Weapon } from "@/src/sim/shots"
import {
  crayon,
  drawnSoFar,
  INK,
  line,
  PAPER,
  place,
  ring,
  type Point,
  type Stroke,
} from "./strokes"

/*
 * Everyone here looks to the right, and whoever shows them turns them around.
 * The middle of the feet is at 0, 0, but for the beast: that is its middle.
 */

const LIMB = 18

/** A leg or an arm of two parts, which bends to one side. */
const limb = (from: Point, to: Point, side: 1 | -1, length = LIMB): Stroke => {
  const [x, y] = [to[0] - from[0], to[1] - from[1]]
  const distance = Math.hypot(x, y) || 1
  const bend = Math.sqrt(Math.max(0, length ** 2 - (distance / 2) ** 2)) * side
  const middle: Point = [
    from[0] + x / 2 + (y / distance) * bend,
    from[1] + y / 2 - (x / distance) * bend,
  ]
  return line([from, middle, to])
}

const cross = ([x, y]: Point, size: number): Stroke[] => [
  line([
    [x - size, y - size],
    [x + size, y + size],
  ]),
  line([
    [x + size, y - size],
    [x - size, y + size],
  ]),
]

const dot = (at: Point, size = 1.6): Stroke =>
  ring(at, size, size, INK, 2.5, INK)

const gun = (hand: Point, aim: Point, weapon: Weapon): Stroke[] => {
  const turn = Math.atan2(aim[1], aim[0])
  // Aimed backwards or up, it still isn't held upside down.
  const color = weapon === "water" ? "#2aa9e0" : INK
  const barrel: Point[] = [
    [-4, -5],
    [22, -5],
    [22, 1],
    [4, 1],
    [2, 9],
    [-4, 9],
    [-4, -5],
  ]
  const tank =
    weapon === "water" ? [ring([4, -10], 8, 5, color, 3, "#c9ecfa")] : []
  return place(
    [
      ...tank,
      line(barrel, color, 3, weapon === "water" ? "#8fd6f2" : "#8a8a99"),
    ],
    hand,
    { turn },
  )
}

export const kid = (
  player: Player,
  weapon: Weapon,
  isDead: boolean,
  time: number,
): Stroke[] => {
  const { facing, grounded, ducking, dashLeft, vx, vy, x } = player
  const aim: Point = [player.aim.x * facing, player.aim.y]
  if (isDead) {
    const lying = [
      line([
        [0, -34],
        [0, -60],
      ]),
      ring([0, -72], 12, 12, INK, 3.5, PAPER),
      ...cross([-4, -73], 3),
      ...cross([5, -73], 3),
      limb([0, -34], [-12, 0], 1),
      limb([0, -34], [10, 0], 1),
      line([
        [-20, -50],
        [0, -56],
        [20, -48],
      ]),
    ]
    return place(lying, [30, -6], { turn: -Math.PI / 2 })
  }

  const isRunning = grounded && Math.abs(vx) > 0 && dashLeft === 0
  const breath = Math.sin(time / 14) * 1.2
  let hip: Point = [0, -33]
  let neck: Point = [0, -59 + breath]
  let feet: readonly [Point, Point] = [
    [-9, 0],
    [10, 0],
  ]
  if (ducking) {
    hip = [-8, -15]
    neck = [2, -27]
    feet = [
      [-14, 0],
      [12, 0],
    ]
  } else if (dashLeft > 0) {
    hip = [-14, -34]
    neck = [10, -46]
    feet = [
      [-46, -30],
      [-42, -18],
    ]
  } else if (isRunning) {
    const phase = (x * facing) / (RUN_SPEED * 3.7)
    const foot = (at: number): Point => [
      Math.sin(at) * 21,
      -Math.max(0, Math.cos(at)) * 15,
    ]
    feet = [foot(phase), foot(phase + Math.PI)]
    const bounce = Math.abs(Math.sin(phase)) * 4
    hip = [0, -35 + bounce]
    neck = [7, -60 + bounce]
  } else if (!grounded) {
    feet =
      vy < 0
        ? [
            [-14, -4],
            [14, -18],
          ]
        : [
            [-16, -8],
            [12, -4],
          ]
  }
  const head: Point = [neck[0] + 2, neck[1] - 12]
  const chest: Point = [neck[0], neck[1] + 6]
  const hand: Point = [chest[0] + aim[0] * 22, chest[1] + aim[1] * 22]
  const speedLines =
    dashLeft > 0
      ? [-58, -44, -30].map((y) =>
          line(
            [
              [-64, y],
              [-100, y],
            ],
            "#8a8a99",
            2.5,
          ),
        )
      : []
  return [
    ...speedLines,
    limb(hip, feet[0], -1),
    limb(hip, feet[1], -1),
    line([hip, neck]),
    ring(head, 12, 12, INK, 3.5, PAPER),
    dot([head[0] + 3, head[1] - 2]),
    dot([head[0] + 8, head[1] - 2]),
    line(
      grounded
        ? [
            [head[0] + 2, head[1] + 5],
            [head[0] + 8, head[1] + 4],
          ]
        : [
            [head[0] + 4, head[1] + 4],
            [head[0] + 7, head[1] + 6],
            [head[0] + 8, head[1] + 3],
          ],
      INK,
      2.5,
    ),
    // Three hairs.
    ...[-5, 0, 5].map((at) =>
      line(
        [
          [head[0] + at, head[1] - 11],
          [head[0] + at * 1.5 - 3, head[1] - 19],
        ],
        INK,
        2.5,
      ),
    ),
    limb(chest, hand, 1, 12),
    ...gun(hand, aim, weapon),
  ]
}

const SPIKY: Point[] = [
  [-20, -4],
  [-24, -30],
  [-17, -50],
  [-10, -42],
  [-3, -56],
  [5, -43],
  [14, -52],
  [22, -30],
  [19, -4],
  [-20, -4],
]

export const badGuy = (goon: Goon, isStrong: boolean): Stroke[] => {
  const step = goon.walking ? Math.sin(goon.x / 7) * 6 : 0
  const arms = isStrong
    ? [-1, 1].flatMap((side) => [
        ring([side * 31, -32], 11, 9, INK, 3, "#c79be0"),
        line([
          [side * 38, -38],
          [side * 34, -56],
        ]),
        ring([side * 34, -60], 5, 5, INK, 3, "#c79be0"),
      ])
    : [
        line([
          [-21, -24],
          [-32, -14 + step],
        ]),
        line([
          [20, -24],
          [33, -30 - step],
        ]),
      ]
  return [
    line([
      [-8, -5],
      [-9 + step, 0],
    ]),
    line([
      [8, -5],
      [9 - step, 0],
    ]),
    ...arms,
    line(SPIKY, INK, 3.5, "#d9bdea"),
    ...crayon(SPIKY, "#a466c8", 9, 3.5),
    ring([-2, -29], 5, 6, INK, 2.5, PAPER),
    ring([11, -29], 5, 6, INK, 2.5, PAPER),
    dot([0, -28]),
    dot([13, -28]),
    line([
      [-9, -39],
      [2, -34],
    ]),
    line([
      [18, -39],
      [8, -34],
    ]),
    line([
      [-4, -14],
      [1, -18],
      [6, -13],
      [11, -18],
      [15, -14],
    ]),
  ]
}

const COLORS = {
  tiger: { flat: "#ffd69a", crayon: "#f29a2e" },
  dragon: { flat: "#bfe3b4", crayon: "#4ba35a" },
  wet: { flat: "#d3e4ea", crayon: "#8fb3c2" },
}

const BODY: Point[] = [
  [-62, -8],
  [-56, -26],
  [-30, -33],
  [10, -31],
  [40, -30],
  [50, -10],
  [44, 14],
  [10, 20],
  [-34, 20],
  [-58, 10],
  [-62, -8],
]

type Look = "angry" | "sorry" | "gone"

const catHead = (color: string, look: Look): Stroke[] => {
  const eyes =
    look === "gone"
      ? [...cross([4, -5], 4), ...cross([17, -5], 4)]
      : [
          ring([4, -5], 5, 5, INK, 2.5, PAPER),
          ring([17, -5], 5, 5, INK, 2.5, PAPER),
          dot([6, -4]),
          dot([19, -4]),
        ]
  const tilt = look === "angry" ? 4 : -4
  return [
    line(
      [
        [-18, -14],
        [-19, -34],
        [-5, -23],
      ],
      INK,
      3.5,
      color,
    ),
    line(
      [
        [8, -23],
        [20, -33],
        [21, -14],
      ],
      INK,
      3.5,
      color,
    ),
    ring([0, 0], 25, 23, INK, 3.5, color),
    ...eyes,
    line([
      [-3, -13 - tilt],
      [9, -13 + tilt],
    ]),
    line([
      [25, -13 - tilt],
      [14, -13 + tilt],
    ]),
    line(
      [
        [9, 3],
        [15, 3],
        [12, 7],
        [9, 3],
      ],
      INK,
      2.5,
      "#e88a9a",
    ),
    line(
      [
        [0, 11],
        [4, 15],
        [8, 11],
        [12, 16],
        [16, 11],
        [20, 14],
      ],
      INK,
      2.5,
    ),
    ...[4, 9].flatMap((y) => [
      line(
        [
          [18, y],
          [36, y - 4 + (y - 4)],
        ],
        INK,
        1.8,
      ),
      line(
        [
          [0, y],
          [-15, y + 1],
        ],
        INK,
        1.8,
      ),
    ]),
  ]
}

const wing = (flap: number, isFar: boolean): Stroke[] => {
  const lift = -70 * flap
  const shape: Point[] = [
    [-8, -26],
    [-20, -30 + lift],
    [-72, -26 + lift * 1.25],
    [-58, -16 + lift * 0.7],
    [-50, -22 + lift * 0.45],
    [-36, -12 + lift * 0.35],
    [-28, -20],
    [-8, -26],
  ]
  const moved = shape.map(([x, y]): Point => (isFar ? [x + 24, y - 4] : [x, y]))
  return [
    line(moved, INK, 3.5, "#f3b7a8"),
    ...crayon(moved, isFar ? "#c96a55" : "#dd7a62", 11, 3),
  ]
}

/** Flames of which each is as high as it happens to be now. */
const flames = (heat: number, time: number): Stroke[] =>
  [-52, -34, -16, 2, 20, 38].slice(0, Math.ceil(heat / 2.5)).map((x, index) => {
    const high = 22 + Math.sin(time * 0.35 + index * 2.1) * 9
    return line(
      [
        [x - 9, -28],
        [x - 7, -38 - high * 0.4],
        [x + 2, -34 - high],
        [x + 5, -38 - high * 0.3],
        [x + 10, -28],
      ],
      "#e8481c",
      3.5,
      "#ffb43c",
    )
  })

/** Beast is given with `time` going on evenly between steps. */
export const beastDoodle = (beast: Beast, time: number): Stroke[] => {
  const { kind, mood, plan, since } = beast
  const isDragon = kind === "dragon"
  const isDrawn = mood === "drawn"
  const isDown = mood === "doused" || mood === "beaten"
  const part = isDrawn ? since / DRAWN_STEPS : 1
  // He draws the dragon over the tiger, which is still there under it.
  const isGreen = isDragon && part > 0.55
  const color = isDown ? COLORS.wet : COLORS[isGreen ? "dragon" : "tiger"]

  const crouch = mood === "prowl" && plan === "pounce" ? 10 : 0
  const headDown = mood === "prowl" && plan === "charge" ? 22 : 0
  const isRunning = mood === "charge"
  const isFlying = ["hover", "swoop", "rising"].includes(mood)
  const phase = time * 0.42
  const wag = Math.sin(time * (crouch ? 0.6 : 0.12)) * 10

  const foot = (x: number, index: number): Point => {
    if (isRunning) {
      const at = phase + index * 1.7
      return [x + Math.sin(at) * 20, 45 - Math.max(0, Math.cos(at)) * 14]
    }
    if (mood === "pounce") return [x + (x > 0 ? 30 : -30), 26]
    if (isFlying) return [x - 10 + Math.sin(phase / 3 + index) * 4, 36]
    if (headDown && index === 3) return [x + Math.sin(phase * 1.6) * 14, 42]
    return [x, 45]
  }
  const legs = [-46, -28, 24, 38].map((x, index) =>
    limb([x, 14 + crouch], foot(x, index), 1, 17),
  )
  const look: Look =
    mood === "beaten" ? "gone" : mood === "doused" ? "sorry" : "angry"
  const head = place(catHead(color.flat, look), [
    56 + (headDown ? 6 : 0),
    -20 + crouch + headDown,
  ])
  const body = BODY.map(([x, y]): Point => [x, y + crouch])
  const tail = line([
    [-60, -12 + crouch],
    [-78, -20 + wag * 0.4],
    [-84, -38 + wag],
    [-74, -48 + wag * 1.4],
  ])
  const stripes = [-42, -24, -6, 12, 30].map((x) =>
    line(
      [
        [x, -31 + crouch],
        [x + 5, -20 + crouch],
        [x - 1, -10 + crouch],
      ],
      INK,
      4,
    ),
  )
  const tiger = [
    tail,
    ...legs,
    line(body, INK, 3.5, color.flat),
    ...crayon(body, color.crayon, 9, 4.5),
    ...stripes,
    ...head,
  ]
  if (!isDragon) return isDrawn ? drawnSoFar(tiger, part) : tiger

  const flap = isDown ? -0.25 : Math.sin(time * 0.16) * 0.7 + 0.35
  const horns = [-8, 12].map((x) =>
    line(
      [
        [56 + x, -42],
        [54 + x * 1.5, -62],
        [62 + x, -44],
      ],
      INK,
      3,
      "#f4e3a8",
    ),
  )
  const spikes = [-50, -34, 26, 40].map((x) =>
    line(
      [
        [x - 7, -30],
        [x, -44],
        [x + 7, -30],
      ],
      INK,
      3,
      "#f4e3a8",
    ),
  )
  const burning = isDown || isDrawn ? [] : flames(beast.heat, time)
  const drops = isDown
    ? [-40, -5, 35].map((x, index) => {
        const fall = (time * 1.4 + index * 17) % 40
        return line(
          [
            [x, 18 + fall * 0.6],
            [x - 1, 26 + fall * 0.6],
          ],
          "#2aa9e0",
          4,
        )
      })
    : []
  const front = [...horns, ...spikes, ...wing(flap, false)]
  const dragon = isDrawn
    ? [...tiger, ...drawnSoFar(front, part * 1.2)]
    : [...burning, ...wing(flap, true), ...tiger, ...front, ...drops]
  return place(dragon, [0, 0], {
    scale: 1.32,
    turn: mood === "beaten" ? Math.PI : 0,
  })
}

/** A flame that the dragon spat, around its middle. */
export const flame = (size: number, time: number): Stroke[] => {
  const flicker = Math.sin(time * 0.5) * size * 0.12
  const shape = (scale: number): Point[] =>
    (
      [
        [-0.5, 0.35],
        [-0.55, -0.1],
        [-0.25, -0.35],
        [-0.12, -0.05],
        [0.05, -0.75],
        [0.28, -0.2],
        [0.42, -0.42],
        [0.55, 0.1],
        [0.35, 0.45],
        [-0.2, 0.5],
        [-0.5, 0.35],
      ] as const
    ).map(([x, y]) => [
      x * size * scale + (y < 0 ? flicker : 0),
      y * size * scale + size * (1 - scale) * 0.3,
    ])
  return [
    line(shape(1), "#e8481c", 3.5, "#ff9a3c"),
    line(shape(0.5), "#f7c325", 3, "#ffe680"),
  ]
}

export const tree = (kind: number): Stroke[] => {
  const lean = [6, -10, 3][kind % 3]
  const high = [210, 160, 250][kind % 3]
  const top: Point = [lean, -high]
  const trunk: Point[] = [
    [-15, 0],
    [-9, -high + 55],
    [lean + 8, -high + 55],
    [16, 0],
    [-15, 0],
  ]
  const face = [
    ...cross([lean - 16, -high - 8], 7),
    ...cross([lean + 16, -high - 8], 7),
    line([
      [lean - 18, -high + 26],
      [lean - 8, -high + 16],
      [lean, -high + 26],
      [lean + 9, -high + 16],
      [lean + 18, -high + 25],
    ]),
  ]
  const leaves = Array.from({ length: 17 }, (_, index): Point => {
    const angle = (index / 16) * Math.PI * 2
    const size = index % 2 ? 60 : 78
    return [
      top[0] + Math.cos(angle) * size,
      top[1] + Math.sin(angle) * size * 0.9,
    ]
  })
  return [
    line(trunk, INK, 3.5, "#d9bd98"),
    ...crayon(trunk, "#a9794a", 11, 4),
    line(leaves, INK, 3.5, "#cfe6bd"),
    ...crayon(leaves, "#6fae5c", 13, 5),
    ...face,
  ]
}

export const sun = (time: number): Stroke[] => [
  ...Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2 + time / 400
    return line(
      [
        [Math.cos(angle) * 46, Math.sin(angle) * 46],
        [Math.cos(angle) * 66, Math.sin(angle) * 66],
      ],
      "#f2b41c",
      5,
    )
  }),
  ring([0, 0], 36, 36, "#e0a112", 4, "#ffe27a"),
  dot([-11, -6], 2.5),
  dot([11, -6], 2.5),
  line([
    [-13, 9],
    [0, 15],
    [13, 8],
  ]),
]

export const cloud = (): Stroke[] => [
  line(
    [
      [-52, 14],
      [-60, -4],
      [-40, -16],
      [-24, -34],
      [2, -26],
      [24, -38],
      [40, -16],
      [60, -4],
      [50, 14],
      [0, 17],
      [-52, 14],
    ],
    "#8fb3d9",
    3.5,
    "#eef5fc",
  ),
]

export const heart = (isFull: boolean): Stroke[] => {
  const shape: Point[] = [
    [0, 16],
    [-17, -2],
    [-14, -14],
    [-5, -14],
    [0, -6],
    [6, -14],
    [15, -13],
    [17, -1],
    [0, 16],
  ]
  return isFull
    ? [line(shape, INK, 3, "#f3a29b"), ...crayon(shape, "#d83a2e", 6, 3.5)]
    : [
        line(shape, "#a9a4a0", 2.5),
        line(
          [
            [-18, 10],
            [12, -14],
            [-10, 14],
            [18, -8],
          ],
          "#8a8a99",
          2.5,
        ),
      ]
}
