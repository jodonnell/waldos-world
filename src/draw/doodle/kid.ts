import { RUN_SPEED, type Player } from "@/src/sim/player"
import type { Weapon } from "@/src/sim/shots"
import { DARK, flat, over } from "./beauty"
import {
  burst,
  INK,
  line,
  place,
  ring,
  type Point,
  type Stroke,
} from "./strokes"

/** A thin, black line, as of a ballpoint. */
const pen = (points: readonly Point[], fill?: string): Stroke[] => [
  { ...line(points, INK, 2.6, fill), wobble: 0.8 },
]

/** The kid is painted as its world is. */
const SKIN = "#f9e3c8"
const limb = (points: readonly Point[]): Stroke => ({
  ...line(points, DARK, 3.5),
  wobble: 0.7,
  isBrushed: true,
})

/*
 * The head of Jacob's own drawing, traced from its photo. A tenth of its size,
 * the chin is at 0, 0.
 */
const traced = (
  points: readonly Point[],
  width = 2.2,
  fill?: string,
): Stroke => ({
  points: points.map(([x, y]): Point => [(x - 515) / 10, (y - 850) / 10]),
  color: INK,
  width,
  fill,
  wobble: 0.45,
})

const HEAD = traced(
  [
    [400, 338],
    [320, 405],
    [240, 490],
    [230, 560],
    [255, 640],
    [330, 740],
    [430, 820],
    [520, 853],
    [610, 840],
    [690, 770],
    [745, 670],
    [770, 570],
    [755, 480],
    [690, 345],
    [620, 310],
    [530, 295],
    [430, 285],
  ],
  2.6,
  SKIN,
)
const EYES = [
  traced(
    [
      [445, 436],
      [425, 418],
      [400, 430],
      [350, 500],
      [343, 570],
      [380, 620],
      [430, 633],
      [510, 620],
      [575, 590],
      [580, 520],
      [560, 470],
      [500, 440],
      [440, 430],
    ],
    2.2,
    "#ffffff",
  ),
  traced(
    [
      [722, 458],
      [690, 425],
      [655, 420],
      [610, 460],
      [585, 530],
      [600, 585],
      [640, 615],
      [700, 620],
      [750, 600],
      [768, 540],
      [755, 480],
      [700, 428],
    ],
    2.2,
    "#ffffff",
  ),
]
const MOUTH = [
  traced(
    [
      [730, 655],
      [700, 625],
      [600, 618],
      [500, 628],
      [400, 660],
      [340, 710],
      [335, 745],
      [350, 775],
      [430, 805],
      [540, 823],
      [640, 795],
      [690, 755],
      [705, 700],
      [690, 650],
      [665, 622],
    ],
    2.2,
    "#ffffff",
  ),
  traced(
    [
      [470, 640],
      [467, 708],
      [547, 735],
      [553, 628],
    ],
    1.9,
  ),
  traced(
    [
      [551, 724],
      [610, 747],
      [630, 690],
      [632, 625],
    ],
    1.9,
  ),
]
const HAIR = [
  traced(
    [
      [485, 230],
      [462, 260],
      [475, 330],
      [515, 360],
    ],
    1.9,
  ),
  traced(
    [
      [618, 247],
      [575, 285],
      [545, 375],
    ],
    1.9,
  ),
  traced(
    [
      [750, 270],
      [730, 265],
      [660, 310],
      [600, 385],
    ],
    1.9,
  ),
  traced(
    [
      [828, 277],
      [730, 325],
      [643, 390],
    ],
    1.9,
  ),
  traced(
    [
      [370, 287],
      [400, 330],
      [460, 382],
    ],
    1.9,
  ),
  traced(
    [
      [400, 320],
      [470, 312],
      [508, 328],
    ],
    1.9,
  ),
]

/** Round and round, a bit off each time. */
const pupil = ([x, y]: Point, size: number): Stroke =>
  traced(
    Array.from({ length: 30 }, (_, index): Point => {
      const angle = index * 1.05 + Math.sin(index * 1.7) * 0.5
      const reach = size * (0.7 + 0.45 * Math.sin(index * index * 0.7))
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.85]
    }),
    1.5,
  )

/** Thin paint, without a line around it. */
const tint = (points: readonly Point[], color: string): Stroke => ({
  ...traced(points, 0, color),
  wobble: 0.3,
})

/** One of the short lines that shade it, like those on the trees. */
const shade = (from: Point, to: Point): Stroke => ({
  ...traced(
    [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 9], to],
    1.3,
  ),
  color: "#5a3f3a",
  isBrushed: true,
  wobble: 0.3,
})

/** What is painted on the head, under the lines: darker behind and below. */
const SHADOWS = [
  tint(
    [
      [300, 425],
      [240, 490],
      [230, 560],
      [255, 640],
      [330, 740],
      [430, 820],
      [520, 853],
      [610, 840],
      [690, 770],
      [745, 670],
      [700, 720],
      [600, 790],
      [450, 780],
      [350, 700],
      [300, 600],
      [290, 510],
    ],
    "#dd9a7488",
  ),
  tint(
    [
      [245, 500],
      [232, 560],
      [258, 640],
      [335, 740],
      [430, 818],
      [520, 850],
      [610, 836],
      [500, 815],
      [390, 760],
      [300, 660],
      [262, 570],
    ],
    "#b9656088",
  ),
  // Under the hair.
  tint(
    [
      [420, 300],
      [530, 300],
      [680, 345],
      [640, 395],
      [540, 385],
      [440, 395],
    ],
    "#dd9a7455",
  ),
  ...[
    [283, 455, 40],
    [252, 488, 48],
    [238, 521, 52],
    [234, 554, 54],
    [240, 587, 52],
    [250, 620, 54],
    [268, 653, 50],
    [292, 686, 40],
  ].map(([x, y, long]) => shade([x, y], [x + long, y + 6])),
]
/** Eyes are round, so their upper side is in the shadow of the lid. */
const LIDS = [
  tint(
    [
      [445, 436],
      [400, 432],
      [350, 500],
      [345, 560],
      [385, 490],
      [440, 465],
      [560, 480],
      [500, 440],
    ],
    "#8fa3c466",
  ),
  tint(
    [
      [700, 430],
      [655, 422],
      [610, 460],
      [588, 530],
      [625, 475],
      [670, 450],
      [750, 480],
    ],
    "#8fa3c466",
  ),
]
const LIP = tint(
  [
    [338, 725],
    [350, 775],
    [430, 805],
    [540, 823],
    [640, 795],
    [690, 755],
    [700, 715],
    [630, 768],
    [530, 790],
    [430, 772],
  ],
  "#d98d8077",
)
/** Its eyes go where it aims. */
const face = (aim: Point, isDead: boolean): Stroke[] => {
  const look = ([x, y]: Point): Point => [x + aim[0] * 28, y + aim[1] * 32]
  const eye = (at: Point, size: number) =>
    isDead
      ? [
          traced(
            [
              [at[0] - 45, at[1] - 45],
              [at[0] + 45, at[1] + 45],
            ],
            2.6,
          ),
          traced(
            [
              [at[0] + 45, at[1] - 45],
              [at[0] - 45, at[1] + 45],
            ],
            2.6,
          ),
        ]
      : [pupil(look(at), size)]
  const [mouth, ...teeth] = MOUTH
  return [
    flat(HEAD),
    ...SHADOWS,
    over(HEAD),
    ...EYES.map((white) => flat(white, "#fffdf6")),
    ...LIDS,
    ...EYES.map(over),
    ...eye([465, 530], 58),
    ...eye([675, 525], 50),
    flat(mouth, "#fbeee0"),
    // Its lower lip is in the shadow.
    LIP,
    ...teeth.map(({ points, ...tooth }) =>
      flat({ ...tooth, points: [...points, [3.8, -22.2]] }, "#ffffff"),
    ),
    ...MOUTH.map(over),
    ...HAIR.map(over),
  ]
}

const gun = (
  hand: Point,
  aim: Point,
  weapon: Weapon,
  kick: number,
): Stroke[] => {
  const turn = Math.atan2(aim[1], aim[0])
  // Aimed backwards or up, it still isn't held upside down.
  const isWater = weapon === "water"
  const color = isWater ? "#1c6f9e" : DARK
  const barrel: Point[] = [
    [-4, -5],
    [22, -5],
    [22, 1],
    [4, 1],
    [2, 9],
    [-4, 9],
    [-4, -5],
  ]
  const tank = isWater
    ? [{ ...ring([4, -10], 8, 5, color, 3, "#c9ecfa"), isBrushed: true }]
    : []
  const flash =
    kick > 0.3
      ? place([burst(9 + kick * 10, turn + kick, color)], [32 + kick * 6, -2])
      : []
  // The shot throws it back, and its end up.
  const thrown = place(
    [
      ...tank,
      line(barrel, color, 0, isWater ? "#7fcdf0" : "#8d8fa3"),
      // Its lower side is dark, and light runs along the top.
      line(
        [
          [-4, -1],
          [22, -1],
          [22, 1],
          [4, 1],
          [2, 9],
          [-4, 9],
        ],
        color,
        0,
        isWater ? "#2a8fc499" : "#4b4a5e99",
      ),
      { ...line(barrel, color, 3.2), isBrushed: true },
      ...flash,
    ],
    [-9 * kick, 0],
    { turn: -0.22 * kick },
  )
  return place(thrown, hand, { turn })
}

/** Large enough for the face to be seen. It is hit in less than that. */
const KID_SIZE = 1.2

export const kid = (
  player: Player,
  weapon: Weapon,
  isDead: boolean,
  time: number,
  /** How much of the kick of a shot is left, from 1 to 0. */
  kick = 0,
): Stroke[] => {
  const { facing, grounded, ducking, dashLeft, vx, vy, x } = player
  const aim: Point = [player.aim.x * facing, player.aim.y]
  if (isDead) {
    const lying = [
      limb([
        [0, -17],
        [0, -56],
      ]),
      limb([
        [-14, -38],
        [15, -42],
      ]),
      limb([
        [0, -17],
        [-13, 0],
      ]),
      limb([
        [0, -17],
        [9, 0],
      ]),
      ...place(face(aim, true), [0, -55]),
    ]
    return place(lying, [50, -30], { turn: -Math.PI / 2, scale: KID_SIZE })
  }

  let hip: Point = [0, -17]
  let neck: Point = [0, -55 + Math.sin(time / 14)]
  let feet: readonly [Point, Point] = [
    [-15, 0],
    [7, 0],
  ]
  let tilt = 0
  if (ducking) {
    // Nearly all of it is head, so it sits down behind that.
    hip = [-4, -8]
    neck = [-2, -12]
    feet = [
      [-24, -1],
      [22, -1],
    ]
  } else if (dashLeft > 0) {
    hip = [-34, -32]
    neck = [-2, -44]
    feet = [
      [-54, -30],
      [-51, -18],
    ]
    tilt = 0.35
  } else if (grounded && Math.abs(vx) > 0) {
    const phase = (x * facing) / (RUN_SPEED * 2.8)
    const foot = (at: number): Point => [
      Math.sin(at) * 17,
      -Math.max(0, Math.cos(at)) * 11,
    ]
    feet = [foot(phase), foot(phase + Math.PI)]
    const bounce = Math.abs(Math.sin(phase)) * 5
    hip = [-2, -20 + bounce]
    neck = [4, -58 + bounce]
    tilt = 0.08 + Math.sin(phase * 2) * 0.05
  } else if (!grounded) {
    feet =
      vy < 0
        ? [
            [-13, -3],
            [12, -9],
          ]
        : [
            [-18, -10],
            [16, -9],
          ]
    tilt = vy < 0 ? -0.1 : 0.1
  }
  const shoulder: Point = [
    neck[0] + (hip[0] - neck[0]) * 0.35,
    neck[1] + (hip[1] - neck[1]) * 0.35,
  ]
  const hand: Point =
    aim[1] < 0
      ? [shoulder[0] + 36, shoulder[1] - 8]
      : [shoulder[0] + aim[0] * 25, shoulder[1] + aim[1] * 25]
  const speedLines =
    dashLeft > 0
      ? [-74, -52, -28].flatMap((y) =>
          pen([
            [-62, y],
            [-98, y],
          ]),
        )
      : []
  const strokes = [
    ...speedLines,
    limb([hip, feet[0]]),
    limb([hip, feet[1]]),
    limb([neck, hip]),
    // The other arm sticks out behind.
    limb([shoulder, [shoulder[0] - 14, shoulder[1] + (grounded ? 2 : -8)]]),
    ...place(face(aim, false), neck, { turn: tilt }),
    limb([shoulder, hand]),
    ...gun(hand, aim, weapon, kick),
  ]
  return place(strokes, [0, 0], { scale: KID_SIZE })
}
