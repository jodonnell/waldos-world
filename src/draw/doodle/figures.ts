import {
  DRAGON_HP,
  DRAWN_STEPS,
  HURT_STEPS,
  TIGER_HP,
  type Beast,
} from "@/src/sim/beast"
import type { Goon } from "@/src/sim/goon"
import { RUN_SPEED, type Player } from "@/src/sim/player"
import type { Weapon } from "@/src/sim/shots"
import {
  burst,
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

/** A thin, black line, as of a ballpoint. */
const pen = (points: readonly Point[], fill?: string): Stroke[] => [
  { ...line(points, INK, 2.6, fill), wobble: 0.8 },
]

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
  PAPER,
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
  return [
    HEAD,
    ...EYES,
    ...eye([465, 530], 58),
    ...eye([675, 525], 50),
    ...MOUTH,
    ...HAIR,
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
  const flash =
    kick > 0.3
      ? place([burst(9 + kick * 10, turn + kick, color)], [32 + kick * 6, -2])
      : []
  // The shot throws it back, and its end up.
  const thrown = place(
    [
      ...tank,
      line(barrel, color, 3, weapon === "water" ? "#8fd6f2" : "#8a8a99"),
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
    const flat = [
      ...pen([
        [0, -17],
        [0, -56],
      ]),
      ...pen([
        [-14, -38],
        [15, -42],
      ]),
      ...pen([
        [0, -17],
        [-13, 0],
      ]),
      ...pen([
        [0, -17],
        [9, 0],
      ]),
      ...place(face(aim, true), [0, -55]),
    ]
    return place(flat, [50, -30], { turn: -Math.PI / 2, scale: KID_SIZE })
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
    ...pen([hip, feet[0]]),
    ...pen([hip, feet[1]]),
    ...pen([neck, hip]),
    // The other arm sticks out behind.
    ...pen([shoulder, [shoulder[0] - 14, shoulder[1] + (grounded ? 2 : -8)]]),
    ...place(face(aim, false), neck, { turn: tilt }),
    ...pen([shoulder, hand]),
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

/** Two large eyes that touch, of which the second is smaller. */
const googly = ([x, y]: Point, size: number, look: Look): Stroke[] => {
  const eyes: readonly (readonly [Point, number])[] = [
    [[x - size, y], size],
    [[x + size * 0.86, y - size * 0.06], size * 0.86],
  ]
  return eyes.flatMap(([[ex, ey], reach], index) => {
    const ball = lumpy([ex, ey], reach, reach * 1.08, index * 1.3 + 0.4)
    if (look === "gone") {
      const arm = reach * 0.5
      return [
        ball,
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
        ball,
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
    return [ball, { ...scrawl(round, INK, 1.5), wobble: 0.3 }]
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
const jaws = (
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
  return [lumpy([x, y], across, down, 1.9, INK, fill), scrawl(teeth, INK, 1.9)]
}

export const badGuy = (
  goon: Goon,
  isStrong: boolean,
  isGone = false,
): Stroke[] => {
  const look: Look = isGone ? "gone" : goon.hurt > 0 ? "ouch" : "angry"
  const skin = goon.hurt > 3 && !isGone ? FLASH : "#ffffff"
  const step = goon.walking ? Math.sin(goon.x / 7) * 8 : 0
  const arms = isStrong
    ? [-1, 1].flatMap((side) => [
        scrawl([
          [side * 18, -30],
          [side * 44, -30],
          [side * 42, -62],
        ]),
        // Muscles.
        lumpy([side * 33, -37], 13, 11, side),
        scrawl(
          [
            [side * 29, -42],
            [side * 34, -45],
            [side * 38, -41],
          ],
          INK,
          1.8,
        ),
        lumpy([side * 42, -65], 6, 6, side + 1),
      ])
    : [
        scrawl([
          [-19, -28],
          [-36, -20 + step * 0.6],
        ]),
        scrawl([
          [19, -28],
          [37, -36 - step * 0.6],
        ]),
      ]
  const hair = [-14, -6, 2, 9, 16].map((x, index) =>
    scrawl(
      [
        [x, -50 + Math.abs(x) * 0.3],
        [x * 1.4 - 3, -66 + (index % 2) * 7],
      ],
      INK,
      1.9,
    ),
  )
  const strokes = [
    scrawl([
      [-7, -8],
      [-11 + step, 0],
    ]),
    scrawl([
      [8, -8],
      [11 - step, 0],
    ]),
    ...arms,
    lumpy([0, -31], 23, 25, 0.6, INK, skin),
    ...hair,
    ...googly([3, -37], 9, look),
    ...brows([3, -46], 9, look),
    ...jaws([3, -18], 15, 7),
  ]
  return place(strokes, [0, 0], {
    turn: goon.hurt > 0 && !isGone ? -0.05 * goon.hurt : 0,
  })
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
  lumpy([0, 0], 28, 26, 0.2, INK, skin),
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
    scrawl(outline.map(move), RED, 2.6, "#ffffff"),
    ...ends.slice(1, 3).map((end) => scrawl([elbow, end].map(move), RED, 1.8)),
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
  return [
    scrawl(shape, RED, 2.8, "#ffffff"),
    scribble(shape, "#f08a1d", size * 0.17, 2.4),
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
export const beastDoodle = (beast: Beast, time: number): Stroke[] => {
  const { kind, mood, plan, since } = beast
  const isDragon = kind === "dragon"
  const isDrawn = mood === "drawn"
  const isDown = mood === "doused" || mood === "beaten"
  const part = isDrawn ? since / DRAWN_STEPS : 1

  const crouch = mood === "prowl" && plan === "pounce" ? 10 : 0
  const headDown = mood === "prowl" && plan === "charge" ? 24 : 0
  const isFlying = ["hover", "swoop", "rising"].includes(mood)
  const phase = time * 0.42
  const wag = Math.sin(time * (crouch ? 0.6 : 0.12)) * 10

  const foot = (x: number, index: number): Point => {
    if (mood === "charge") {
      const at = phase + index * 1.7
      return [x + Math.sin(at) * 22, 45 - Math.max(0, Math.cos(at)) * 14]
    }
    if (mood === "pounce") return [x + (x > 0 ? 30 : -30), 28]
    if (isFlying) return [x - 11 + Math.sin(phase / 3 + index) * 5, 38]
    if (headDown && index === 3) return [x + Math.sin(phase * 1.6) * 14, 42]
    return [x + (index % 2 ? 4 : -4), 45]
  }
  // Just sticks, each with a bit of a paw.
  const legs = [-44, -27, 22, 38].map((x, index) => {
    const [footX, footY] = foot(x, index)
    return scrawl(
      [
        [x, 12 + crouch],
        [footX, footY],
        [footX + 7, footY - 1],
      ],
      INK,
      2.6,
    )
  })
  const look: Look =
    mood === "beaten"
      ? "gone"
      : beast.hurt > 0 || mood === "reeling"
        ? "ouch"
        : mood === "doused"
          ? "sorry"
          : "angry"
  const skin = beast.hurt > HURT_STEPS - 4 ? FLASH : "#ffffff"
  const head = place(beastHead(look, skin), [
    54 + (headDown ? 6 : 0),
    -20 + crouch + headDown,
  ])
  const body = BODY.map(([x, y]): Point => [x, y + crouch])
  const tail = scrawl(
    [
      [-57, -12 + crouch],
      [-76, -16 + wag * 0.4],
      [-86, -36 + wag],
      [-73, -50 + wag * 1.4],
      [-80, -57 + wag * 1.5],
    ],
    INK,
    2.6,
  )
  // Some of them miss the tiger a little.
  const stripes = [-46, -32, -19, -5, 9, 21].map((x, index) =>
    scrawl(
      [
        [x, -36 + (index % 3) * 3 + crouch],
        [x + 6, -20 + crouch],
        [x + (index % 2 ? -3 : 3), -5 + (index % 2) * 7 + crouch],
      ],
      INK,
      3.4,
    ),
  )
  // The more it has been hit, the more holes there are in it.
  const most = isDragon ? DRAGON_HP : TIGER_HP
  const shown = Math.floor((1 - beast.hp / most) * HOLES.length)
  const holes = HOLES.slice(0, Math.max(0, shown)).map(([x, y], index) =>
    lumpy([x, y + crouch], 4.5, 4, index, INK, INK),
  )
  /** It is thrown back from where it looks, and stretched a little. */
  const jolt = (strokes: Stroke[], scale = 1): Stroke[] =>
    place(
      mood === "reeling" ? [...strokes, ...dizzy(time)] : strokes,
      [-beast.hurt * 1.6, 0],
      {
        scale: scale * (1 + beast.hurt * 0.008),
        turn:
          mood === "beaten"
            ? Math.PI
            : mood === "reeling"
              ? -0.22 + Math.sin(time * 0.5) * 0.08
              : -beast.hurt * 0.012,
      },
    )
  const tiger = [
    tail,
    ...legs,
    scrawl(body, INK, 2.6, skin),
    ...stripes,
    ...holes,
    ...head,
  ]
  if (!isDragon) return isDrawn ? drawnSoFar(tiger, part) : jolt(tiger)

  const flap = isDown ? -0.3 : Math.sin(time * 0.16) * 0.65 + 0.45
  const horns = [-9, 13].map((x) =>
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
  )
  const spikes = scrawl(
    [-54, -46, -39, -30, -22, -12, -4, 6, 14, 22].map((x, index): Point => [
      x,
      index % 2 ? -47 : -31,
    ]),
    GREEN,
    2.6,
  )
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
  const added = [color, spikes, ...horns, ...wing(flap, false)]
  const dragon = isDrawn
    ? [...tiger, ...drawnSoFar(added, part * 1.15)]
    : [
        ...(isDown ? [] : flames(beast.heat, time)),
        ...wing(flap, true),
        ...tiger,
        ...added,
        // The scribbling doesn't go over its face.
        ...head,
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

export const tree = (kind: number): Stroke[] => {
  const lean = [8, -14, 5][kind % 3]
  const high = [200, 150, 240][kind % 3]
  const top: Point = [lean, -high]
  const leaves = loops(top, 58, 52, 9 + kind)
  return [
    // The two sides of the trunk, which were never a pair.
    scrawl(
      [
        [-13, 1],
        [-8, -high * 0.5],
        [lean - 11, -high + 40],
      ],
      INK,
      2.8,
    ),
    scrawl(
      [
        [17, -2],
        [8, -high * 0.45],
        [lean + 10, -high + 40],
      ],
      INK,
      2.8,
    ),
    scrawl(
      [
        [-13, 1],
        [-24, 4],
      ],
      INK,
      2.4,
    ),
    scrawl(
      [
        [17, -2],
        [27, 3],
      ],
      INK,
      2.4,
    ),
    ring([1, -high * 0.3], 4, 6, INK, 2),
    { ...scrawl(leaves, INK, 2.8, PAPER), wobble: 1.4 },
    scribble(loops([top[0], top[1] + 34], 40, 14, 5), GREEN, 9, 1.8),
    ...googly([lean + 2, -high - 14], 17, "gone"),
    lumpy([lean + 2, -high + 21], 24, 12, 1.9),
    // The same teeth as the kid has.
    scrawl(
      [
        [lean - 6, -high + 11],
        [lean - 6, -high + 22],
        [lean + 2, -high + 24],
        [lean + 2, -high + 10],
      ],
      INK,
      2,
    ),
    scrawl(
      [
        [lean + 2, -high + 22],
        [lean + 10, -high + 24],
        [lean + 11, -high + 11],
      ],
      INK,
      2,
    ),
  ]
}

export const sun = (time: number): Stroke[] => [
  ...Array.from({ length: 11 }, (_, index) => {
    const angle = (index / 11) * Math.PI * 2 + Math.sin(time / 90) * 0.06
    const far = 60 + ((index * 7) % 5) * 5
    return scrawl(
      [
        [Math.cos(angle) * 46, Math.sin(angle) * 46],
        [Math.cos(angle + 0.05) * far, Math.sin(angle + 0.05) * far],
      ],
      INK,
      2.4,
    )
  }),
  lumpy([0, 0], 38, 37, 0.9),
  ...googly([1, -9], 13, "sorry"),
  scrawl(
    [
      [-18, 13],
      [-4, 22],
      [13, 20],
      [22, 9],
    ],
    INK,
    2.4,
  ),
]

export const cloud = (): Stroke[] => [
  { ...scrawl(loops([0, 0], 48, 19, 8), BLUE, 2.4, "#ffffff"), wobble: 1.2 },
]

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
