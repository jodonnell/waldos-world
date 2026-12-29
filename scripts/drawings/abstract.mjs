/* As Morgan draws them: circles, triangles and blocks, a few flat colors. */
const O = "#f26419"
const K = "#14110f"
const C = "#f3e9d2"
const B = "#1d4e89"
const Y = "#f6ae2d"
const R = "#c1121f"
const T = "#2a9d8f"
const P = "#e8b4bc"
const V = "#6d3b8f"

const circle = (x, y, r, fill) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const poly = (points, fill) => `<polygon points="${points}" fill="${fill}"/>`
const rect = (x, y, w, h, fill, turn = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"/>`
/** Half of a circle, to the side that it is turned to. */
const half = (x, y, r, fill, turn = 0) =>
  `<path d="M${x} ${y - r} A${r} ${r} 0 0 1 ${x} ${y + r}Z" fill="${fill}" transform="rotate(${turn} ${x} ${y})"/>`
const roundEye = (x, y, r, color = T) =>
  circle(x, y, r, C) +
  circle(x, y, r * 0.66, color) +
  circle(x, y, r * 0.33, K) +
  circle(x + r * 0.15, y - r * 0.15, r * 0.12, C)
const squareEye = (x, y, r, turn = 8, color = B) =>
  rect(x - r, y - r, r * 2, r * 2, C, turn) +
  half(x, y, r * 0.75, color, 90) +
  rect(x - r * 0.25, y - r * 0.1, r * 0.5, r * 0.5, K, turn)
const teeth = (x, y, w, many, color = C) =>
  rect(x, y, w, w / many + 6, K) +
  Array.from({ length: many }, (_, i) =>
    i % 2
      ? poly(
          `${x + (w * i) / many},${y + w / many + 6} ${x + (w * (i + 1)) / many},${y + w / many + 6} ${x + (w * (i + 0.5)) / many},${y + 4}`,
          color,
        )
      : poly(
          `${x + (w * i) / many},${y} ${x + (w * (i + 1)) / many},${y} ${x + (w * (i + 0.5)) / many},${y + w / many + 2}`,
          color,
        ),
  ).join("")

const zigzag = (x, c) =>
  `<path d="M${x} 368 l-18 12 l36 12 l-36 12 l36 12 l-18 10" fill="none" stroke="${K}" stroke-width="9"/><path d="M${x - 26} 440 a26 20 0 0 1 52 0Z" fill="${c}"/>`
const hopper = {
  legBack: zigzag(205, Y),
  legFront: zigzag(275, B),
  armBack:
    rect(84, 282, 76, 13, K, 8) +
    circle(80, 282, 22, T) +
    half(80, 282, 22, Y, 180),
  armFront:
    rect(320, 282, 76, 13, K, -8) +
    circle(400, 282, 22, B) +
    half(400, 282, 22, P),
  body: `${poly("150,226 170,120 206,206", K)}${poly("196,204 238,84 268,200", O)}${poly("262,204 316,110 326,224", B)}${circle(240, 290, 98, R)}${half(240, 290, 98, O)}<path d="M142 290 A98 98 0 0 0 240 388 L240 290Z" fill="${K}"/>${poly("240,290 338,290 240,388", Y)}${roundEye(202, 264, 34)}${squareEye(286, 262, 28)}${teeth(192, 316, 110, 6)}${rect(170, 216, 66, 12, K, 18)}${rect(256, 214, 66, 12, K, -16)}`,
}

const stilt = (x, c) =>
  poly(`${x - 12},380 ${x + 12},380 ${x},428`, c) +
  `<path d="M${x - 22} 440 a24 18 0 0 1 48 0Z" fill="${K}"/>`
const thrower = {
  legBack: stilt(215, B),
  legFront: stilt(265, O),
  armBack: rect(122, 296, 74, 14, K, -36) + circle(130, 326, 19, O),
  armFront:
    rect(284, 262, 84, 14, K, -30) +
    circle(368, 240, 26, Y) +
    half(368, 240, 26, R, -30) +
    circle(368, 240, 9, K),
  body: `<ellipse cx="240" cy="294" rx="76" ry="108" fill="${V}"/><path d="M240 186 A76 108 0 0 1 240 402Z" fill="${P}"/>${rect(170, 338, 140, 13, K, -5)}${rect(174, 360, 132, 9, K, -5)}${half(240, 318, 28, T, 90)}${poly("138,206 344,192 262,44", B)}${poly("240,199 344,192 262,44", T)}${circle(262, 44, 24, Y)}${half(262, 44, 24, O, 200)}${rect(132, 192, 220, 17, K, -4)}${circle(214, 150, 14, C)}${rect(250, 112, 26, 26, C, 20)}${squareEye(210, 246, 25, -8, O)}${roundEye(274, 242, 28, R)}${teeth(206, 284, 76, 5)}${rect(180, 212, 58, 10, K, 16)}${rect(250, 208, 58, 10, K, -14)}`,
}

const strong = {
  legBack:
    rect(176, 364, 46, 62, B) +
    `<path d="M164 440 a34 26 0 0 1 68 0Z" fill="${K}"/>`,
  legFront:
    rect(258, 364, 46, 62, O) +
    `<path d="M248 440 a34 26 0 0 1 68 0Z" fill="${K}"/>`,
  armBack:
    circle(84, 230, 52, T) +
    half(84, 230, 52, B, 180) +
    rect(40, 118, 36, 104, Y, 6) +
    rect(20, 62, 76, 72, R, -8) +
    rect(30, 78, 9, 40, K, -8) +
    rect(50, 76, 9, 40, K, -8) +
    rect(70, 74, 9, 40, K, -8),
  armFront:
    circle(396, 230, 52, T) +
    half(396, 230, 52, O) +
    rect(404, 118, 36, 104, K, -6) +
    circle(422, 98, 42, Y) +
    half(422, 98, 42, R, 90) +
    rect(400, 74, 8, 30, K) +
    rect(418, 72, 8, 30, K) +
    rect(436, 74, 8, 30, K),
  body: `${poly("88,180 392,180 330,392 150,392", T)}${poly("240,180 392,180 330,392 240,392", "#3fb59f")}${half(172, 232, 54, C, 90)}${half(304, 232, 54, Y, 90)}${rect(172, 300, 60, 26, B)}${rect(248, 300, 60, 26, R)}${rect(178, 334, 54, 24, K)}${rect(248, 334, 54, 24, O)}${rect(146, 372, 188, 20, K)}${circle(240, 382, 20, Y)}`,
  head: `${rect(170, 60, 146, 146, B, 5)}${poly("170,60 316,60 316,130", O)}${poly("150,72 190,16 214,70", K)}${poly("256,66 300,8 330,72", R)}${roundEye(206, 118, 32, R)}${squareEye(284, 116, 27, -6)}${teeth(186, 158, 116, 7)}${rect(168, 72, 72, 13, K, 20)}${rect(250, 74, 72, 13, K, -18)}`,
}

const fan = (colors) =>
  colors
    .map(
      (c, i) =>
        `<path d="M228 352 L${92 + i * 6} ${246 + i * 40} L${84 + i * 8} ${282 + i * 36}Z" fill="${c}"/>`,
    )
    .join("") + circle(228, 350, 18, K)
const bird = {
  wingFar: `<g transform="translate(24 -18)">${fan([K, T, K, P])}</g>`,
  wingNear: fan([O, Y, R, C]),
  body: `${poly("170,366 70,316 96,366", R)}${poly("170,370 60,372 96,416", K)}${rect(216, 412, 8, 28, K)}${rect(252, 412, 8, 28, K)}${rect(208, 433, 26, 8, O)}${rect(246, 433, 26, 8, O)}<path d="M146 352 A102 76 0 0 1 350 352Z" fill="${B}"/><path d="M146 352 A102 72 0 0 0 350 352Z" fill="${T}"/><path d="M248 352 L350 352 A102 72 0 0 1 248 424Z" fill="${Y}"/>${poly("342,312 428,340 342,350", O)}${poly("342,350 412,352 342,378", K)}${poly("236,284 252,216 272,280", K)}${poly("268,280 296,226 304,290", R)}${roundEye(284, 326, 31, O)}${circle(190, 372, 12, C)}${circle(222, 388, 9, C)}${rect(254, 290, 70, 10, K, 16)}`,
}

const sail = (colors) =>
  colors
    .map((c, i) => {
      const [a, b] = [-172 + i * 24, -148 + i * 24].map(
        (v) => (v * Math.PI) / 180,
      )
      const r = 200 - (i % 2) * 34
      return `<path d="M302 214 L${302 + Math.cos(a) * r} ${214 + Math.sin(a) * r} A${r} ${r} 0 0 1 ${302 + Math.cos(b) * r} ${214 + Math.sin(b) * r}Z" fill="${c}"/>`
    })
    .join("") + circle(302, 214, 20, C)
const pillar = (x, c, d) =>
  rect(x - 24, 334, 48, 84, c) +
  poly(`${x - 24},334 ${x + 24},334 ${x - 24},418`, d) +
  poly(`${x - 32},434 ${x - 10},408 ${x + 12},434`, K) +
  poly(`${x + 2},434 ${x + 24},408 ${x + 46},434`, K)
const dragon = {
  wingFar: sail([K, P, B, C]),
  wingNear: sail([R, Y, O, K]),
  tail: `<g fill="none" stroke-width="34"><path d="M170 290 A74 74 0 0 1 84 216" stroke="${T}"/><path d="M84 218 A62 62 0 0 1 134 150" stroke="${K}"/></g>${poly("120,170 82,84 176,122", O)}`,
  legBack: pillar(215, B, T),
  legFront: pillar(425, O, R),
  fire: [0, 1, 2, 3, 4]
    .map(
      (i) =>
        poly(
          `${148 + i * 52},214 ${204 + i * 52},214 ${170 + i * 54},${[110, 50, 88, 40, 104][i]}`,
          [R, O, Y, R, O][i],
        ) +
        poly(
          `${162 + i * 52},214 ${192 + i * 52},214 ${174 + i * 53},${[160, 120, 150, 116, 158][i]}`,
          [Y, C, R, Y, C][i],
        ),
    )
    .join(""),
  body: `<path d="M124 282 A196 118 0 0 1 516 282Z" fill="${T}"/><path d="M124 280 A196 92 0 0 0 516 280Z" fill="${Y}"/><path d="M320 280 H516 A196 92 0 0 1 320 372Z" fill="${O}"/>${rect(228, 186, 86, 86, B, 14)}${circle(404, 236, 44, R)}${half(404, 236, 44, P)}${[0, 1, 2, 3, 4, 5, 6].map((i) => rect(172 + i * 44, 292, i % 3 ? 10 : 20, 70 - Math.abs(i - 3) * 9, K)).join("")}${half(178, 256, 26, K, -90)}`,
  head: `${poly("478,120 502,16 548,108", K)}${poly("552,104 606,14 616,118", Y)}${circle(556, 190, 92, T)}${half(556, 190, 92, B, 180)}${poly("560,150 700,186 560,220", O)}${poly("560,222 684,214 574,276", R)}${[0, 1, 2, 3].map((i) => poly(`${584 + i * 26},${219} ${606 + i * 24},${218} ${596 + i * 25},${242 - i * 3}`, C)).join("")}${squareEye(520, 164, 32, 10, R)}${roundEye(596, 158, 27, O)}${circle(676, 184, 7, K)}${rect(476, 116, 80, 13, K, 18)}${rect(562, 116, 66, 13, K, -20)}`,
}

export const tools = {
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
}
export const abstract = {
  defs: "",
  creatures: { hopper, thrower, strong, bird, dragon },
}
