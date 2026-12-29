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
  boom:
    rays(8, 116, 34, [R, K, O, B], 10) +
    rays(8, 84, 24, [Y, T], 32) +
    circle(120, 120, 42, C) +
    half(120, 120, 42, K, 30) +
    circle(120, 120, 16, R),
  // A piece of fire.
  puff:
    rays(7, 116, 40, [R, O, R, K, O, Y, R], 8) +
    circle(120, 120, 72, O) +
    half(120, 120, 72, R, 200) +
    circle(120, 120, 46, Y) +
    half(120, 120, 46, C, 40),
}
