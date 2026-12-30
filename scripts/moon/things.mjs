/* What there is on the moon, as shapes that are first drawn and then colored in. The later ones are in front. */
import { curve } from "../../src/draw/paint/brush.ts"

const range = (n) => Array.from({ length: n }, (_, i) => i)
export const round = (x, y, a, b = a, from = 0, to = Math.PI * 2, n = 28) =>
  range(n + 1).map((i) => {
    const t = from + ((to - from) * i) / n
    return [x + Math.cos(t) * a, y + Math.sin(t) * b]
  })
export const box = (l, t, r, b) => [
  [l, t],
  [r, t],
  [r, b],
  [l, b],
]
export const part = (color, shape, more = {}) => ({ shape, color, ...more })
export const GOLD = "#e9b84a"
export const LIGHT = "#ffd97a"
const CREAM = "#e8dcc4",
  ROSE = "#c9828a",
  BLUE = "#6d7fb3",
  RED = "#c8453a"
const dome = (x, y, r, color) => [
  part(color, [
    ...round(x, y, r, r * 1.05, Math.PI, Math.PI * 1.36, 9),
    [x - r * 0.1, y - r * 1.25],
    [x, y - r * 1.75],
    [x + r * 0.1, y - r * 1.25],
    ...round(x, y, r, r * 1.05, Math.PI * 1.64, Math.PI * 2, 9),
  ]),
  part(GOLD, round(x, y - r * 1.85, 5, 5, 0, Math.PI * 2, 9), { plain: true }),
]
const lamp = (x, y, w, h) =>
  part(
    LIGHT,
    [
      [x - w, y],
      [x - w, y - h],
      ...round(x, y - h, w, w * 1.2, Math.PI, Math.PI * 2, 8),
      [x + w, y],
    ],
    { plain: true, wide: 2.6 },
  )
export const tower = (x, w, high, color, top, r = w * 1.12) => [
  part(color, [
    [x - w, 4],
    [x - w * 0.9, -high],
    [x + w * 0.9, -high],
    [x + w, 4],
  ]),
  part(GOLD, box(x - w * 1.12, -high - 8, x + w * 1.12, -high + 4), {
    plain: true,
  }),
  ...dome(x, -high - 8, r, top),
  ...range(Math.floor(high / 62)).map((i) =>
    lamp(x, -high + 52 + i * 62, Math.min(9, w * 0.32), 18),
  ),
]
/** All of it but its towers. */
export const base = [
  part("#d9c9ac", box(-232, -70, 232, 4)),
  part(GOLD, box(-240, -80, 240, -68), { plain: true }),
  ...[-200, -158, -116, 116, 158, 200].map((x) => lamp(x, -18, 10, 22)),
  part(CREAM, [
    [-76, -78],
    [0, -124],
    [76, -78],
  ]),
  ...[-60, -34, 34, 60].map((x) =>
    part("#f7efdc", box(x - 7, -78, x + 7, 4), { wide: 3 }),
  ),
  part("#7a3d3a", [
    [-20, 4],
    [-20, -40],
    ...round(0, -40, 20, 20, Math.PI, Math.PI * 2, 10),
    [20, 4],
  ]),
]
/** Each with where it stands on the house: those at the sides, its two fists, and its face. */
export const TOWERS = {
  sideLeft: [-196, 25, 150, CREAM, BLUE],
  sideRight: [196, 25, 178, CREAM, ROSE],
  fistLeft: [-104, 34, 226, CREAM, ROSE],
  fistRight: [112, 32, 198, CREAM, BLUE],
  keep: [0, 54, 244, "#f0e6d0", GOLD],
}
const mansion = [
  ...Object.values(TOWERS).flatMap((all) => tower(...all)),
  ...base,
]
const rocket = [
  part(RED, [
    [-40, -120],
    [-92, -40],
    [-88, 4],
    [-66, -22],
    [-34, -52],
  ]),
  part(RED, [
    [40, -120],
    [92, -40],
    [88, 4],
    [66, -22],
    [34, -52],
  ]),
  part("#77707e", [
    [-24, -50],
    [24, -50],
    [34, -14],
    [-34, -14],
  ]),
  part(
    CREAM,
    curve(
      [
        [-30, -48],
        [-52, -130],
        [-50, -220],
        [-34, -290],
        [0, -352],
        [34, -290],
        [50, -220],
        [52, -130],
        [30, -48],
      ],
      7,
    ),
  ),
  part(RED, [
    ...curve(
      [
        [-36, -286],
        [-20, -322],
        [0, -352],
        [20, -322],
        [36, -286],
      ],
      6,
    ),
  ]),
  part(GOLD, box(-51, -196, 51, -182), { plain: true }),
  part(GOLD, round(0, -240, 27), { plain: true }),
  part("#86b8cf", round(0, -240, 18)),
  part("#86b8cf", round(0, -150, 13)),
  part(RED, [
    [-8, -110],
    [8, -110],
    [8, -8],
    [-8, -8],
  ]),
]
const pits = (list) =>
  list.map(([x, y, r]) =>
    part("#6d668a", round(x, y, r, r * 0.72, 0, Math.PI * 2, 14), {
      wide: 2.4,
    }),
  )
const arch = [
  part(
    "#a59cba",
    curve(
      [
        [-196, 6],
        [-186, -90],
        [-150, -196],
        [-74, -272],
        [30, -286],
        [120, -238],
        [172, -140],
        [196, -40],
        [204, 6],
        [120, 6],
        [112, -70],
        [76, -140],
        [16, -176],
        [-46, -160],
        [-88, -92],
        [-96, 6],
      ],
      7,
    ),
  ),
  ...pits([
    [-140, -110, 19],
    [-98, -202, 25],
    [10, -236, 20],
    [96, -190, 26],
    [152, -90, 21],
    [-150, -40, 12],
    [160, -26, 11],
    [52, -210, 9],
  ]),
]
const spires = [
  part(
    "#8d86ab",
    curve(
      [
        [-150, 6],
        [-122, -90],
        [-128, -190],
        [-104, -246],
        [-82, -180],
        [-62, -80],
        [-44, 6],
      ],
      7,
    ),
  ),
  part(
    "#a59cba",
    curve(
      [
        [-70, 6],
        [-44, -120],
        [-52, -260],
        [-14, -372],
        [18, -300],
        [22, -170],
        [62, 6],
      ],
      7,
    ),
  ),
  part(
    "#988fb0",
    curve(
      [
        [34, 6],
        [66, -80],
        [74, -150],
        [98, -206],
        [122, -130],
        [150, 6],
      ],
      7,
    ),
  ),
  ...pits([
    [-6, -190, 17],
    [-24, -96, 24],
    [-100, -100, 14],
    [96, -66, 16],
    [-14, -282, 11],
  ]),
]

/* His dad's things, which nobody has nailed down. */
const toilet = [
  part(GOLD, [
    [-52, -150],
    [30, -150],
    [24, -62],
    [-46, -62],
  ]),
  part("#f3d27a", box(-60, -166, 38, -148)),
  part(
    GOLD,
    curve(
      [
        [-46, -70],
        [70, -70],
        [74, -44],
        [40, -14],
        [30, 4],
        [-34, 4],
        [-30, -30],
      ],
      5,
    ),
  ),
  part("#f7e2a4", round(18, -72, 66, 13)),
  part("#6d5a8f", round(18, -72, 48, 7), { plain: true }),
  part(CREAM, round(-34, -132, 8, 6), { plain: true }),
]
const sofa = [
  part(
    "#a83e5c",
    curve(
      [
        [-120, -60],
        [-122, -128],
        [-70, -148],
        [0, -136],
        [70, -148],
        [122, -128],
        [120, -60],
      ],
      6,
    ),
  ),
  part(
    "#c9556f",
    curve(
      [
        [-104, -74],
        [0, -84],
        [104, -74],
        [104, -34],
        [-104, -34],
      ],
      5,
    ),
  ),
  part("#a83e5c", round(-124, -62, 26, 34)),
  part("#a83e5c", round(124, -62, 26, 34)),
  part("#8f3350", box(-126, -40, 126, -16)),
  ...[-104, 104].map((x) =>
    part(GOLD, box(x - 8, -16, x + 8, 4), { plain: true }),
  ),
  ...[-60, 0, 60].map((x) =>
    part(GOLD, round(x, -112, 5), { plain: true, wide: 2.4 }),
  ),
]
const piano = [
  part(
    "#3f3a63",
    curve(
      [
        [-120, -86],
        [-116, -120],
        [-20, -150],
        [70, -196],
        [124, -170],
        [118, -86],
      ],
      5,
    ),
  ),
  part("#5a5488", box(-128, -90, 124, -58)),
  part("#f7efdc", box(-130, -74, -20, -60), { wide: 3 }),
  ...range(8).map((i) =>
    part("#2a2540", box(-126 + i * 13, -74, -120 + i * 13, -66), {
      plain: true,
      wide: 1,
    }),
  ),
  ...[-104, 6, 100].map((x) =>
    part("#3f3a63", [
      [x - 9, -58],
      [x + 9, -58],
      [x + 4, 4],
      [x - 4, 4],
    ]),
  ),
]
const painting = [
  part(GOLD, box(-84, -140, 84, -4)),
  part("#8fb4c9", box(-66, -122, 66, -22)),
  part(
    "#7fa06a",
    curve(
      [
        [-66, -22],
        [-66, -58],
        [-20, -74],
        [20, -52],
        [66, -66],
        [66, -22],
      ],
      5,
    ),
  ),
  part("#c9453a", [
    [-6, -52],
    [10, -100],
    [26, -52],
  ]),
]
const rubble = (list) => [
  part("#8d86ab", curve(list, 6)),
  ...pits([
    [-16, -40, 13],
    [18, -58, 9],
    [14, -24, 11],
  ]),
]
/* What one can stand on: each is flat on top. */
const STONE = "#a59cba",
  EDGE = "#c9c0dc"
const slab = [
  part(
    STONE,
    curve(
      [
        [-104, -84],
        [104, -84],
        [112, -66],
        [84, -40],
        [52, -30],
        [26, 0],
        [-8, -22],
        [-46, -10],
        [-80, -44],
        [-112, -62],
        [-104, -84],
      ],
      5,
    ),
  ),
  part(EDGE, box(-110, -92, 110, -78), { wide: 3.4 }),
  ...pits([
    [-56, -56, 13],
    [6, -44, 11],
    [58, -58, 10],
  ]),
]
const standing = (half, high, dents) => [
  part(
    STONE,
    curve(
      [
        [-half - 22, 6],
        [-half + 2, -high * 0.35],
        [-half + 6, -high * 0.75],
        [-half - 4, -high],
        [half + 4, -high],
        [half - 6, -high * 0.7],
        [half - 1, -high * 0.3],
        [half + 24, 6],
      ],
      6,
    ),
  ),
  part(EDGE, box(-half - 8, -high - 6, half + 8, -high + 9), { wide: 3.4 }),
  ...pits(dents),
]
const stump = standing(74, 120, [
  [-34, -70, 17],
  [24, -84, 11],
  [34, -34, 18],
  [-26, -24, 10],
])
const pillar = standing(84, 260, [
  [-36, -206, 20],
  [30, -166, 25],
  [-34, -112, 16],
  [40, -78, 13],
  [-20, -44, 22],
  [38, -222, 10],
])
const bed = [
  part(
    GOLD,
    curve(
      [
        [-142, -30],
        [-146, -170],
        [-128, -190],
        [-106, -172],
        [-104, -30],
      ],
      5,
    ),
  ),
  part(GOLD, round(-126, -196, 11), { plain: true }),
  part("#f7efdc", box(-116, -88, 132, -46)),
  part(
    BLUE,
    curve(
      [
        [-36, -98],
        [60, -104],
        [134, -96],
        [142, -40],
        [120, -26],
        [40, -34],
        [-40, -28],
      ],
      5,
    ),
  ),
  part(ROSE, box(-112, -44, 136, -22)),
  part(
    "#f7efdc",
    curve(
      [
        [-104, -92],
        [-96, -122],
        [-50, -120],
        [-42, -94],
        [-104, -92],
      ],
      5,
    ),
  ),
  ...[
    [6, -72],
    [58, -78],
    [104, -66],
    [34, -50],
    [84, -46],
  ].map(([x, y]) =>
    part(LIGHT, round(x, y, 6, 6, 0, Math.PI * 2, 5), {
      plain: true,
      wide: 2,
    }),
  ),
  part(GOLD, box(128, -112, 144, 4), { plain: true }),
  part(GOLD, box(-140, -30, -122, 4), { plain: true }),
]
const meteor0 = rubble([
  [-44, -30],
  [-36, -66],
  [-6, -84],
  [30, -78],
  [46, -46],
  [36, -12],
  [4, 2],
  [-30, -4],
  [-44, -30],
])
const meteor1 = rubble([
  [-48, -44],
  [-26, -76],
  [8, -80],
  [40, -62],
  [42, -28],
  [16, -2],
  [-18, 0],
  [-42, -18],
  [-48, -44],
])

export const THINGS = {
  rocket,
  mansion,
  arch,
  spires,
  toilet,
  sofa,
  piano,
  painting,
  meteor0,
  meteor1,
  slab,
  stump,
  pillar,
  bed,
}
/** How large the paper is for each, and where on it its foot stands. */
export const sizeOf = (name) =>
  ["rocket", "mansion", "arch", "spires", "pillar"].includes(name)
    ? { width: 600, height: 470, at: [300, 440] }
    : { width: 330, height: 240, at: [165, 216] }
