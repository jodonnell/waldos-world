/* What Morgan has you shoot with. You wouldn't get it. */
import { tools } from "./abstract.mjs"

const { circle, poly, rect, half, O, K, C, B, Y, R, T, P, V } = tools
const handle = (a, b) =>
  poly("84,96 138,96 122,170 72,164", a) + poly("84,96 111,96 97,167 72,164", b)
const rays = (many, far, wide, colors, turn = 0) =>
  Array.from(
    { length: many },
    (_, i) =>
      `<g transform="rotate(${(i * 360) / many + turn} 120 120)">${poly(`${120 - wide},120 ${120 + wide},120 120,${120 - far * (i % 2 ? 0.75 : 1)}`, colors[i % colors.length])}</g>`,
  ).join("")

export const abstractGuns = {
  gun:
    handle(K, V) +
    rect(20, 48, 120, 60, R) +
    half(80, 78, 30, Y, 90) +
    circle(80, 78, 12, K) +
    rect(140, 40, 74, 76, B) +
    poly("140,40 214,40 140,116", T) +
    rect(214, 58, 82, 40, K) +
    [228, 250, 272].map((x) => rect(x, 58, 10, 40, C)).join("") +
    poly("296,78 354,18 354,138", O) +
    poly("296,78 354,78 354,138", Y) +
    poly("150,40 184,2 214,40", P) +
    circle(184, 26, 8, K),
  soaker:
    handle(Y, O) +
    circle(130, 42, 40, T) +
    half(130, 42, 40, C, -90) +
    circle(130, 42, 14, B) +
    rect(24, 56, 210, 50, B) +
    poly("24,56 100,56 24,106", T) +
    [120, 156, 192].map((x) => circle(x, 82, 13, C)).join("") +
    rect(234, 66, 74, 28, K) +
    half(308, 80, 44, T, 180) +
    rect(308, 36, 14, 88, C),
  bullet:
    poly("6,60 250,30 250,46", Y) +
    poly("40,60 250,48 250,72", K) +
    poly("6,60 250,74 250,92", R) +
    circle(284, 60, 54, O) +
    half(284, 60, 54, B) +
    circle(284, 60, 30, C) +
    half(284, 60, 30, K, 180) +
    rect(150, 6, 26, 26, T, 20) +
    circle(110, 100, 12, V),
  drop:
    [
      [40, 14, C],
      [86, 22, T],
      [146, 30, B],
      [214, 40, T],
    ]
      .map(([x, r, color], i) =>
        half(x, i % 2 ? 48 : 72, r, color, i % 2 ? -90 : 90),
      )
      .join("") +
    circle(292, 60, 52, B) +
    half(292, 60, 52, T, 40) +
    circle(292, 60, 26, C) +
    circle(292, 60, 11, K),
  boom:
    rays(8, 116, 34, [R, K, O, B], 10) +
    rays(8, 84, 24, [Y, T], 32) +
    circle(120, 120, 42, C) +
    half(120, 120, 42, K, 30) +
    circle(120, 120, 16, R),
  // A piece of the dragon's fire.
  puff:
    rays(7, 116, 40, [R, O, R, K, O, Y, R], 8) +
    circle(120, 120, 72, O) +
    half(120, 120, 72, R, 200) +
    circle(120, 120, 46, Y) +
    half(120, 120, 46, C, 40),
}
