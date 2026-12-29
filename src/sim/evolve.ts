import { STEPS_PER_SECOND } from "./pace"

export type Kind = "hopper" | "thrower" | "strong" | "bird" | "tiger" | "dragon"

/** For how many steps each kind has been seen, in all lives together. */
export type Seen = Readonly<Record<Kind, number>>

export const NOTHING_SEEN: Seen = {
  hopper: 0,
  thrower: 0,
  strong: 0,
  bird: 0,
  tiger: 0,
  dragon: 0,
}

/** From here on it only looks different, so that it can still be won. */
export const MOST_POWER = 3

/** How long the first change takes, from a scribble on, and each after it. */
const GOON = { first: 4 * STEPS_PER_SECOND, next: 4 * STEPS_PER_SECOND }
/** The tiger has to get through all who draw it while it is fought. */
const TIGER = { first: 3 * STEPS_PER_SECOND, next: 3.5 * STEPS_PER_SECOND }
const BEAST = { first: 12 * STEPS_PER_SECOND, next: 9 * STEPS_PER_SECOND }

/** How often a kind has changed: 1 once it is finished, and on without end. */
export const grown = (seen: Seen, kind: Kind): number => {
  const steps = seen[kind]
  const { first, next } =
    kind === "tiger" ? TIGER : kind === "dragon" ? BEAST : GOON
  return steps < first ? steps / first : 1 + (steps - first) / next
}

export const formOf = (seen: Seen, kind: Kind): number =>
  Math.floor(grown(seen, kind))

/** So many kids draw the tiger in turns. It is only stronger once all of them have. */
export const ARTISTS = 4

/** What a form is able to do, if it takes so many changes to learn something. */
export const powerOf = (form: number, changes = 1): number =>
  Math.min(MOST_POWER, Math.floor(form / changes))

/** How much larger than at first a form is. */
export const sizeOf = (form: number): number => 1 + powerOf(form) * 0.08
