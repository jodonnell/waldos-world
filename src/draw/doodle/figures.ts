import {
  CHEAT_STEPS,
  DRAGON_HP,
  DRAWN_STEPS,
  HURT_STEPS,
  THROWS_AT,
  TIGER_HP,
  type Beast,
} from "@/src/sim/beast"
import type { Goon } from "@/src/sim/goon"
import { RUN_SPEED, type Player } from "@/src/sim/player"
import { FIRE_SIZE, type Fire, type Weapon } from "@/src/sim/shots"
import { GROUND_Y } from "@/src/sim/terrain"
import {
  brush,
  coat,
  DARK,
  finish,
  flesh,
  later,
  star,
  type Paint,
} from "./beauty"
import {
  burst,
  crayon,
  dab,
  drawnSoFar,
  INK,
  line,
  place,
  ring,
  type Point,
  type Stroke,
} from "./strokes"

/*
 * Everyone here looks to the right, and whoever shows them turns them around.
 * The middle of the feet is at 0, 0, but for the beast: that is its middle.
 */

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
/** The outline as a brush draws it, over paint that is there already. */
const over = (stroke: Stroke): Stroke => ({
  ...stroke,
  color: DARK,
  fill: undefined,
  width: stroke.width * 1.12,
  isBrushed: true,
})
const flat = (stroke: Stroke, fill = stroke.fill): Stroke => ({
  ...stroke,
  fill,
  width: 0,
})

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

/** The pens there are, besides the black one. */
const RED = "#d3342b"
const GREEN = "#2f8a45"
const BLUE = "#2a6fc4"

/** A circle by somebody who can't draw one: its ends miss each other. */
const lumpy = (
  [x, y]: Point,
  across: number,
  down: number,
  kind = 0,
  color = INK,
  fill = "#ffffff",
): Stroke => {
  const points = Array.from({ length: 15 }, (_, index): Point => {
    const angle = (index / 13) * Math.PI * 2 - 2 + kind
    const lump =
      1 +
      Math.sin(angle * 2 + kind * 3) * 0.05 +
      Math.sin(index * 2.6 + kind) * 0.035
    const late = index > 12 ? 1.07 : 1
    return [
      x + Math.cos(angle) * across * lump * late,
      y + Math.sin(angle) * down * lump * late,
    ]
  })
  return { points, color, width: 2.6, fill, wobble: 0.7 }
}

const scrawl = (
  points: readonly Point[],
  color = INK,
  width = 2.4,
  fill?: string,
): Stroke => ({ points, color, width, fill, wobble: 0.8 })

/** Colors a shape in without lifting the pen, and without much care. */
const scribble = (
  shape: readonly Point[],
  color: string,
  gap: number,
  width = 1.8,
): Stroke =>
  scrawl(
    crayon(shape, color, gap, width).flatMap(({ points }, index) =>
      index % 2 ? points : points.toReversed(),
    ),
    color,
    width,
  )

type Look = "angry" | "sorry" | "gone" | "ouch"

/** What is hit goes red for a moment. */
const FLASH = "#ff9d94"
const HIT: Paint = {
  base: FLASH,
  dark: "#e0675f",
  deep: "#a83a45",
  light: "#ffd9d0",
}
export const GOLD: Paint = {
  base: "#e9b23f",
  dark: "#b8742a",
  deep: "#6e3a22",
  light: "#fff0a8",
}
export const IVORY: Paint = {
  base: "#fbeecb",
  dark: "#dcb98a",
  deep: "#9a6b50",
  light: "#ffffff",
}
const CORAL: Paint = {
  base: "#e2553f",
  dark: "#a92c3f",
  deep: "#5e1a38",
  light: "#ffa678",
}
export const VIOLET: Paint = {
  base: "#9a6cc9",
  dark: "#643f9c",
  deep: "#35235f",
  light: "#d9b5f5",
}
const NIGHT: Paint = {
  base: "#34539f",
  dark: "#233678",
  deep: "#161f4d",
  light: "#86aeea",
}
export const JADE: Paint = {
  base: "#45a37c",
  dark: "#24705f",
  deep: "#123f42",
  light: "#a5e3a8",
}
const AZURE: Paint = {
  base: "#2f86d0",
  dark: "#22519f",
  deep: "#172a62",
  light: "#8fdcf5",
}
const STEEL: Paint = {
  base: "#8f9ab8",
  dark: "#59628a",
  deep: "#2e3152",
  light: "#eef3ff",
}
const AMBER: Paint = {
  base: "#f09a35",
  dark: "#c95c28",
  deep: "#7d2c2a",
  light: "#ffd87e",
}
export const RUBY: Paint = {
  base: "#cf3f3a",
  dark: "#8f2340",
  deep: "#4c1435",
  light: "#ff9a72",
}

/** Two large eyes that touch, of which the second is smaller. */
const googly = ([x, y]: Point, size: number, look: Look): Stroke[] => {
  const eyes: readonly (readonly [Point, number])[] = [
    [[x - size, y], size],
    [[x + size * 0.86, y - size * 0.06], size * 0.86],
  ]
  return eyes.flatMap(([[ex, ey], reach], index) => {
    const white = lumpy([ex, ey], reach, reach * 1.08, index * 1.3 + 0.4)
    const lid = dab(
      "#7f86b8aa",
      [ex - reach, ey],
      [ex - reach * 0.7, ey - reach * 0.8],
      [ex, ey - reach],
      [ex + reach * 0.7, ey - reach * 0.8],
      [ex + reach, ey],
      [ex, ey - reach * 0.45],
    )
    const ball = [
      white,
      ...later(0.3, [lid]),
      ...later(0.26, [
        { ...white, fill: undefined, color: DARK, isBrushed: true },
      ]),
    ]
    if (look === "gone") {
      const arm = reach * 0.5
      return [
        ...ball,
        scrawl([
          [ex - arm, ey - arm],
          [ex + arm, ey + arm],
        ]),
        scrawl([
          [ex + arm, ey - arm],
          [ex - arm, ey + arm],
        ]),
      ]
    }
    if (look === "ouch") {
      // Squeezed shut, towards the middle: > <
      const side = index === 0 ? 1 : -1
      const wide = reach * 0.5
      return [
        ...ball,
        scrawl(
          [
            [ex - wide * side, ey - wide],
            [ex + wide * side, ey],
            [ex - wide * side, ey + wide],
          ],
          INK,
          3,
        ),
      ]
    }
    const low = look === "sorry" ? 0.35 : 0.05
    const middle: Point = [ex + reach * 0.25, ey + reach * low]
    const round = Array.from({ length: 24 }, (_, turn): Point => {
      const angle = turn * 1.05 + Math.sin(turn * 1.7) * 0.5
      const far =
        reach * 0.4 * (0.7 + 0.45 * Math.sin(turn * turn * 0.7 + index))
      return [
        middle[0] + Math.cos(angle) * far,
        middle[1] + Math.sin(angle) * far,
      ]
    })
    const spot = (size: number, color: string, [x, y] = middle): Stroke =>
      dab(
        color,
        ...Array.from({ length: 11 }, (_, turn): Point => {
          const angle = (turn / 10) * Math.PI * 2
          return [x + Math.cos(angle) * size, y + Math.sin(angle) * size]
        }),
      )
    const glint: Point = [middle[0] + reach * 0.2, middle[1] - reach * 0.26]
    return [
      ...ball,
      ...later(0.34, [spot(reach * 0.74, "#8a3a1e")]),
      ...later(0.36, [spot(reach * 0.64, "#f2a52e")]),
      ...later(0.5, [
        spot(reach * 0.36, "#ffe27a", [middle[0], middle[1] + reach * 0.26]),
      ]),
      { ...scrawl(round, INK, 1.5), wobble: 0.3 },
      ...later(0.6, [spot(reach * 0.2, "#ffffff", glint)]),
    ]
  })
}

/** Eyebrows that meet too low, or that go up in the middle. */
const brows = ([x, y]: Point, size: number, look: Look): Stroke[] => {
  if (look === "gone") return []
  const tilt = look === "angry" ? size * 0.55 : -size * 0.4
  return [
    scrawl(
      [
        [x - size * 2, y - tilt],
        [x - size * 0.1, y + tilt],
      ],
      INK,
      3.2,
    ),
    scrawl(
      [
        [x + size * 1.9, y - tilt * 1.2],
        [x + size * 0.2, y + tilt],
      ],
      INK,
      3.2,
    ),
  ]
}

/** A large mouth, with teeth that are sharp and don't fit. */
export const jaws = (
  [x, y]: Point,
  across: number,
  down: number,
  fill = "#ffffff",
): Stroke[] => {
  const teeth = [-0.8, -0.55, -0.35, -0.05, 0.15, 0.45, 0.6, 0.85].map(
    (at, index): Point => [
      x + at * across,
      y + (index % 2 ? 0.45 : -0.62) * down,
    ],
  )
  const lips = lumpy([x, y], across, down, 1.9, INK, fill)
  const fangs = [0, 2, 4, 6].map((index): Stroke => {
    const [[ax, ay], [bx, by]] = [teeth[index], teeth[index + 1]]
    const next = teeth[index + 2] ?? [bx + 2, ay]
    return dab("#fff6dc", [ax, ay], [bx, by + 1], [next[0], next[1]])
  })
  const lower = [1, 3, 5].map((index): Stroke => {
    const [[ax, ay], [bx, by], [cx, cy]] = teeth.slice(index, index + 3)
    return dab(
      "#ecd6ae",
      [ax + 1, ay + down * 0.35],
      [bx, by + down * 0.55],
      [cx - 1, cy + down * 0.35],
    )
  })
  return [
    lips,
    ...later(0.2, [{ ...lips, width: 0, fill: "#5e1230" }]),
    ...later(0.42, [
      dab(
        "#d8546a",
        [x - across * 0.5, y + down * 0.75],
        [x - across * 0.1, y + down * 0.3],
        [x + across * 0.5, y + down * 0.7],
        [x, y + down * 0.92],
      ),
    ]),
    ...later(0.24, [...lower, ...fangs]),
    scrawl(teeth, INK, 1.9),
    ...later(0.2, [
      { ...lips, fill: undefined, color: DARK, width: 3, isBrushed: true },
    ]),
  ]
}

const spikyBall = (size: number, turn: number): Stroke[] => {
  const points = Array.from({ length: 19 }, (_, index): Point => {
    const angle = (index / 18) * Math.PI * 2 + turn
    const reach = size * (index % 2 ? 0.62 : 1.1)
    return [Math.cos(angle) * reach, Math.sin(angle) * reach]
  })
  return [
    ...coat(scrawl(points, INK, 2.4, "#ffffff"), STEEL, { hatch: false }),
    ...googly([0, 0], size * 0.24, "angry"),
  ]
}

const hopper = (goon: Goon, look: Look, skin: string): Stroke[] => {
  const isUp = goon.y < GROUND_Y
  const high = isUp ? 24 : goon.mood === "ready" ? 5 : 15
  // It has springs for legs.
  const paint = skin === FLASH ? HIT : CORAL
  const spring = (x: number) =>
    flesh(
      scrawl(
        Array.from({ length: 7 }, (_, index): Point => [
          x + (index % 2 ? 6 : -6),
          -high + (high * index) / 6,
        ]),
        INK,
        2.2,
      ),
      3.2,
      GOLD,
      0.24,
    )
  const arm = isUp ? -22 : 6
  const doodle = [
    ...flesh(
      scrawl([
        [-19, -24],
        [-36, -24 + arm],
      ]),
      5,
      paint,
    ),
    ...flesh(
      scrawl([
        [19, -24],
        [36, -26 + arm],
      ]),
      5,
      paint,
    ),
    // A mane of fire.
    ...later(0.5, [
      dab(
        "#7a1f36",
        [-20, -34],
        [-29, -54],
        [-17, -48],
        [-18, -68],
        [-6, -54],
        [2, -74],
        [8, -54],
        [20, -67],
        [18, -48],
        [29, -52],
        [20, -34],
      ),
      dab(
        "#f07a2c",
        [-18, -36],
        [-24, -50],
        [-14, -46],
        [-15, -62],
        [-4, -51],
        [2, -68],
        [7, -51],
        [17, -61],
        [15, -46],
        [24, -48],
        [18, -36],
      ),
    ]),
    ...later(0.72, [
      dab(
        "#ffd765",
        [-12, -38],
        [-14, -51],
        [-5, -46],
        [2, -58],
        [6, -46],
        [13, -51],
        [12, -38],
      ),
    ]),
    ...[-14, -5, 4, 13].map((x, index) => ({
      ...scrawl(
        [
          [x, -44],
          [x * 1.4 - 3, -60 + (index % 2) * 7],
        ],
        INK,
        1.9,
      ),
      until: 0.5,
    })),
    ...coat(lumpy([0, -23], 22, 23, 0.6, INK, skin), paint),
    ...later(
      0.8,
      [
        [-17, -30, 3],
        [-18, -21, 2.4],
        [-13, -39, 2.2],
        [-14, -14, 2],
      ].map(([x, y, size]) =>
        dab(
          "#ffcf8a",
          [x - size, y],
          [x, y - size],
          [x + size, y],
          [x, y + size],
        ),
      ),
    ),
    ...googly([3, -29], 9, look),
    ...brows([3, -38], 9, look),
    ...jaws([3, -10], 14, 7),
  ]
  return [...spring(-9), ...spring(10), ...place(doodle, [0, -high + 3])]
}

const thrower = (goon: Goon, look: Look, skin: string): Stroke[] => {
  const isAfraid = goon.mood === "act"
  const step = isAfraid ? Math.sin(goon.x / 6) * 13 : 0
  const part = goon.mood === "ready" ? Math.min(1, goon.since / 24) : 0
  const hand: Point = isAfraid ? [-30, -58] : [-20 - part * 12, -36 - part * 34]
  const seen: Look = isAfraid && look === "angry" ? "sorry" : look
  const paint = skin === FLASH ? HIT : VIOLET
  const hat = scrawl(
    [
      [-17, -55],
      [1, -84],
      [15, -57],
      [-18, -55],
    ],
    INK,
    2.4,
    "#ffffff",
  )
  const flap = isAfraid ? Math.sin(goon.x / 9) * 8 : 0
  return [
    // A cloak, as of somebody important.
    ...later(0.55, [
      dab(
        DARK,
        [-9, -52],
        [-26, -30],
        [-35, -3 + flap],
        [-22, -7],
        [-12, 0],
        [4, -14],
      ),
      dab(
        "#a92c4f",
        [-9, -50],
        [-24, -29],
        [-31, -6 + flap],
        [-21, -10],
        [-12, -4],
        [3, -16],
      ),
    ]),
    ...later(0.75, [
      dab("#e0607a", [-11, -46], [-24, -27], [-28, -11 + flap], [-18, -28]),
      brush(
        [
          [-31, -5 + flap],
          [-21, -9],
          [-12, -3],
        ],
        "#f2c14e",
        2.4,
      ),
    ]),
    ...flesh(
      scrawl([
        [-6, -12],
        [-9 + step, 0],
      ]),
      4.4,
      NIGHT,
    ),
    ...flesh(
      scrawl([
        [7, -12],
        [9 - step, 0],
      ]),
      4.4,
      NIGHT,
    ),
    ...flesh(scrawl([[15, -26], isAfraid ? [31, -60] : [34, -20]]), 4.6, paint),
    // A long, thin one, with a silly hat.
    ...coat(lumpy([0, -35], 17, 26, 1.2, INK, skin), paint),
    ...coat(hat, NIGHT),
    ...later(0.62, [
      dab(GOLD.base, [-18, -54], [-15, -61], [12, -62], [16, -56]),
      dab(GOLD.light, [-15, -59], [-14, -61], [11, -62], [12, -60]),
      star([-3, -67], 4, "#ffe27a"),
    ]),
    ...later(0.82, [
      star([4, -74], 2.8, "#fff6c8"),
      star([7, -65], 2.4, "#fff6c8"),
      star([1, -80], 1.8, "#fff6c8"),
    ]),
    ...coat(lumpy([1, -86], 4, 4, 0), GOLD, { hatch: false }),
    ...googly([3, -42], 8, seen),
    ...brows([3, -51], 8, seen),
    ...jaws([3, -23], 10, isAfraid ? 8 : 5),
    ...flesh(scrawl([[-14, -28], hand]), 4.6, paint),
    ...(goon.mood === "ready"
      ? place(spikyBall(15, goon.since / 9), [hand[0], hand[1] - 12])
      : []),
    ...(isAfraid
      ? [
          scrawl(
            [
              [-22, -66],
              [-30, -72],
            ],
            BLUE,
            2.4,
          ),
          scrawl(
            [
              [-24, -54],
              [-34, -55],
            ],
            BLUE,
            2.4,
          ),
        ]
      : []),
  ]
}

const strongOne = (goon: Goon, look: Look, skin: string): Stroke[] => {
  const isUp = goon.y < GROUND_Y
  const isStuck = goon.mood === "act" && !isUp
  const crouch = goon.mood === "ready" ? 12 : isStuck ? 16 : 0
  const step = goon.mood === "rest" ? Math.sin(goon.x / 6) * 9 : 0
  const shiver = goon.mood === "ready" ? Math.sin(goon.since * 1.9) * 2 : 0
  const paint = skin === FLASH ? HIT : JADE
  const arms = [-1, 1].flatMap((side) => {
    const fist: Point = isStuck
      ? [side * 58, -6]
      : isUp || goon.mood === "ready"
        ? [side * 46, -112 + crouch]
        : [side * 54, -88]
    const elbow: Point = isStuck ? [side * 58, -40] : [side * 58, -62 + crouch]
    return [
      ...flesh(
        scrawl([[side * 30, -58 + crouch], elbow, fist], INK, 3),
        13,
        paint,
        0.22,
      ),
      ...coat(lumpy([side * 47, -62 + crouch], 18, 15, side), paint),
      scrawl(
        [
          [side * 40, -68 + crouch],
          [side * 47, -73 + crouch],
          [side * 54, -67 + crouch],
        ],
        INK,
        2,
      ),
      // Gold around the wrists.
      ...later(0.66, [
        brush(
          [
            [fist[0] - 11, fist[1] + (isStuck ? -9 : 12)],
            [fist[0] + 11, fist[1] + (isStuck ? -9 : 12)],
          ],
          DARK,
          9,
        ),
        brush(
          [
            [fist[0] - 9, fist[1] + (isStuck ? -9 : 12)],
            [fist[0] + 9, fist[1] + (isStuck ? -9 : 12)],
          ],
          GOLD.base,
          6,
        ),
        brush(
          [
            [fist[0] - 6, fist[1] + (isStuck ? -10 : 11)],
            [fist[0] + 5, fist[1] + (isStuck ? -10 : 11)],
          ],
          GOLD.light,
          1.8,
        ),
      ]),
      ...coat(lumpy(fist, 10, 9, side + 1), paint, { hatch: false }),
      // The mark of his clan, whichever that is.
      ...later(0.84, [
        brush(
          [
            [side * 40, -58 + crouch],
            [side * 48, -53 + crouch],
            [side * 57, -59 + crouch],
          ],
          "#f2643e",
          2.6,
        ),
        brush(
          [
            [side * 42, -53 + crouch],
            [side * 48, -49 + crouch],
            [side * 54, -53 + crouch],
          ],
          "#f2643e",
          2,
        ),
      ]),
    ]
  })
  return place(
    [
      ...flesh(
        scrawl(
          [
            [-12, -22 + crouch],
            [-17 + step, 0],
          ],
          INK,
          3,
        ),
        11,
        paint,
        0.22,
      ),
      ...flesh(
        scrawl(
          [
            [12, -22 + crouch],
            [17 - step, 0],
          ],
          INK,
          3,
        ),
        11,
        paint,
        0.22,
      ),
      ...arms,
      ...coat(lumpy([0, -48 + crouch], 36, 30, 0.9, INK, skin), paint),
      // A belt that a champion wears.
      ...later(0.58, [
        dab(
          "#4a2030",
          [-31, -33 + crouch],
          [0, -28 + crouch],
          [32, -34 + crouch],
          [28, -23 + crouch],
          [0, -17 + crouch],
          [-27, -23 + crouch],
        ),
        dab(
          "#8f2f3c",
          [-29, -31 + crouch],
          [0, -26 + crouch],
          [30, -32 + crouch],
          [28, -27 + crouch],
          [0, -21 + crouch],
          [-28, -26 + crouch],
        ),
      ]),
      ...later(
        0.7,
        coat(lumpy([1, -24 + crouch], 9, 8, 0.4), GOLD, { hatch: false }),
      ),
      ...later(0.9, [star([1, -24 + crouch], 5, "#cf3f3a")]),
      // Chest and belly.
      scrawl(
        [
          [-22, -54 + crouch],
          [-10, -46 + crouch],
          [0, -55 + crouch],
          [11, -46 + crouch],
          [23, -55 + crouch],
        ],
        INK,
        2,
      ),
      ...[-34, -26].map((y) => ({
        until: 0.56,
        ...scrawl(
          [
            [-9, y + crouch],
            [9, y - 1 + crouch],
          ],
          INK,
          1.8,
        ),
      })),
      // Horns, as he looked too friendly.
      ...later(
        0.5,
        [-1, 1].flatMap((side) =>
          coat(
            scrawl(
              [
                [3 + side * 13, -101 + crouch],
                [3 + side * 25, -108 + crouch],
                [3 + side * 27, -124 + crouch],
                [3 + side * 34, -108 + crouch],
                [3 + side * 19, -92 + crouch],
                [3 + side * 13, -101 + crouch],
              ],
              INK,
              2.4,
              "#ffffff",
            ),
            IVORY,
            { hatch: false },
          ),
        ),
      ),
      ...coat(lumpy([3, -88 + crouch], 21, 20, 0.3, INK, skin), paint),
      ...later(0.84, [
        brush(
          [
            [-13, -86 + crouch],
            [-8, -82 + crouch],
            [-10, -74 + crouch],
          ],
          "#f2643e",
          2.8,
        ),
        brush(
          [
            [23, -86 + crouch],
            [20, -81 + crouch],
            [22, -75 + crouch],
          ],
          "#f2643e",
          2.4,
        ),
      ]),
      ...googly([6, -94 + crouch], 8, look),
      ...brows([6, -103 + crouch], 9, look),
      ...jaws([6, -78 + crouch], 13, 6),
    ],
    [shiver, 0],
  )
}

const bird = (goon: Goon, look: Look, skin: string, time: number): Stroke[] => {
  const isDiving = goon.mood === "act"
  const flap = isDiving
    ? -0.6
    : Math.sin(time * (goon.mood === "ready" ? 0.9 : 0.35))
  const paint = skin === FLASH ? HIT : AZURE
  const wingOf = (x: number): Stroke[] => {
    const at = (px: number, py: number, lift: number): Point => [
      x + px,
      py - flap * lift,
    ]
    const shape = scrawl(
      [
        at(0, -24, 0),
        at(-16, -32, 26),
        at(-38, -26, 34),
        at(-27, -20, 16),
        at(-21, -13, 8),
        at(-6, -15, 0),
      ],
      INK,
      2.4,
      "#ffffff",
    )
    /** Feathers in rows, of which the first are the longest. */
    const feathers = (
      from: number,
      long: number,
      colors: readonly string[],
      count: number,
    ) =>
      Array.from({ length: count }, (_, index): Stroke[] => {
        const part = index / (count - 1)
        const [rx, ry] = at(-4 - part * 28, -21 - part * 7, part * 30)
        const [tx, ty] = [
          rx - long * (0.35 + part * 0.75),
          ry + long * (1 - part * 0.85) - flap * part * 8,
        ]
        const [mx, my] = [(rx + tx) / 2, (ry + ty) / 2]
        const leaf = (wide: number): Point[] => [
          [rx, ry],
          [mx - wide, my - wide * 0.4],
          [tx, ty],
          [mx + wide, my + wide * 0.4],
        ]
        return later(from, [
          dab(DARK, ...leaf(6.4)),
          dab(colors[index % colors.length], ...leaf(4.8)),
          brush(
            [
              [rx, ry],
              [mx, my],
              [tx, ty],
            ],
            paint.light,
            1.2,
          ),
        ])
      }).flat()
    return [
      ...coat(shape, paint, { hatch: false }),
      ...feathers(0.46, 26, [paint.dark, "#2a69b8"], 7),
      ...feathers(0.6, 17, ["#27a5a8", "#48c4b0"], 6),
      ...feathers(0.76, 9, [GOLD.base, "#f7d36a"], 5),
    ]
  }
  /** What a peacock has, only on this. */
  const plumes = [0, 1, 2, 3].flatMap((index) => {
    const angle = 2.75 + index * 0.27
    const sway = Math.sin(time * 0.12 + index) * 3
    const [tx, ty] = [
      -18 + Math.cos(angle) * 48,
      -18 - Math.sin(angle) * 34 + 8 + sway,
    ]
    const eye = (size: number, color: string) =>
      dab(
        color,
        [tx - size * 1.5, ty],
        [tx, ty - size],
        [tx + size * 1.3, ty],
        [tx, ty + size],
      )
    return later(0.7, [
      brush(
        [
          [-16, -18],
          [(tx - 16) / 2, (ty - 18) / 2 - 4],
          [tx, ty],
        ],
        DARK,
        6,
      ),
      brush(
        [
          [-16, -18],
          [(tx - 16) / 2, (ty - 18) / 2 - 4],
          [tx, ty],
        ],
        "#27a5a8",
        3.6,
      ),
      eye(8.5, DARK),
      eye(7, "#2f9f8a"),
      eye(4.8, "#f2c14e"),
      eye(2.8, "#2a3f9a"),
    ])
  })
  const open = goon.mood === "ready" ? 8 : 2
  const doodle = [
    ...plumes,
    ...wingOf(12),
    ...coat(
      scrawl(
        [
          [-20, -18],
          [-40, -28],
          [-36, -17],
          [-42, -10],
          [-21, -12],
        ],
        INK,
        2.4,
        "#ffffff",
      ),
      paint,
      { hatch: false },
    ),
    // A crest.
    ...later(
      0.62,
      [0, 1, 2].flatMap((index) => {
        const [tx, ty] = [-6 - index * 8, -57 + index * 7]
        return [
          brush(
            [
              [4 - index * 3, -34],
              [-1 - index * 5, -48 + index * 3],
              [tx, ty],
            ],
            DARK,
            6,
          ),
          brush(
            [
              [4 - index * 3, -34],
              [-1 - index * 5, -48 + index * 3],
              [tx, ty],
            ],
            ["#f2643e", GOLD.base, "#48c4b0"][index],
            3.6,
          ),
        ]
      }),
    ),
    ...coat(lumpy([0, -19], 24, 17, 0.4, INK, skin), paint),
    ...coat(
      scrawl(
        [
          [20, -24],
          [42, -20 - open],
          [22, -18],
        ],
        INK,
        2.4,
        "#ffffff",
      ),
      GOLD,
      { hatch: false },
    ),
    ...coat(
      scrawl(
        [
          [20, -17],
          [39, -14 + open],
          [18, -11],
        ],
        INK,
        2.4,
        "#ffffff",
      ),
      GOLD,
      { hatch: false },
    ),
    ...googly([9, -26], 8, look),
    ...brows([9, -35], 8, look),
    ...wingOf(2),
    scrawl(
      [
        [-5, -3],
        [-8, 6],
        [-3, 5],
      ],
      INK,
      2,
    ),
    scrawl(
      [
        [4, -3],
        [3, 7],
        [8, 5],
      ],
      INK,
      2,
    ),
  ]
  const isGoingDown = isDiving && goon.since < 31
  return place(doodle, [0, 0], {
    turn: isDiving ? (isGoingDown ? 0.6 : -0.5) : 0,
  })
}

export const badGuy = (
  goon: Goon,
  time: number,
  /** How far Waldo is with it, from 0 to 1. */
  part: number,
  isGone = false,
): Stroke[] => {
  const look: Look = isGone ? "gone" : goon.hurt > 0 ? "ouch" : "angry"
  const skin = goon.hurt > 3 && !isGone ? FLASH : "#ffffff"
  const strokes = {
    hopper: () => hopper(goon, look, skin),
    thrower: () => thrower(goon, look, skin),
    strong: () => strongOne(goon, look, skin),
    bird: () => bird(goon, look, skin, time),
  }[goon.kind]()
  // What is heavy isn't thrown back as much.
  const lean = goon.kind === "strong" ? 0.012 : 0.05
  return place(finish(strokes, part), [0, 0], {
    turn: isGone ? 0 : -lean * goon.hurt,
  })
}

/** What flies at the player, around its middle, as if it flew to the right. */
export const hazard = (
  kind: Fire["kind"],
  time: number,
  part: number,
): Stroke[] => {
  const size = FIRE_SIZE[kind]
  if (kind === "spiky") return finish(spikyBall(size * 0.55, time / 7), part)
  if (kind === "stripe") {
    const blade: Point[] = [
      [-24, -9],
      [-6, -3],
      [10, -7],
      [25, 3],
      [9, 6],
      [-8, 9],
      [-24, -9],
    ]
    return place([scrawl(blade, INK, 3, INK)], [0, 0], { turn: time * 0.45 })
  }
  if (kind === "wave") {
    const beat = Math.sin(time * 0.8) * 4
    return [
      ...[0, 1, 2].map((index) => {
        const [x, high] = [12 - index * 15, 40 - index * 11 + beat]
        return scrawl(
          [
            [x - 13, 20],
            [x - 2, 20 - high * 0.6],
            [x + 7, 20 - high],
            [x + 9, 20 - high * 0.45],
            [x + 5, 20],
          ],
          INK,
          3 - index * 0.5,
          "#ffffff",
        )
      }),
      ...[-20, 2, 18].map((x, index) =>
        scrawl(
          [
            [x, -8 - index * 4 - beat],
            [x + 4, -12 - index * 4 - beat],
          ],
          INK,
          2.4,
        ),
      ),
    ]
  }
  return finish(flame(size * 1.1, time), part)
}

const BODY: Point[] = [
  [-58, -14],
  [-50, -30],
  [-22, -34],
  [14, -31],
  [40, -34],
  [50, -12],
  [42, 12],
  [8, 17],
  [-30, 21],
  [-55, 11],
  [-61, -10],
  [-54, -24],
]

const HOLES: readonly Point[] = [
  [-12, -8],
  [22, 3],
  [-40, 4],
  [2, -22],
  [-26, -20],
  [34, -14],
]

/** Little stars that go around its head. */
const dizzy = (time: number): Stroke[] =>
  [0, 1, 2].map((index) => {
    const angle = time * 0.16 + (index / 3) * Math.PI * 2
    const points = Array.from({ length: 6 }, (_, corner): Point => {
      const at = (corner * 4 * Math.PI) / 5
      return [
        56 + Math.cos(angle) * 34 + Math.cos(at) * 7,
        -58 + Math.sin(angle) * 9 + Math.sin(at) * 7,
      ]
    })
    return scrawl(points, INK, 2)
  })

const beastHead = (look: Look, skin: string): Stroke[] => [
  ...coat(
    scrawl(
      [
        [-20, -14],
        [-25, -39],
        [-7, -24],
      ],
      INK,
      2.6,
      "#ffffff",
    ),
    AMBER,
    { hatch: false },
  ),
  ...coat(
    scrawl(
      [
        [8, -25],
        [24, -38],
        [23, -13],
      ],
      INK,
      2.6,
      "#ffffff",
    ),
    AMBER,
    { hatch: false },
  ),
  ...later(0.5, [
    dab("#e88a94", [-19, -20], [-22, -33], [-11, -24]),
    dab("#e88a94", [12, -26], [22, -33], [21, -18]),
  ]),
  // A ruff of fur around its face.
  ...later(
    0.56,
    [0, 1, 2, 3, 4, 5, 6]
      .map((index) => {
        const angle = 1.5 + index * 0.33
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
        const tip: Point = [cos * 41, sin * 37 + 3]
        return [
          dab(
            DARK,
            [cos * 24 - sin * 9, sin * 22 + cos * 9],
            [tip[0] * 1.07, tip[1] * 1.07],
            [cos * 24 + sin * 9, sin * 22 - cos * 9],
          ),
          dab(
            index % 2 ? "#fff0cf" : AMBER.light,
            [cos * 22 - sin * 7, sin * 20 + cos * 7],
            tip,
            [cos * 22 + sin * 7, sin * 20 - cos * 7],
          ),
        ]
      })
      .flat(),
  ),
  ...coat(lumpy([0, 0], 28, 26, 0.2, INK, skin), skin === FLASH ? HIT : AMBER),
  // Pale cheeks, and stripes on its brow.
  ...later(0.44, [
    dab(
      "#fff0cfdd",
      [-14, 6],
      [-4, 0],
      [10, 2],
      [25, 2],
      [26, 13],
      [14, 22],
      [-2, 23],
      [-14, 17],
    ),
  ]),
  ...later(0.68, [
    brush(
      [
        [-22, -8],
        [-15, -6],
        [-10, -8],
      ],
      DARK,
      4,
    ),
    brush(
      [
        [-25, 1],
        [-18, 2],
        [-13, 0],
      ],
      DARK,
      4,
    ),
    brush(
      [
        [-23, 10],
        [-17, 10],
        [-13, 7],
      ],
      DARK,
      3.6,
    ),
    brush(
      [
        [1, -25],
        [2, -19],
        [1, -15],
      ],
      DARK,
      3.4,
    ),
    brush(
      [
        [-6, -24],
        [-4, -19],
        [-5, -16],
      ],
      DARK,
      3,
    ),
    brush(
      [
        [9, -24],
        [8, -19],
        [8, -16],
      ],
      DARK,
      3,
    ),
  ]),
  ...googly([5, -8], 11, look),
  ...brows([5, -20], 10, look),
  ...jaws([7, 12], 19, 9),
  ...[7, 12, 17].map((y, index) =>
    scrawl(
      [
        [24, y],
        [44, y - 9 + index * 7],
      ],
      INK,
      1.6,
    ),
  ),
  ...[7, 13].map((y, index) =>
    scrawl(
      [
        [-14, y],
        [-33, y - 4 + index * 8],
      ],
      INK,
      1.6,
    ),
  ),
]

const wing = (flap: number, isFar: boolean): Stroke[] => {
  const lift = -62 * flap
  const tip: Point = [-66, -30 + lift * 1.2]
  const root: Point = [-10, -24]
  const ends: Point[] = [
    tip,
    [-74, -14 + lift * 0.75],
    [-54, -6 + lift * 0.4],
    [-32, -16],
  ]
  const elbow: Point = [-28, -36 + lift]
  const outline: Point[] = [root, elbow, tip]
  for (let i = 1; i < ends.length; i += 1) {
    const [from, to] = [ends[i - 1], ends[i]]
    // Between its fingers, the skin hangs inwards.
    outline.push([(from[0] + to[0]) / 2 + 9, (from[1] + to[1]) / 2 - 3], to)
  }
  outline.push(root)
  const move = ([x, y]: Point): Point => (isFar ? [x + 26, y - 3] : [x, y])
  return [
    ...coat(
      scrawl(outline.map(move), RED, 2.6, "#ffffff"),
      isFar ? { ...RUBY, base: RUBY.dark, dark: "#6a1a3a" } : RUBY,
    ),
    ...ends.slice(1, 3).map((end) => scrawl([elbow, end].map(move), RED, 1.8)),
    ...later(0.4, [
      ...ends.map((end) => brush([elbow, end].map(move), DARK, 4)),
      ...ends.map((end) => brush([elbow, end].map(move), GOLD.dark, 1.8)),
      brush([root, elbow].map(move), DARK, 7),
      brush([root, elbow].map(move), GOLD.base, 3.6),
    ]),
  ]
}

const FLAME: Point[] = [
  [-0.5, 0.42],
  [-0.58, -0.05],
  [-0.3, -0.42],
  [-0.14, -0.02],
  [0.06, -0.85],
  [0.26, -0.15],
  [0.46, -0.5],
  [0.56, 0.1],
  [0.36, 0.48],
  [-0.2, 0.5],
  [-0.56, 0.36],
]

/** A flame that the dragon spat, around its middle. */
export const flame = (size: number, time: number): Stroke[] => {
  const flicker = Math.sin(time * 0.5) * size * 0.12
  const shape = FLAME.map(([x, y]): Point => [
    x * size + (y < 0 ? flicker : 0),
    y * size,
  ])
  const inner = (part: number, color: string) =>
    dab(
      color,
      ...shape.map(([x, y]): Point => [x * part, y * part + size * 0.2 * part]),
    )
  return [
    scrawl(shape, RED, 2.8, "#ffffff"),
    { ...scribble(shape, "#f08a1d", size * 0.17, 2.4), until: 0.2 },
    ...later(0.14, [dab("#d9402c", ...shape)]),
    ...later(0.24, [inner(0.76, "#f5842c")]),
    ...later(0.4, [inner(0.52, "#ffc845")]),
    ...later(0.6, [inner(0.28, "#fff6c4")]),
    ...later(0.3, [brush(shape, "#6e1630", 3)]),
  ]
}

/** Flames on its back, of which each is as high as it happens to be now. */
const flames = (heat: number, time: number): Stroke[] =>
  [-50, -31, -12, 7, 26]
    .slice(0, Math.ceil(heat / 3.2))
    .flatMap((x, index) =>
      place(
        flame(23 + Math.sin(time * 0.35 + index * 2.1) * 6, time + index * 5),
        [x, -42],
      ),
    )

/** Beast is given with `time` going on evenly between steps. */
export const beastDoodle = (
  beast: Beast,
  time: number,
  /** How far Waldo is with the tiger, and with what he makes of it. */
  tigerPart = 0,
  dragonPart = 0,
): Stroke[] => {
  const { kind, mood, plan, since } = beast
  const isDragon = kind === "dragon"
  const isDrawn = mood === "drawn"
  const isDown = mood === "doused" || mood === "beaten"
  const part = isDrawn ? since / DRAWN_STEPS : 1

  const isBald = mood === "bald"
  const crouch = (mood === "prowl" && plan === "pounce") || isBald ? 10 : 0
  const headDown =
    mood === "prowl" && (plan === "charge" || plan === "skate") ? 24 : 0
  const isFlying = ["hover", "swoop", "rising"].includes(mood)
  const phase = time * 0.42
  const wag = Math.sin(time * (crouch ? 0.6 : 0.12)) * 10

  const foot = (x: number, index: number): Point => {
    if (mood === "charge") {
      const at = phase + index * 1.7
      return [x + Math.sin(at) * 22, 45 - Math.max(0, Math.cos(at)) * 14]
    }
    if (mood === "skate") {
      return [x + (index < 2 ? -16 : 18) + Math.sin(phase + index) * 3, 41]
    }
    if (mood === "pounce") return [x + (x > 0 ? 30 : -30), 28]
    if (isFlying) return [x - 11 + Math.sin(phase / 3 + index) * 5, 38]
    if (headDown && index === 3) return [x + Math.sin(phase * 1.6) * 14, 42]
    return [x + (index % 2 ? 4 : -4), 45]
  }
  // Just sticks, each with a bit of a paw.
  const isHit = beast.hurt > HURT_STEPS - 4
  const fur = isHit ? HIT : AMBER
  const legs = [-44, -27, 22, 38].flatMap((x, index) => {
    const [footX, footY] = foot(x, index)
    const knee: Point = [(x + footX) / 2, (12 + crouch + footY) / 2]
    return [
      ...flesh(
        scrawl(
          [
            [x, 12 + crouch],
            [footX, footY],
            [footX + 7, footY - 1],
          ],
          INK,
          2.6,
        ),
        10,
        fur,
        0.2,
      ),
      ...later(0.66, [
        brush(
          [
            [knee[0] - 6, knee[1] - 3],
            [knee[0], knee[1] - 1],
            [knee[0] + 5, knee[1] - 4],
          ],
          DARK,
          3.6,
        ),
        brush(
          [
            [knee[0] - 6, knee[1] + 6],
            [knee[0], knee[1] + 8],
            [knee[0] + 5, knee[1] + 5],
          ],
          DARK,
          3.4,
        ),
      ]),
      ...later(
        0.74,
        [4, 8, 12].map((toe) =>
          dab(
            "#fff6dc",
            [footX + toe - 2, footY],
            [footX + toe + 3, footY + 5],
            [footX + toe + 1, footY - 2],
          ),
        ),
      ),
    ]
  })
  const look: Look =
    mood === "beaten"
      ? "gone"
      : beast.hurt > 0 || mood === "reeling" || mood === "dizzy"
        ? "ouch"
        : mood === "doused" || isBald
          ? "sorry"
          : "angry"
  const skin = isHit ? FLASH : "#ffffff"
  const head = place(beastHead(look, skin), [
    54 + (headDown ? 6 : 0),
    -20 + crouch + headDown,
  ])
  const body = BODY.map(([x, y]): Point => [x, y + crouch])
  const tail = flesh(
    scrawl(
      [
        [-57, -12 + crouch],
        [-76, -16 + wag * 0.4],
        [-86, -36 + wag],
        [-73, -50 + wag * 1.4],
        [-80, -57 + wag * 1.5],
      ],
      INK,
      2.6,
    ),
    7,
    fur,
    0.2,
  )
  tail.push(
    ...later(0.7, [
      lumpy([-80, -57 + wag * 1.5], 6, 8, 0.5, DARK, DARK),
      brush(
        [
          [-81, -14 + wag * 0.4],
          [-72, -19 + wag * 0.4],
        ],
        DARK,
        4.4,
      ),
      brush(
        [
          [-91, -30 + wag * 0.8],
          [-79, -32 + wag * 0.8],
        ],
        DARK,
        4.4,
      ),
      brush(
        [
          [-84, -43 + wag * 1.2],
          [-73, -41 + wag * 1.2],
        ],
        DARK,
        4.4,
      ),
    ]),
  )
  // Some of them miss the tiger a little.
  const lost =
    mood === "stripes" ? 2 * THROWS_AT.filter((at) => at <= since).length : 0
  const left = isBald ? 0 : 6 - lost
  const stripes = [-46, -32, -19, -5, 9, 21]
    .slice(0, left)
    .flatMap((x, index) => {
      const stripe = scrawl(
        [
          [x, -36 + (index % 3) * 3 + crouch],
          [x + 6, -20 + crouch],
          [x + (index % 2 ? -3 : 3), -5 + (index % 2) * 7 + crouch],
        ],
        INK,
        3.4,
      )
      const low = 8 + (index % 3) * 4 + crouch
      return [
        stripe,
        ...later(0.32, [{ ...stripe, color: DARK, width: 8, isBrushed: true }]),
        ...later(0.62, [
          brush(
            [
              [x + 2, 17 + crouch],
              [x + 5, low],
              [x + 1, low - 7],
            ],
            DARK,
            5.5,
          ),
        ]),
      ]
    })
  // The more it has been hit, the more holes there are in it.
  const most = isDragon ? DRAGON_HP : TIGER_HP
  const shown = Math.floor((1 - beast.hp / most) * HOLES.length)
  const holes = HOLES.slice(0, Math.max(0, shown)).map(([x, y], index) =>
    lumpy([x, y + crouch], 4.5, 4, index, INK, INK),
  )
  const bristles =
    (mood === "prowl" && plan === "stripes") ||
    mood === "stripes" ||
    (mood === "cheated" && beast.cheats === 2)
  const shiver = bristles ? Math.sin(time * 2.1) * 2.5 : 0
  const hasSkates = !isDragon && beast.cheats > 0
  const skates = !hasSkates
    ? []
    : [-44, -27, 22, 38].flatMap((x, index) => {
        const [footX, footY] = foot(x, index)
        const roll = time * (mood === "skate" || mood === "dizzy" ? 0.9 : 0)
        return [
          scrawl(
            [
              [footX - 8, footY - 5],
              [footX + 10, footY - 5],
            ],
            RED,
            3.4,
          ),
          ...[-5, 7].flatMap((at) => [
            lumpy([footX + at, footY], 5, 5, roll + at, RED),
            scrawl(
              [
                [footX + at, footY],
                [footX + at + Math.cos(roll) * 4, footY + Math.sin(roll) * 4],
              ],
              RED,
              1.8,
            ),
          ]),
        ]
      })
  const isNew = mood === "cheated" && beast.cheats === 1
  const worn = isNew ? drawnSoFar(skates, since / CHEAT_STEPS) : skates
  // Without its stripes, it turns out to wear something.
  const pants = !isBald
    ? []
    : [
        scrawl(
          [
            [-58, -14 + crouch],
            [-24, -30 + crouch],
            [-14, 18 + crouch],
            [-27, 32 + crouch],
            [-46, 32 + crouch],
            [-60, 10 + crouch],
            [-58, -14 + crouch],
          ],
          RED,
          2.6,
          "#ffffff",
        ),
        ...[
          [-46, -8],
          [-28, -14],
          [-44, 12],
          [-26, 8],
        ].flatMap(([x, y]) =>
          place(heart(true), [x, y + crouch], { scale: 0.28 }),
        ),
        scrawl(
          [
            [32, -4 + crouch],
            [38, -8 + crouch],
          ],
          RED,
          2,
        ),
        scrawl(
          [
            [38, -2 + crouch],
            [44, -6 + crouch],
          ],
          RED,
          2,
        ),
      ]
  /** It is thrown back from where it looks, and stretched a little. */
  const jolt = (strokes: Stroke[], scale = 1): Stroke[] =>
    place(
      mood === "reeling" ? [...strokes, ...dizzy(time)] : strokes,
      [-beast.hurt * 1.6 + shiver, 0],
      {
        scale: scale * (1 + beast.hurt * 0.008),
        turn:
          mood === "beaten" || mood === "dizzy"
            ? Math.PI + (mood === "dizzy" ? Math.sin(time * 0.2) * 0.08 : 0)
            : mood === "reeling"
              ? -0.22 + Math.sin(time * 0.5) * 0.08
              : -beast.hurt * 0.012,
      },
    )
  const tiger = finish(
    [
      ...tail,
      ...legs,
      ...coat(scrawl(body, INK, 2.6, skin), fur),
      ...later(0.42, [
        dab(
          "#fff0cfdd",
          [-42, 17 + crouch],
          [-12, 9 + crouch],
          [22, 6 + crouch],
          [42, 9 + crouch],
          [8, 16 + crouch],
          [-28, 19 + crouch],
        ),
      ]),
      // Fur, one hair after the other.
      ...later(
        0.8,
        Array.from({ length: 22 }, (_, index) => {
          const [x, y] = [
            -50 + ((index * 37) % 92),
            -26 + ((index * 23) % 30) + crouch,
          ]
          return brush(
            [
              [x, y],
              [x - 5, y + 2],
              [x - 10, y + 1],
            ],
            index % 2 ? AMBER.light : AMBER.dark,
            1.7,
          )
        }),
      ),
      ...stripes,
      ...pants,
      ...holes,
      ...worn,
      ...head,
    ],
    tigerPart,
  )
  if (!isDragon) return isDrawn ? drawnSoFar(tiger, part) : jolt(tiger)

  const flap = isDown ? -0.3 : Math.sin(time * 0.16) * 0.65 + 0.45
  const horns = [-9, 13].flatMap((x) =>
    coat(
      scrawl(
        [
          [52 + x, -43],
          [47 + x * 1.7, -68],
          [60 + x, -44],
        ],
        GREEN,
        2.6,
        "#ffffff",
      ),
      GOLD,
      { hatch: false },
    ),
  )
  const spikes = scrawl(
    [-54, -46, -39, -30, -22, -12, -4, 6, 14, 22].map((x, index): Point => [
      x,
      index % 2 ? -47 : -31,
    ]),
    GREEN,
    2.6,
  )
  const scales = isHit ? HIT : isDown ? NIGHT : JADE
  const plates = [-46, -30, -12, 6, 22].flatMap((x, index) =>
    later(
      0.2,
      coat(
        scrawl(
          [
            [x - 9, -29],
            [x - 4 - index, -50 - (index % 2) * 7],
            [x + 9, -29],
            [x - 9, -29],
          ],
          GREEN,
          2.4,
          "#ffffff",
        ),
        GOLD,
        { hatch: false },
      ),
    ),
  )
  const hide = later(0.1, [
    ...plates,
    ...coat({ ...scrawl(body, DARK, 2.8, scales.base) }, scales),
    ...later(
      0.46,
      Array.from({ length: 34 }, (_, index) => {
        const [x, y] = [
          -48 + ((index * 12.6) % 90),
          -24 + Math.floor((index * 12.6) / 90) * 8,
        ]
        return brush(
          [
            [x - 4, y],
            [x, y + 4],
            [x + 4, y],
          ],
          index % 3 ? scales.deep : scales.light,
          1.7,
        )
      }),
    ),
    ...later(
      0.6,
      [-42, -28, -14, 0, 14, 28].map((x) =>
        dab(
          "#f7dd9a",
          [x - 6, 15 - x * 0.05],
          [x + 6, 14 - x * 0.05],
          [x + 5, 8 - x * 0.05],
          [x - 5, 9 - x * 0.05],
        ),
      ),
    ),
  ])
  const color = scribble(body, isDown ? BLUE : GREEN, isDown ? 13 : 7, 2)
  const drops = isDown
    ? [-40, -5, 35].map((x, index) => {
        const fall = (time * 1.4 + index * 17) % 40
        return scrawl(
          [
            [x, 18 + fall * 0.6],
            [x - 1, 27 + fall * 0.6],
          ],
          BLUE,
          3,
        )
      })
    : []
  // He draws it over the tiger, which is still there under it.
  const added = finish(
    [
      ...hide,
      { ...color, until: 0.12 },
      { ...spikes, until: 0.24 },
      ...horns,
      ...wing(flap, false),
    ],
    dragonPart,
  )
  const dragon = isDrawn
    ? [...tiger, ...drawnSoFar(added, part * 1.15)]
    : [
        ...finish(
          [...(isDown ? [] : flames(beast.heat, time)), ...wing(flap, true)],
          dragonPart,
        ),
        ...tiger,
        ...added,
        // The scribbling doesn't go over its face.
        ...finish(head, tigerPart),
        ...drops,
      ]
  return jolt(dragon, 1.32)
}

/** An edge of loops, as around a cloud or the top of a tree. */
const loops = (
  [x, y]: Point,
  across: number,
  down: number,
  count: number,
): Point[] =>
  Array.from({ length: count * 5 + 2 }, (_, index): Point => {
    const angle = (index / (count * 5)) * Math.PI * 2 - 1.8
    const bump = 1 + Math.abs(Math.sin((angle * count) / 2)) * 0.24
    const lean = 1 + Math.sin(angle * 2 + count) * 0.07
    return [
      x + Math.cos(angle) * across * bump * lean,
      y + Math.sin(angle) * down * bump,
    ]
  })

export const sun = (time: number): Stroke[] => {
  const disc = lumpy([0, 0], 38, 37, 0.9, DARK, "#f8d272")
  return [
    ...Array.from({ length: 11 }, (_, index) => {
      const angle = (index / 11) * Math.PI * 2 + Math.sin(time / 90) * 0.06
      const far = 60 + ((index * 7) % 5) * 5
      const ray = scrawl(
        [
          [Math.cos(angle) * 46, Math.sin(angle) * 46],
          [Math.cos(angle + 0.05) * far, Math.sin(angle + 0.05) * far],
        ],
        "#c9822b",
        3.4,
      )
      return { ...ray, isBrushed: true }
    }),
    flat(disc),
    dab(
      "#ea9a4a88",
      [-37, 4],
      [-26, 27],
      [0, 37],
      [25, 28],
      [37, 6],
      [18, 21],
      [-6, 25],
      [-26, 14],
    ),
    over(disc),
    ...finish(googly([1, -9], 13, "sorry"), 0),
    {
      ...scrawl(
        [
          [-18, 13],
          [-4, 22],
          [13, 20],
          [22, 9],
        ],
        DARK,
        2.8,
      ),
      isBrushed: true,
    },
  ]
}

export const cloud = (): Stroke[] => {
  const edge = loops([0, 0], 48, 19, 8)
  return [
    { ...scrawl(edge, "#5b6f8a", 2.4, "#fffdf8"), wobble: 1.2 },
    dab(
      "#8fb0cc77",
      [-55, 2],
      [-42, 17],
      [-14, 23],
      [16, 22],
      [44, 16],
      [54, 2],
      [30, 9],
      [4, 13],
      [-28, 9],
    ),
  ]
}

export const heart = (isFull: boolean): Stroke[] => {
  const shape: Point[] = [
    [1, 17],
    [-17, -1],
    [-15, -14],
    [-5, -14],
    [0, -5],
    [6, -15],
    [16, -12],
    [17, 0],
    [-1, 19],
  ]
  return isFull
    ? [scrawl(shape, RED, 2.6, "#ffffff"), scribble(shape, RED, 5, 2)]
    : [
        scrawl(shape, "#a9a4a0", 2),
        scrawl(
          [
            [-18, 10],
            [12, -14],
            [-10, 14],
            [18, -8],
          ],
          INK,
          2,
        ),
      ]
}
