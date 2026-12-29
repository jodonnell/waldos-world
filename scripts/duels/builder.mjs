/* The pieces of Morgan's tiger that builds itself up wrong. Its plain shapes are cut in the game. */
import {
  BLACK,
  common,
  CREAM,
  cutOut,
  defs,
  ofTiger,
  parts,
  PINK,
  RED,
} from "./morgan.mjs"

export const builder = {
  defs,
  pieces: {
    ...common,
    head: [[-190, -190, 380, 380], ofTiger(parts.head, 235.6, 245), 2],
    tail: [[-62, -96, 124, 192], ofTiger(parts.tail, 805.6, 296.9), 1.6],
    heart: [
      [-44, -44, 92, 94],
      cutOut(
        `<circle r="34" fill="${BLACK}"/><circle r="31" fill="${CREAM}"/><circle r="25" fill="${RED}"/><path d="M-20.6 -14.1 A25 25 0 0 0 20.6 14.1Z" fill="${PINK}"/>`,
      ),
      2.4,
    ],
  },
}
