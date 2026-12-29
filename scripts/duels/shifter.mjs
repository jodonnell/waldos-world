/* The pieces of Morgan's tiger that is something else each time. */
import {
  BLACK,
  BLUE,
  common,
  CREAM,
  cutOut,
  defs,
  ofTiger,
  parts,
  TEAL,
  YELLOW,
} from "./morgan.mjs"

const LEG = [-38, -58, 80, 122]
const pupil = (color) =>
  cutOut(
    `<circle r="23" fill="${color}"/><circle r="12" fill="${BLACK}"/><circle cx="6" cy="-7" r="4.5" fill="${CREAM}"/>`,
  )
const WAX = "#a05cc8"
const DARK = "#7d3ea6"

export const shifter = {
  defs,
  pieces: {
    ...common,
    head: [[-190, -190, 380, 380], ofTiger(parts.head, 235, 245), 1.7],
    body: [[-196, -136, 396, 280], ofTiger(parts.body, 591.25, 282.5), 1.6],
    tail: [[-62, -96, 124, 192], ofTiger(parts.tail, 802.5, 296.25), 1.4],
    farFront: [LEG, ofTiger(parts.farFront, 490.6, 496.9), 1.4],
    farHind: [LEG, ofTiger(parts.farHind, 660, 496.9), 1.4],
    nearFront: [LEG, ofTiger(parts.nearFront, 405, 496.9), 1.4],
    nearHind: [LEG, ofTiger(parts.nearHind, 755.6, 496.9), 1.4],
    eyeball: [
      [-50, -50, 104, 106],
      cutOut(
        `<circle r="44" fill="${BLACK}"/><circle r="40" fill="${CREAM}"/>`,
      ),
      1.6,
    ],
    pupil0: [[-30, -30, 64, 66], pupil(TEAL), 1.6],
    pupil1: [[-30, -30, 64, 66], pupil(BLUE), 1.6],
    winced: [
      [-50, -50, 104, 106],
      cutOut(
        `<circle r="44" fill="${BLACK}"/><circle r="40" fill="${CREAM}"/><path d="M-28 -26 L-18 -32 L28 0 L-18 32 L-28 26 L6 0Z" fill="${BLACK}"/>`,
      ),
      1.6,
    ],
    brow: [
      [-54, -16, 112, 36],
      cutOut(`<path d="M-48 -9 L48 -12 L46 9 L-46 12Z" fill="${BLACK}"/>`),
      1.6,
    ],
    grin: [
      [-118, -42, 240, 88],
      cutOut(
        `<path d="M-114 -36 L114 -36 L84 36 L-82 36Z" fill="${BLACK}"/>${[
          0, 1, 2, 3, 4, 5,
        ]
          .map((i) => {
            const at = (k, y) => `${(-104 + k * 34.6) * (1 - y * 0.27)}`
            const gold = i === 3 ? YELLOW : CREAM
            return `<path d="M${at(i + 0.05, 0)} -31 L${at(i + 0.95, 0)} -31 L${at(i + 0.95, 0.5)} -2 L${at(i + 0.05, 0.5)} -2Z" fill="${CREAM}"/><path d="M${at(i + 0.05, 0.5)} 2 L${at(i + 0.95, 0.5)} 2 L${at(i + 0.95, 1)} 31 L${at(i + 0.05, 1)} 31Z" fill="${gold}"/>`
          })
          .join("")}`,
      ),
      1.6,
    ],
    /** Hit it here. */
    nose: [
      [-40, -40, 84, 86],
      cutOut(
        `<circle r="33" fill="${CREAM}"/><circle r="27" fill="#ff2a3a"/><path d="M-19 -9 A21 21 0 0 1 -3 -20 L-1 -13 A14 14 0 0 0 -12 -6Z" fill="${CREAM}"/>`,
      ),
      1.6,
    ],
    /** Waldo's own. It isn't of paper, and its tip is at 0. */
    crayon: [
      [-8, -118, 158, 126],
      `<g transform="rotate(-36.9)"><path d="M0 0 L30 -15 L30 15Z" fill="${WAX}" stroke="${BLACK}" stroke-width="4" stroke-linejoin="round"/><rect x="30" y="-21" width="122" height="42" rx="4" fill="${WAX}" stroke="${BLACK}" stroke-width="5"/><rect x="50" y="-21" width="78" height="42" fill="${DARK}" stroke="${BLACK}" stroke-width="3.5"/><path d="M58 -11 q10 9 20 0 t20 0 t20 0 M58 9 q10 9 20 0 t20 0 t20 0" stroke="#d9b3ee" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M34 -14 H46 M132 -14 H146" stroke="#d9b3ee" stroke-width="5" stroke-linecap="round"/></g>`,
      1.5,
    ],
  },
}
