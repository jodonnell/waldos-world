/* The world as Morgan draws it: what is left of a thing once it is only shapes. */
import { tools } from "./abstract.mjs"

const {
  circle,
  poly,
  rect,
  half,
  roundEye,
  squareEye,
  teeth,
  O,
  K,
  C,
  B,
  Y,
  R,
  T,
  P,
  V,
} = tools
const ring = (x, y, r, wide, color) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${wide}"/>`
const quarter = (x, y, r, fill, turn) =>
  `<path d="M${x} ${y} V${y - r} A${r} ${r} 0 0 1 ${x + r} ${y}Z" fill="${fill}" transform="rotate(${turn} ${x} ${y})"/>`

const trunk =
  rect(300, 190, 22, 250, K) +
  rect(322, 190, 20, 250, O) +
  rect(246, 254, 90, 12, K, 32) +
  rect(314, 226, 100, 12, K, -30)
const trees = [
  // Circles in circles.
  trunk +
    [
      [200, 200, 92, T, B, Y],
      [440, 180, 104, B, T, R],
      [316, 112, 108, Y, O, K],
      [250, 60, 42, R, C, B],
      [404, 76, 36, P, V, C],
    ]
      .map(
        ([x, y, r, a, b, c]) =>
          circle(x, y, r, a) +
          half(x, y, r, b, x % 360) +
          circle(x, y, r * 0.52, C) +
          half(x, y, r * 0.52, c, 90) +
          circle(x, y, r * 0.18, K),
      )
      .join(""),
  // Triangles on triangles.
  rect(304, 340, 34, 100, K) +
    rect(321, 340, 17, 100, Y) +
    [
      [330, 190, T, B],
      [230, 158, O, R],
      [130, 128, Y, T],
      [40, 96, P, K],
    ]
      .map(
        ([y, w, a, b]) =>
          poly(`320,${y - 24} ${320 - w},${y + 74} 320,${y + 74}`, a) +
          poly(`320,${y - 24} ${320 + w},${y + 74} 320,${y + 74}`, b) +
          rect(320 - w * 0.7, y + 56, w * 1.4, 8, C),
      )
      .join("") +
    circle(320, 20, 15, R),
  // A few tiles.
  trunk +
    Array.from({ length: 24 }, (_, i) => {
      const [x, y] = [124 + (i % 6) * 66, 26 + Math.floor(i / 6) * 66]
      if ([0, 5, 18].includes(i)) return ""
      const [a, b] = [
        [T, B],
        [Y, O],
        [B, C],
        [O, K],
        [T, Y],
        [C, R],
        [V, P],
      ][(i * 5) % 7]
      return (
        rect(x, y, 66, 66, a) +
        quarter(
          i % 2 ? x : x + 66,
          i % 2 ? y + 66 : y,
          66,
          b,
          i % 2 ? 0 : 180,
        ) +
        (i % 4 === 0 ? circle(x + 33, y + 33, 11, K) : "")
      )
    }).join(""),
]

export const abstractWorld = {
  birds:
    poly("16,70 74,96 104,60", K) +
    poly("104,60 128,112 206,52", B) +
    poly("74,96 128,112 104,60", O) +
    circle(118, 82, 6, C) +
    poly("116,170 152,184 170,164", R) +
    poly("170,164 186,194 230,160", K),
  spiral: [
    [104, K],
    [88, Y],
    [72, B],
    [54, C],
    [38, R],
    [20, K],
  ]
    .map(
      ([r, c], i) =>
        half(120, 120, r, c, i * 60) +
        half(120, 120, r, [P, O, T, K, C, Y][i], i * 60 + 180),
    )
    .join(""),
  star:
    poly("120,14 150,120 90,120", O) +
    poly("226,100 140,150 118,92", B) +
    poly("186,220 96,150 150,116", R) +
    poly("54,220 94,116 146,150", K) +
    poly("14,100 122,92 100,150", T) +
    circle(120, 124, 32, Y) +
    circle(120, 124, 12, K),
  rocket:
    poly("120,8 162,74 78,74", R) +
    poly("120,8 162,74 120,74", K) +
    rect(78, 74, 84, 104, C) +
    rect(120, 74, 42, 104, B) +
    circle(120, 118, 26, Y) +
    half(120, 118, 26, O) +
    circle(120, 118, 9, K) +
    poly("78,128 78,184 34,196", T) +
    poly("162,128 162,184 206,196", R) +
    poly("84,184 104,184 94,226", Y) +
    poly("108,184 132,184 120,238", O) +
    poly("136,184 156,184 146,226", Y),
  fish:
    poly("166,120 230,64 230,176", K) +
    poly("186,120 230,90 230,150", Y) +
    `<path d="M14 120 A92 92 0 0 1 180 120Z" fill="${O}"/><path d="M14 120 A92 92 0 0 0 180 120Z" fill="${B}"/>` +
    quarter(96, 120, 60, T, 0) +
    poly("82,66 130,24 134,72", R) +
    rect(124, 120, 9, 54, C) +
    rect(142, 120, 9, 42, C) +
    roundEye(58, 104, 20, R),
  box:
    poly("120,20 214,70 120,122 26,70", Y) +
    poly("26,70 120,122 120,226 26,174", R) +
    poly("214,70 120,122 120,226 214,174", B) +
    poly("120,44 168,70 120,96 72,70", K) +
    circle(74, 148, 22, C) +
    half(74, 148, 22, K, 30) +
    poly("138,136 196,106 196,160", O),
  bolt:
    poly("150,8 46,128 118,128", Y) +
    poly("196,96 72,236 124,96", O) +
    poly("118,128 124,96 150,96 142,128", K) +
    rect(28, 58, 50, 9, B, -48) +
    rect(168, 176, 50, 9, R, -48),
  skull:
    circle(120, 98, 84, C) +
    half(120, 98, 84, P) +
    rect(72, 160, 96, 56, C) +
    rect(120, 160, 48, 56, P) +
    circle(86, 100, 25, K) +
    rect(132, 78, 46, 46, K, 10) +
    circle(86, 100, 9, O) +
    rect(148, 94, 14, 14, T, 10) +
    poly("120,124 106,152 134,152", R) +
    [84, 104, 124, 144].map((x) => rect(x, 180, 9, 36, K)).join("") +
    rect(72, 168, 96, 8, K),
  saucer:
    poly("84,132 156,132 210,236 30,236", Y).replace("/>", ' opacity=".8"/>') +
    poly("120,132 156,132 210,236 120,236", O).replace(
      "/>",
      ' opacity=".8"/>',
    ) +
    half(120, 98, 56, T, -90) +
    `<path d="M120 42 A56 56 0 0 1 176 98 H120Z" fill="${B}"/>` +
    poly("8,112 60,88 180,88 232,112 180,140 60,140", K) +
    [60, 100, 140, 180]
      .map((x, i) =>
        i % 2 ? circle(x, 114, 11, R) : rect(x - 10, 104, 20, 20, C),
      )
      .join(""),
  house:
    rect(42, 110, 78, 116, Y) +
    rect(120, 110, 78, 116, C) +
    poly("120,16 120,114 18,114", R) +
    poly("120,16 222,114 120,114", K) +
    rect(166, 34, 22, 50, O) +
    rect(64, 136, 36, 36, B, 6) +
    rect(80, 136, 4, 36, C, 6) +
    `<path d="M142 226 V182 a20 20 0 0 1 40 0 V226Z" fill="${T}"/>` +
    circle(120, 76, 14, C) +
    half(120, 76, 14, O),
  flower:
    rect(114, 110, 12, 116, K) +
    quarter(126, 214, 56, T, 0) +
    quarter(114, 196, 42, B, -90) +
    [O, R, Y, P, V, O, B]
      .map((c, i) =>
        half(
          120 + Math.cos(i * 0.9) * 44,
          76 + Math.sin(i * 0.9) * 44,
          30,
          c,
          i * 51,
        ),
      )
      .join("") +
    circle(120, 76, 27, K) +
    circle(120, 76, 14, C),
  mountains:
    circle(186, 66, 36, O) +
    half(186, 66, 36, Y, 90) +
    poly("104,226 172,104 238,226", K) +
    poly("172,104 238,226 172,226", T) +
    poly("2,226 88,36 88,226", B) +
    poly("88,36 174,226 88,226", R) +
    poly("88,36 58,102 88,102", C) +
    poly("88,36 118,102 88,102", P) +
    [0, 1, 2, 3].map((i) => rect(88, 128 + i * 24, 42 + i * 11, 7, C)).join(""),
  somebody:
    rect(98, 176, 14, 50, K) +
    rect(130, 176, 14, 50, B) +
    poly("84,96 156,96 120,186", R) +
    poly("120,96 156,96 120,186", O) +
    rect(142, 78, 62, 11, K, -44) +
    circle(200, 56, 13, Y) +
    rect(50, 126, 50, 11, K, -36) +
    circle(54, 144, 12, T) +
    circle(120, 62, 40, C) +
    half(120, 62, 40, P) +
    rect(90, 54, 22, 9, K) +
    circle(138, 58, 8, K) +
    half(120, 76, 13, K, 90) +
    poly("76,40 164,40 120,4", B),
  cactus:
    `<path d="M82 226 V62 a38 38 0 0 1 38 -38 V226Z" fill="${T}"/><path d="M158 226 V62 a38 38 0 0 0 -38 -38 V226Z" fill="${B}"/>` +
    rect(40, 144, 46, 24, K) +
    rect(26, 90, 26, 78, Y) +
    rect(156, 118, 40, 24, O) +
    rect(184, 58, 26, 84, R) +
    [60, 92, 124, 156, 188]
      .map((y, i) =>
        poly(
          `${96 + (i % 2) * 30},${y} ${116 + (i % 2) * 30},${y} ${106 + (i % 2) * 30},${y + 18}`,
          C,
        ),
      )
      .join("") +
    circle(120, 20, 15, P),
  snail:
    poly("8,226 40,148 70,226", O) +
    rect(40, 200, 188, 26, K) +
    rect(24, 104, 7, 60, K, -12) +
    rect(50, 104, 7, 60, K, 12) +
    circle(22, 104, 10, R) +
    circle(60, 104, 10, B) +
    [
      [68, T],
      [52, Y],
      [36, R],
      [20, C],
    ]
      .map(
        ([r, c], i) =>
          circle(150, 136, r, c) + half(150, 136, r, [B, K, P, O][i], i * 70),
      )
      .join("") +
    circle(38, 190, 7, C),
  grass:
    poly("20,226 50,226 8,110", T) +
    poly("52,226 84,226 74,30", K) +
    poly("88,226 120,226 142,76", Y) +
    poly("124,226 156,226 166,130", B) +
    poly("160,226 196,226 230,96", O) +
    circle(74, 30, 13, R),
  cloud:
    half(92, 128, 62, B, -90) +
    half(178, 128, 96, C, -90) +
    `<path d="M178 32 A96 96 0 0 1 274 128 H178Z" fill="${P}"/>` +
    half(270, 128, 56, T, -90) +
    rect(30, 128, 296, 22, K) +
    [70, 120, 170, 220, 270]
      .map((x, i) => rect(x, 160, 8, 26 + (i % 3) * 12, i % 2 ? B : O, 14))
      .join("") +
    circle(178, 90, 17, Y),
  sun:
    Array.from(
      { length: 16 },
      (_, i) =>
        `<g transform="rotate(${i * 22.5} 180 180)">${i % 2 ? rect(175, 14, 10, 62, K) : poly("160,78 200,78 180,4", [O, Y, R, T][(i / 2) % 4])}</g>`,
    ).join("") +
    circle(180, 180, 98, Y) +
    half(180, 180, 98, O, 24) +
    ring(180, 180, 74, 8, C) +
    roundEye(148, 166, 27, B) +
    squareEye(216, 164, 22, 8, R) +
    teeth(140, 208, 84, 5),
  rock:
    poly("4,16 120,8 150,84 60,76", B) +
    poly("120,8 250,10 220,112 150,84", K) +
    poly("250,10 356,18 330,72 232,76", O) +
    rect(4, 8, 352, 11, C) +
    circle(186, 52, 17, Y) +
    half(186, 52, 17, R) +
    poly("50,30 96,30 72,62", P),
  ball:
    poly("8,64 110,40 96,104", O) +
    poly("4,122 96,96 96,148", Y) +
    poly("8,182 96,140 110,202", B) +
    circle(148, 122, 76, R) +
    half(148, 122, 76, O, 20) +
    circle(148, 122, 46, Y) +
    half(148, 122, 46, K, 200) +
    circle(148, 122, 16, C),
  spiky:
    Array.from(
      { length: 12 },
      (_, i) =>
        `<g transform="rotate(${i * 30} 120 120)">${poly("102,66 138,66 120,4", [K, V, R][i % 3])}</g>`,
    ).join("") +
    circle(120, 120, 64, V) +
    half(120, 120, 64, P, 40) +
    roundEye(120, 120, 32, Y),
  fire:
    poly("18,226 92,226 44,92", R) +
    poly("66,226 168,226 122,12", O) +
    poly("144,226 222,226 192,84", Y) +
    poly("88,226 150,226 120,100", C) +
    half(120, 226, 38, K, -90) +
    circle(120, 210, 11, O),
  tree0: trees[0],
  tree1: trees[1],
  tree2: trees[2],
}
