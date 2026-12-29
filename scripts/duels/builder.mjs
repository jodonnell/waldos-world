/* The pieces of Morgan's tiger that builds itself up wrong. Its plain shapes are cut in the game. */
import { flat } from "../tigers/flat.mjs"

const RED = "#c1121f"
const YELLOW = "#f9b233"
const TEAL = "#2a9d8f"
const BLUE = "#1d4e89"
const BLACK = "#14110f"
const CREAM = "#f6efdc"
const PINK = "#eab8c0"

/** Each shape is a piece of paper of its own, with a grain, and a shadow on what is under it. */
const defs = `<defs><filter id="cut" x="-20%" y="-20%" width="150%" height="150%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7" result="noise"/>
<feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .5 .3 0 0 -.3" result="grain"/>
<feComposite in="grain" in2="SourceAlpha" operator="in" result="spots"/>
<feMerge result="paper"><feMergeNode in="SourceGraphic"/><feMergeNode in="spots"/></feMerge>
<feDropShadow in="paper" dx="3" dy="4.5" stdDeviation="1.6" flood-color="#2b1408" flood-opacity=".42"/>
</filter></defs>`
const cutOut = (svg) =>
  svg.replace(
    /<(path|circle|rect|polygon)(?![^>]*stroke=)/g,
    '<$1 filter="url(#cut)"',
  )
const { parts } = flat.abstract
/** Around the middle of the picture of it, at the size that the fight counts in. */
const ofTiger = (part, x, y) =>
  `<g transform="scale(.8) translate(${-x} ${-y})">${cutOut(part)}</g>`

const star = (points, far, near) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const turn = (i * Math.PI) / points
    const r = i % 2 ? near : far
    return `${(Math.cos(turn) * r).toFixed(1)},${(Math.sin(turn) * r).toFixed(1)}`
  }).join(" ")

export const builder = {
  defs,
  pieces: {
    head: [[-190, -190, 380, 380], ofTiger(parts.head, 235.6, 245), 2],
    tail: [[-62, -96, 124, 192], ofTiger(parts.tail, 805.6, 296.9), 1.6],
    heart: [
      [-44, -44, 92, 94],
      cutOut(
        `<circle r="34" fill="${BLACK}"/><circle r="31" fill="${CREAM}"/><circle r="25" fill="${RED}"/><path d="M-20.6 -14.1 A25 25 0 0 0 20.6 14.1Z" fill="${PINK}"/>`,
      ),
      2.4,
    ],
    dazed: [
      [-50, -50, 104, 106],
      cutOut(
        `<circle r="43" fill="${BLACK}"/><circle r="39" fill="${CREAM}"/><path d="M-26 -17 L-17 -26 L0 -9 L17 -26 L26 -17 L9 0 L26 17 L17 26 L0 9 L-17 26 L-26 17 L-9 0Z" fill="${BLACK}"/>`,
      ),
      1.6,
    ],
    star: [
      [-90, -90, 186, 188],
      cutOut(
        `<polygon points="${star(9, 84, 44)}" fill="${BLACK}"/><polygon points="${star(9, 74, 40)}" fill="${YELLOW}"/><polygon points="${star(7, 44, 22)}" fill="${CREAM}"/>`,
      ),
      1.4,
    ],
    /** Out of paper, and each letter from another sheet. */
    ow: [
      [-104, -56, 212, 116],
      cutOut(
        `<path d="M-98 -44 L-22 -50 L-18 40 L-94 46Z" fill="${BLUE}"/><circle cx="-58" cy="-2" r="31" fill="${CREAM}"/><circle cx="-56" cy="-2" r="13" fill="${RED}"/><path d="M-14 -40 L62 -46 L66 44 L-12 38Z" fill="${YELLOW}"/><path d="M-6 -30 L10 -31 L16 6 L22 -18 L32 -18 L38 6 L44 -33 L58 -34 L46 32 L34 32 L27 8 L18 32 L6 32Z" fill="${BLACK}"/><path d="M70 -50 L100 -46 L96 44 L68 40Z" fill="${RED}"/><path d="M76 -38 L93 -36 L89 8 L79 8Z" fill="${CREAM}"/><circle cx="83" cy="24" r="8" fill="${CREAM}"/>`,
      ),
      1.8,
    ],
    ...Object.fromEntries(
      [YELLOW, TEAL, BLUE].map((color, i) => [
        `dot${i}`,
        [[-18, -18, 40, 42], cutOut(`<circle r="13" fill="${color}"/>`), 1.6],
      ]),
    ),
  },
}

/** Paper that goes on and on, to be cut in any color. */
export const paper = {
  size: 256,
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".3125" numOctaves="3" seed="11" stitchTiles="stitch"/><feColorMatrix values=".3 0 0 0 .79  .3 0 0 0 .79  .3 0 0 0 .79  0 0 0 0 1"/></filter><rect width="256" height="256" filter="url(#p)"/></svg>`,
}
