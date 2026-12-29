import { RUN_SPEED, type Player } from "@/src/sim/player"
import type { Weapon } from "@/src/sim/shots"
import type { Feeling } from "../feelings"
import { DARK, flat, over } from "./beauty"
import { flame } from "./figures"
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
const BLUSH = "#ee6a5f66"
const THROAT = "#6e1b2c"
/** Middles of its eyes. */
const PUPILS: readonly Point[] = [
  [465, 530],
  [675, 525],
]

/** Larger or smaller around a middle, also if it isn't as high as wide. */
const sized = (stroke: Stroke, [x, y]: Point, wide: number, high = wide) => {
  const [middleX, middleY] = [(x - 515) / 10, (y - 850) / 10]
  return {
    ...stroke,
    points: stroke.points.map(([a, b]): Point => [
      middleX + (a - middleX) * wide,
      middleY + (b - middleY) * high,
    ]),
  }
}
const thick = (...points: Point[]): Stroke => ({
  ...traced(points, 3.4),
  color: DARK,
  isBrushed: true,
})

type Eyes = "open" | "wide" | "narrow" | "shut" | "smiling" | "tired" | "dead"
type Mouth = "teeth" | "scream" | "grin" | "wobbly" | "yawn"
type Brows = "none" | "angry" | "worried" | "raised"
type Look = Readonly<{
  eyes: Eyes
  mouth: Mouth
  brows: Brows
  /** How far its hair stands up, from 0 to 1. */
  hair: number
}>

const LOOKS: Readonly<Record<Feeling["kind"], Look>> = {
  calm: { eyes: "open", mouth: "teeth", brows: "none", hair: 0 },
  fierce: { eyes: "narrow", mouth: "teeth", brows: "angry", hair: 0 },
  glad: { eyes: "smiling", mouth: "grin", brows: "none", hair: 0 },
  cheering: { eyes: "smiling", mouth: "grin", brows: "raised", hair: 0.3 },
  startled: { eyes: "wide", mouth: "scream", brows: "raised", hair: 1 },
  afraid: { eyes: "wide", mouth: "wobbly", brows: "worried", hair: 0.45 },
  bracing: { eyes: "shut", mouth: "teeth", brows: "worried", hair: 0.2 },
  ashamed: { eyes: "open", mouth: "wobbly", brows: "raised", hair: 0 },
  panicking: { eyes: "wide", mouth: "scream", brows: "worried", hair: 1 },
  burnt: { eyes: "wide", mouth: "scream", brows: "worried", hair: 1 },
  hurt: { eyes: "shut", mouth: "scream", brows: "angry", hair: 0.7 },
  bored: { eyes: "tired", mouth: "wobbly", brows: "none", hair: 0 },
}

/** It yawns for a part of the time that it is bored. */
const YAWN = { every: 300, steps: 110 }
const isYawning = ({ kind, age }: Feeling) =>
  kind === "bored" && age % YAWN.every < YAWN.steps
/** Now and then its eyes are shut for a moment. */
const isBlinking = (time: number) => time % 190 < 7

const eyesOf = (kind: Eyes, look: Point, time: number): Stroke[] => {
  if (kind === "dead") {
    return PUPILS.flatMap(([x, y]) => [
      thick([x - 45, y - 45], [x + 45, y + 45]),
      thick([x + 45, y - 45], [x - 45, y + 45]),
    ])
  }
  if (kind === "shut") {
    return [
      thick([385, 462], [532, 532], [382, 598]),
      thick([752, 462], [612, 530], [750, 596]),
    ]
  }
  if (kind === "smiling") {
    return [
      thick([368, 575], [410, 492], [462, 468], [520, 500], [556, 580]),
      thick([600, 578], [636, 495], [680, 468], [722, 498], [752, 572]),
    ]
  }
  const size = kind === "wide" ? 1.22 : 1
  const small = kind === "wide" ? 0.48 : 1
  const whites = EYES.map((white, index) => sized(white, PUPILS[index], size))
  const tremble = kind === "wide" ? Math.sin(time * 1.9) * 5 : 0
  const pupils = PUPILS.map(([x, y], index) =>
    pupil(
      [x + look[0] * 38 + tremble, y + look[1] * 40],
      (index === 0 ? 58 : 50) * small,
    ),
  )
  // Its lids hang over them, or it looks from under them.
  const low = kind === "tired" ? 535 : kind === "narrow" ? 478 : 0
  const lids =
    low === 0
      ? []
      : [
          tint(
            [
              [336, 412],
              [592, 432],
              [586, low + 6],
              [336, low],
            ],
            SKIN,
          ),
          tint(
            [
              [590, 432],
              [738, 440],
              [748, low],
              [588, low + 6],
            ],
            SKIN,
          ),
          thick([342, low], [460, low + 9], [584, low + 6]),
          thick([590, low + 6], [680, low + 8], [752, low]),
        ]
  return [
    ...whites.map((white) => flat(white, "#fffdf6")),
    ...(kind === "wide" ? [] : LIDS),
    ...whites.map(over),
    ...pupils,
    ...lids,
  ]
}

const mouthOf = (kind: Mouth, time: number): Stroke[] => {
  const [whole, ...teeth] = MOUTH
  if (kind === "teeth") {
    return [
      flat(whole, "#fbeee0"),
      // Its lower lip is in the shadow.
      LIP,
      ...teeth.map(({ points, ...tooth }) =>
        flat({ ...tooth, points: [...points, [3.8, -22.2]] }, "#ffffff"),
      ),
      ...MOUTH.map(over),
    ]
  }
  if (kind === "wobbly") {
    const wave = Array.from({ length: 9 }, (_, index): Point => [
      425 + index * 29,
      726 + Math.sin(index * 1.9 + time * 0.5) * 15,
    ])
    return [thick(...wave)]
  }
  const shape: Point[] =
    kind === "grin"
      ? [
          [345, 648],
          [450, 672],
          [560, 676],
          [735, 634],
          [712, 730],
          [640, 806],
          [530, 832],
          [425, 806],
          [362, 735],
          [345, 648],
        ]
      : kind === "yawn"
        ? [
            [470, 650],
            [540, 632],
            [608, 655],
            [630, 740],
            [595, 830],
            [535, 852],
            [475, 828],
            [450, 740],
            [470, 650],
          ]
        : [
            [385, 655],
            [470, 630],
            [600, 628],
            [690, 655],
            [716, 745],
            [672, 850],
            [545, 893],
            [420, 862],
            [362, 760],
            [385, 655],
          ]
  const mouth = traced(shape, 2.4, THROAT)
  const low = kind === "grin" ? 806 : 850
  const tongue: Point[] = [
    [445, low - 22],
    [530, low - 62],
    [630, low - 26],
    [600, low + 12],
    [530, low + 20],
    [470, low + 8],
  ]
  // The same two teeth are always there.
  const drop = kind === "grin" ? 742 : 712
  const two: Point[][] = [
    [
      [468, 652],
      [472, drop],
      [544, drop + 12],
      [552, 652],
    ],
    [
      [552, 652],
      [552, drop + 10],
      [612, drop + 12],
      [630, 652],
    ],
  ]
  return [
    flat(mouth),
    tint(tongue, "#e0696b"),
    ...(kind === "yawn"
      ? []
      : two.flatMap((tooth) => [
          flat(traced(tooth), "#ffffff"),
          over(traced(tooth, 1.9)),
        ])),
    over(mouth),
  ]
}

const browsOf = (kind: Brows): Stroke[] => {
  switch (kind) {
    case "none":
      return []
    case "angry":
      return [
        thick([352, 392], [460, 428], [572, 482]),
        thick([770, 390], [690, 428], [598, 482]),
      ]
    case "worried":
      return [
        thick([335, 438], [420, 392], [530, 372]),
        thick([782, 436], [720, 392], [634, 372]),
      ]
    case "raised":
      return [
        thick([350, 382], [440, 338], [540, 366]),
        thick([628, 366], [700, 338], [774, 380]),
      ]
  }
}

/** It is drawn by how it feels, but for when it is dead. */
const face = (feeling: Feeling | null, look: Point, time: number): Stroke[] => {
  const kind = feeling?.kind ?? "calm"
  const { eyes, mouth, brows, hair } = LOOKS[kind]
  const yawns = feeling !== null && isYawning(feeling)
  const blinks = isBlinking(time) && ["open", "narrow", "tired"].includes(eyes)
  const isShut = yawns || blinks
  const isRed = kind === "ashamed" || kind === "burnt"
  // One more hit, and it is over: that shows while there is nothing worse.
  const isWorried =
    feeling?.isWeak === true && brows === "none" && mouth === "teeth"
  const isSweating =
    isWorried || kind === "afraid" || kind === "ashamed" || kind === "bracing"
  /** Its hair grows out of the top of its head, which stays where it is. */
  const stand = ({ points, ...each }: Stroke, index: number): Stroke => ({
    ...each,
    points: points.map(([x, y]): Point => {
      const much = hair * Math.max(0, -46 - y)
      return [
        x + Math.sin(time * 1.3 + index) * hair * 0.8,
        y - much * 1.5 - hair * 2,
      ]
    }),
  })
  const drop = (time * 1.1) % 60
  return [
    flat(HEAD),
    ...SHADOWS,
    over(HEAD),
    ...(isRed
      ? [
          tint(
            [
              [330, 625],
              [400, 605],
              [440, 650],
              [380, 690],
              [322, 670],
            ],
            BLUSH,
          ),
          tint(
            [
              [660, 625],
              [725, 605],
              [752, 640],
              [715, 685],
              [660, 665],
            ],
            BLUSH,
          ),
        ]
      : []),
    ...(feeling === null
      ? eyesOf("dead", look, time)
      : isShut
        ? [
            thick([350, 545], [450, 575], [570, 548]),
            thick([598, 548], [680, 572], [762, 540]),
          ]
        : eyesOf(eyes, look, time)),
    ...mouthOf(yawns ? "yawn" : mouth, time),
    ...browsOf(
      blinks || feeling === null ? "none" : isWorried ? "worried" : brows,
    ),
    ...HAIR.map(stand).map(over),
    ...(isSweating
      ? [
          {
            ...traced(
              [
                [262, 400 + drop * 3],
                [240, 445 + drop * 3],
                [262, 465 + drop * 3],
                [284, 445 + drop * 3],
                [262, 400 + drop * 3],
              ],
              1.5,
              "#a9dcf5",
            ),
            alpha: 1 - drop / 70,
          },
        ]
      : []),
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

/** The hand before its eyes, over one of them: it does look with the other. */
const covering = ([x, y]: Point): Stroke[] => {
  const [middleX, middleY] = [x - 6, y - 33]
  return [
    { ...ring([middleX, middleY], 12, 10.5, DARK, 2.6, SKIN), wobble: 0.5 },
    ...[-5, 1, 7].map((at) => ({
      ...line(
        [
          [middleX + at, middleY - 9],
          [middleX + at - 1, middleY + 1],
        ],
        DARK,
        2,
      ),
      isBrushed: true,
    })),
  ]
}

/** What is over its head as it is startled. */
const alarm = ([x, y]: Point, age: number): Stroke[] => {
  const up = y - 74 - Math.min(8, age)
  const mark = (points: Point[]) => ({
    ...line(points, "#d8392b", 6),
    isBrushed: true,
  })
  return [
    mark([
      [x + 3, up - 22],
      [x + 1, up],
    ]),
    mark([
      [x, up + 10],
      [x + 1, up + 12],
    ]),
  ]
}

/** How it stands, runs or jumps, as if it looked to the right. */
const poseOf = (player: Player, { kind, age }: Feeling, time: number) => {
  const { facing, grounded, ducking, dashLeft, vx, vy, x } = player
  const aim: Point = [player.aim.x * facing, player.aim.y]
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
  if (kind === "hurt") tilt -= 0.3 * Math.max(0, 1 - age / 40)
  if (kind === "bored" && grounded && !ducking) {
    // It taps with its foot, and its head hangs.
    feet = [feet[0], [9, Math.sin(time * 0.35) > 0 ? -4 : 0]]
    tilt += 0.1
  }
  if (kind === "afraid" && grounded && vx === 0 && !ducking) {
    // Its knees knock.
    feet = [
      [-9 + Math.sin(time * 1.7) * 2, 0],
      [5 - Math.sin(time * 1.7) * 2, 0],
    ]
    neck = [neck[0] - 3, neck[1] + 4]
  }
  const shoulder: Point = [
    neck[0] + (hip[0] - neck[0]) * 0.35,
    neck[1] + (hip[1] - neck[1]) * 0.35,
  ]
  const hand: Point =
    aim[1] < 0
      ? [shoulder[0] + 36, shoulder[1] - 8]
      : [shoulder[0] + aim[0] * 25, shoulder[1] + aim[1] * 25]
  return { hip, neck, feet, tilt, shoulder, hand }
}

/** Large enough for the face to be seen. It is hit in less than that. */
const KID_SIZE = 1.2

/** Where its hand is, from its feet. */
export const handOf = (
  player: Player,
  feeling: Feeling,
  time: number,
): Point => {
  const [x, y] = poseOf(player, feeling, time).hand
  return [x * KID_SIZE * player.facing, y * KID_SIZE]
}

export const kid = (
  player: Player,
  /** Waldo's own, or none if somebody else has drawn it one. */
  weapon: Weapon | null,
  isDead: boolean,
  feeling: Feeling,
  time: number,
  /** How much of the kick of a shot is left, from 1 to 0. */
  kick = 0,
): Stroke[] => {
  const { kind, age, look } = feeling
  const { facing, grounded, ducking, dashLeft, vx } = player
  const eyes: Point = [look.x * facing, look.y]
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
      ...place(face(null, [0, 0], time), [0, -55]),
    ]
    return place(lying, [50, -30], { turn: -Math.PI / 2, scale: KID_SIZE })
  }

  const { hip, neck, feet, tilt, shoulder, hand } = poseOf(
    player,
    feeling,
    time,
  )
  const isStill = grounded && !ducking && dashLeft === 0 && vx === 0
  const covers = kind === "ashamed"
  const swing = Math.sin(time * 0.9)
  /** Its free arm, by the elbow, from its shoulder. */
  const otherArm = (
    kind === "cheering"
      ? [
          [-14, -8],
          [-20 + swing * 4, -40],
        ]
      : kind === "glad"
        ? [
            [-16, 2],
            [-18, -20 + swing * 5],
          ]
        : kind === "panicking" || kind === "burnt"
          ? [
              [-15, -4 + swing * 12],
              [-26, -10 - swing * 20],
            ]
          : kind === "startled" || kind === "hurt"
            ? [
                [-17, -4],
                [-27, -22],
              ]
            : kind === "afraid"
              ? [
                  [-10, 11],
                  [3, 4],
                ]
              : covers
                ? [
                    [-25, 0],
                    [neck[0] - shoulder[0] - 12, neck[1] - shoulder[1] - 24],
                  ]
                : [[-14, grounded ? 2 : -8]]
  ).map(([x, y]): Point => [shoulder[0] + x, shoulder[1] + y])
  const hop =
    kind === "cheering" && isStill ? -Math.abs(Math.sin(time * 0.16)) * 26 : 0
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
    ...(covers ? [] : [limb([shoulder, ...otherArm])]),
    ...place(face(feeling, eyes, time), neck, { turn: tilt }),
    ...(covers ? [limb([shoulder, ...otherArm]), ...covering(neck)] : []),
    limb([shoulder, hand]),
    ...(weapon ? gun(hand, aim, weapon, kick) : []),
    ...(kind === "burnt" ? place(flame(17, time), [hip[0] - 9, hip[1]]) : []),
    ...(kind === "startled" && age < 32 ? alarm(neck, age) : []),
  ]
  // It is flat for a moment as it is startled, and then too long.
  const spring =
    kind === "startled" || kind === "hurt"
      ? Math.exp(-age / 9) * Math.cos(age * 0.5) * -0.22
      : 0
  const shiver =
    kind === "afraid" || kind === "bracing" ? Math.sin(time * 2.3) * 1.3 : 0
  return place(strokes, [shiver, hop], { scale: KID_SIZE }).map((stroke) =>
    spring === 0
      ? stroke
      : {
          ...stroke,
          points: stroke.points.map(([a, b]): Point => [
            a * (1 - spring * 0.7),
            b * (1 + spring),
          ]),
        },
  )
}
