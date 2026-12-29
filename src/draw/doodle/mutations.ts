import { brush, coat, DARK, finish, flesh, type Paint } from "./beauty"
import { flame, GOLD, IVORY, JADE, jaws, RUBY, VIOLET } from "./figures"
import { dab, line, place, spread, type Point, type Stroke } from "./strokes"

/** The body that something grows out of: its middle, and how far it goes. */
export type Body = Readonly<{ x: number; y: number; rx: number; ry: number }>

type Grow = (
  body: Body,
  time: number,
) => Readonly<{ behind?: Stroke[]; front?: Stroke[] }>

const turnOf = (index: number, count: number) => (index / count) * Math.PI * 2

const disc = ([x, y]: Point, size: number, color = "#ffffff"): Stroke =>
  line(
    Array.from({ length: 10 }, (_, index): Point => {
      const angle = turnOf(index, 9)
      return [x + Math.cos(angle) * size, y + Math.sin(angle) * size]
    }),
    DARK,
    2.2,
    color,
  )
const whole = (strokes: readonly Stroke[]) => finish(strokes, 1)
const ball = (at: Point, size: number, paint: Paint) =>
  whole(coat(disc(at, size), paint, { hatch: false }))

/** What Waldo adds, one thing after the other. */
const GROWTHS: readonly Grow[] = [
  // The sun rises behind it.
  ({ rx, ry }, time) => {
    const far = Math.max(rx, ry)
    return {
      behind: Array.from({ length: 16 }, (_, index) => {
        const angle = turnOf(index, 16) + time * 0.012
        const long = far * (index % 2 ? 1.75 : 2.15)
        const at = (off: number, reach: number): Point => [
          Math.cos(angle + off) * reach,
          Math.sin(angle + off) * reach,
        ]
        return [
          dab(DARK, at(-0.15, far * 0.8), at(0, long + 5), at(0.15, far * 0.8)),
          dab(
            index % 2 ? "#f2a52e" : "#ffe08a",
            at(-0.11, far * 0.8),
            at(0, long),
            at(0.11, far * 0.8),
          ),
        ]
      }).flat(),
    }
  },
  // Tentacles.
  ({ rx, ry }, time) => ({
    behind: [-1.25, -0.6, 0.6, 1.25].flatMap((side, index) => {
      const points = Array.from({ length: 7 }, (_, part): Point => {
        const curl =
          Math.sin(time * 0.09 + index * 1.7 + part * 0.75) * part * 3
        return [
          side * rx * (0.55 + part * 0.22),
          ry * 0.45 - part * ry * 0.13 * Math.abs(side) + curl,
        ]
      })
      return [
        ...whole(flesh(line(points, DARK, 2), 7.5, VIOLET)),
        ...points.slice(2).map(([x, y]) => ({
          ...disc([x, y + 2], 1.5, "#f7c8e8"),
          width: 0,
        })),
      ]
    }),
  }),
  // Antlers.
  ({ rx, ry }) => ({
    behind: [-1, 1].flatMap((side) => {
      const at = (x: number, y: number): Point => [
        side * rx * x,
        -ry * 0.75 - y * (14 + ry * 0.4),
      ]
      return [
        [at(0.4, 0), at(0.75, 0.7), at(0.8, 1.4), at(1.2, 2)],
        [at(0.78, 0.8), at(1.2, 0.9), at(1.4, 1.3)],
        [at(0.8, 1.3), at(0.55, 1.7), at(0.6, 2.1)],
      ].flatMap((points) => whole(flesh(line(points, DARK, 2), 5, IVORY)))
    }),
  }),
  // More eyes, on stalks.
  ({ rx, ry }, time) => ({
    front: [-0.75, 0, 0.75].flatMap((side, index) => {
      const sway = Math.sin(time * 0.08 + index * 2) * 5
      const top: Point = [side * rx * 1.15 + sway, -ry - 22 - (index % 2) * 10]
      const stalk = [
        [side * rx * 0.6, -ry * 0.75],
        [side * rx * 0.8, -ry - 8],
        top,
      ] as const
      return [
        ...whole(flesh(line(stalk, DARK, 2), 4, JADE)),
        disc(top, 8, "#fffdf6"),
        { ...disc([top[0] + 2, top[1] + 1], 4.6, "#e2553f"), width: 1.2 },
        { ...disc([top[0] + 2, top[1] + 1], 2, DARK), width: 0 },
        { ...disc([top[0] + 4, top[1] - 2], 1.4), width: 0 },
      ]
    }),
  }),
  // A crown.
  ({ rx, ry }) => {
    const wide = Math.min(24, rx * 0.8)
    const low = -ry * 0.86
    const points: Point[] = [
      [-wide, low],
      [-wide * 1.2, low - 22],
      [-wide * 0.5, low - 11],
      [0, low - 28],
      [wide * 0.5, low - 11],
      [wide * 1.2, low - 22],
      [wide, low],
      [-wide, low],
    ]
    return {
      front: [
        ...whole(coat(line(points, DARK, 2.4, "#ffffff"), GOLD)),
        ...[
          [-wide * 1.2, low - 23],
          [0, low - 29],
          [wide * 1.2, low - 23],
        ].flatMap(([x, y]) => ball([x, y], 3.8, RUBY)),
        ...ball([0, low - 7], 4, JADE),
      ],
    }
  },
  // Wings of a bat.
  ({ rx, ry }, time) => {
    const flap = Math.sin(time * 0.17) * 13
    return {
      behind: [-1, 1].flatMap((side) => {
        const at = (x: number, y: number, lift = 1): Point => [
          side * (rx * 0.6 + x),
          -ry * 0.2 - y - flap * lift,
        ]
        const elbow = at(26, 40, 0.8)
        const tips = [at(66, 44), at(64, 14, 0.8), at(44, -4, 0.5)]
        const skin = [
          at(0, 0, 0),
          elbow,
          tips[0],
          at(56, 26, 0.9),
          tips[1],
          at(46, 9, 0.6),
          tips[2],
          at(20, 2, 0.2),
          at(0, -12, 0),
          at(0, 0, 0),
        ]
        return [
          ...whole(coat(line(skin, DARK, 2.4, "#ffffff"), RUBY)),
          ...tips.map((tip) => brush([elbow, tip], DARK, 3)),
          brush([at(0, 0, 0), elbow, tips[0]], DARK, 5),
          brush([at(2, 2, 0), elbow, tips[0]], GOLD.base, 2.2),
        ]
      }),
    }
  },
  // Its own planets.
  ({ rx, ry }, time) => {
    const planets = [VIOLET, GOLD, JADE, RUBY, IVORY].map((paint, index) => {
      const angle = turnOf(index, 5) + time * 0.045
      const at: Point = [
        Math.cos(angle) * (rx + 26),
        Math.sin(angle) * (ry * 0.35 + 8),
      ]
      const strokes = ball(at, 5 + (index % 3) * 1.8, paint)
      const ring = brush(
        [
          [at[0] - 11, at[1] + 2],
          [at[0], at[1] + 4],
          [at[0] + 11, at[1] - 3],
        ],
        "#fff0a8",
        2,
      )
      const isNear = Math.sin(angle) > 0
      return { isNear, strokes: index === 1 ? [...strokes, ring] : strokes }
    })
    const some = (near: boolean) =>
      planets
        .filter(({ isNear }) => isNear === near)
        .flatMap(({ strokes }) => strokes)
    return { behind: some(false), front: some(true) }
  },
  // Spikes all around.
  ({ rx, ry }) => ({
    behind: Array.from({ length: 13 }, (_, index) => {
      const angle = Math.PI * (0.92 + (index / 12) * 1.16)
      const at = (off: number, reach: number): Point => [
        Math.cos(angle + off) * rx * reach,
        Math.sin(angle + off) * ry * reach,
      ]
      const tip = 1.42 + (index % 2) * 0.2
      return [
        dab(DARK, at(-0.16, 0.8), at(0, tip + 0.09), at(0.16, 0.8)),
        dab("#48c4b0", at(-0.11, 0.8), at(0, tip), at(0.11, 0.8)),
        dab("#c4fff0", at(-0.08, 0.85), at(-0.01, tip - 0.08), at(0, 0.85)),
      ]
    }).flat(),
  }),
  // More arms, with claws.
  ({ rx, ry }, time) => ({
    behind: [-1, 1].flatMap((side) =>
      [0, 1].flatMap((row) => {
        const wave = Math.sin(time * 0.12 + row * 2 + side) * 7
        const hand: Point = [
          side * (rx + 27 - row * 5),
          -ry * (0.75 - row * 0.75) - 12 + wave,
        ]
        const arm: Point[] = [
          [side * rx * 0.7, -ry * 0.1 + row * 8],
          [side * (rx + 15), -ry * 0.05 + row * 14],
          hand,
        ]
        return [
          ...whole(flesh(line(arm, DARK, 2.4), 6.5, RUBY)),
          ...[-0.7, 0, 0.7].map((spreadOut) =>
            brush(
              [
                hand,
                [hand[0] + side * 6 + spreadOut * 5, hand[1] - 7],
                [hand[0] + side * 3 + spreadOut * 10, hand[1] - 14],
              ],
              "#fff0cf",
              4,
            ),
          ),
        ]
      }),
    ),
  }),
  // It burns.
  ({ rx, ry }, time) => ({
    behind: [-1, -0.55, 0, 0.55, 1].flatMap((side, index) =>
      place(
        whole(
          flame(
            rx * 0.8 + 16 + Math.sin(time * 0.3 + index * 2) * 6,
            time + index * 7,
          ),
        ),
        [side * rx, -ry * (0.9 - Math.abs(side) * 0.6) - 6],
      ),
    ),
  }),
  // Jewels.
  ({ rx, ry }, time) => ({
    front: [-0.8, -0.42, 0, 0.42, 0.8].flatMap((side, index) => {
      const [x, y] = [side * rx, ry * (0.98 - side * side * 0.45)]
      const size = 6.5 - Math.abs(side) * 2
      const color = ["#4fc3f0", "#f05f8a", "#ffd34f", "#6fe08f", "#b48af5"][
        index
      ]
      const glint = (time * 0.05 + index * 0.7) % 3 < 0.5
      return [
        dab(
          DARK,
          [x - size - 2, y],
          [x, y - size - 2],
          [x + size + 2, y],
          [x, y + size + 3],
        ),
        dab(color, [x - size, y], [x, y - size], [x + size, y], [x, y + size]),
        dab("#ffffffaa", [x - size, y], [x, y - size], [x, y]),
        ...(glint
          ? [
              brush(
                [
                  [x - 9, y - 4],
                  [x, y - 4],
                  [x + 9, y - 4],
                ],
                "#ffffff",
                2,
              ),
              brush(
                [
                  [x, y - 13],
                  [x, y - 4],
                  [x, y + 5],
                ],
                "#ffffff",
                2,
              ),
            ]
          : []),
      ]
    }),
  }),
  // A second head, which has its own opinion.
  ({ rx, ry }, time) => {
    const bite = 5 + Math.sin(time * 0.2) * 4
    const head: Point = [-rx - 24, -ry - 14 + Math.sin(time * 0.07) * 7]
    const neck: Point[] = [
      [-rx * 0.6, 0],
      [-rx - 20, ry * 0.1],
      [-rx - 30, -ry * 0.5],
      head,
    ]
    return {
      behind: [
        ...whole(flesh(line(neck, DARK, 2.4), 9, JADE)),
        ...ball(head, 15, JADE),
        ...whole(jaws([head[0] + 3, head[1] + 5], 11, bite)),
        disc([head[0] + 2, head[1] - 7], 5.5, "#fffdf6"),
        { ...disc([head[0] + 4, head[1] - 7], 2.4, DARK), width: 0 },
      ],
    }
  },
]

/** Antlers, eyes and a crown belong on a head. */
const ON_HEAD = [2, 3, 4]

/** More than so many at a time can't be told apart. */
const MOST = 6
/** How much of a change it takes until what is new is as large as it gets. */
const GROWING = 0.22

const softly = (part: number) => {
  const to = Math.max(0, Math.min(1, part))
  // A little too far at first, and then back.
  return to * (1 + Math.sin(to * Math.PI) * 0.35)
}

/** What it has grown so far, of which there is no end. */
export const mutations = (
  kind: number,
  body: Body,
  grown: number,
  time: number,
  /** If that is somewhere else than its body. */
  head = body,
) => {
  const behind: Stroke[] = []
  const front: Stroke[] = []
  const last = Math.floor(grown)
  for (let form = Math.max(1, last - MOST); form <= last; form += 1) {
    const isOld = form === last - MOST
    // The oldest shrinks away as the newest grows.
    const part = (grown - last) / GROWING
    const size = isOld
      ? 1 - Math.min(1, part)
      : form === last
        ? softly(part)
        : 1
    if (size <= 0.02) continue
    // Each kind has them in another order, and larger every time around.
    const index = (kind * 7 + form * 5) % GROWTHS.length
    const on = ON_HEAD.includes(index) ? head : body
    const round = Math.floor((form - 1) / GROWTHS.length)
    const scale = size * (1 + Math.min(3, round) * 0.18)
    const made = GROWTHS[index](on, time + spread(form) * 100)
    const at: Point = [on.x, on.y]
    behind.push(...place(made.behind ?? [], at, { scale }))
    front.push(...place(made.front ?? [], at, { scale }))
  }
  return { behind, front }
}

const known = new Map<string, string>()

/** The color as far around the rainbow, in degrees. Grays stay as they are. */
const shifted = (color: string, degrees: number): string => {
  const key = `${color} ${degrees}`
  const found = known.get(key)
  if (found) return found
  const [r, g, b] = [1, 3, 5].map(
    (at) => parseInt(color.slice(at, at + 2), 16) / 255,
  )
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)]
  const range = most - least
  let result = color
  if (range > 0.1) {
    const hue =
      most === r
        ? (g - b) / range
        : most === g
          ? (b - r) / range + 2
          : (r - g) / range + 4
    const at = (hue * 60 + degrees + 720) % 360
    const channel = (from: number) => {
      const k = (from + at / 60) % 6
      const value = most - range * Math.max(0, Math.min(k, 4 - k, 1))
      return Math.round(value * 255)
        .toString(16)
        .padStart(2, "0")
    }
    result = `#${channel(5)}${channel(3)}${channel(1)}${color.slice(7)}`
  }
  known.set(key, result)
  return result
}

const DEGREES = 55

/** Another color with each change, once it is finished. */
export const recolored = (
  strokes: readonly Stroke[],
  grown: number,
): readonly Stroke[] => {
  if (grown < 1) return strokes
  const form = Math.floor(grown)
  const part = Math.min(1, (grown - form) / GROWING)
  const degrees = (Math.round((form - 1 + part) * 11) * (DEGREES / 11)) % 360
  if (degrees === 0) return strokes
  return strokes.map((stroke) => ({
    ...stroke,
    color: shifted(stroke.color, degrees),
    fill: stroke.fill && shifted(stroke.fill, degrees),
  }))
}
