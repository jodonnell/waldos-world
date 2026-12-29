/* Which of the kids draws which part of the tiger: see docs/cast.md. */

export type Style = "anime" | "real" | "abstract" | "weird"
export const STYLES: readonly Style[] = ["anime", "real", "abstract", "weird"]

export type Artists = Readonly<{
  head: Style
  body: Style
  front: Style
  back: Style
  tail: Style
}>

export const allBy = (style: Style): Artists => ({
  head: style,
  body: style,
  front: style,
  back: style,
  tail: style,
})

/** Who draws everything else: Dash, Morgan, Juno and Benji. */
export type Kid = "anime" | "abstract" | "real" | "weird"
export const KIDS: readonly Kid[] = ["anime", "abstract", "real", "weird"]

/** Some number from 0 to 1 that belongs to a name. */
export const lot = (name: string): number => {
  let mixed = 2166136261
  for (const letter of name) {
    mixed = Math.imul(mixed ^ letter.charCodeAt(0), 16777619)
  }
  mixed = Math.imul(mixed ^ (mixed >>> 15), 2246822507)
  mixed = Math.imul(mixed ^ (mixed >>> 13), 3266489909)
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 2 ** 32
}

/** One of them, by a number from 0 to 1. */
const pick = (
  kids: readonly Kid[],
  weightOf: (kid: Kid) => number,
  part: number,
): Kid => {
  let left = part * kids.reduce((sum, kid) => sum + weightOf(kid), 0)
  return kids.find((kid) => (left -= weightOf(kid)) < 0) ?? kids[0]
}

const orders = new Map<string, Kid[]>()

/**
 * Who happens to draw a thing the first time that it changes hands, the second, and so on.
 * Those with more weight grab more, and nobody lets go of what was theirs already.
 */
export const artistOf = (
  name: string,
  turn: number,
  weightOf: (kid: Kid) => number = () => 1,
): Kid => {
  const order = orders.get(name) ?? []
  orders.set(name, order)
  while (order.length <= turn) {
    // Whoever has just drawn it lets somebody else have it.
    const others = KIDS.filter((kid) => kid !== order.at(-1))
    order.push(pick(others, weightOf, lot(`${name} ${order.length}`)))
  }
  return order[turn]
}

/** How often a thing of this age has changed hands. Each keeps its own time. */
export const turnOf = (
  name: string,
  age: number,
  { wait, every }: Readonly<{ wait: number; every: number }>,
): number => {
  const first = wait * (1 + lot(`${name} first`))
  if (age < first) return 0
  return 1 + Math.floor((age - first) / (every * (0.75 + lot(name) * 0.5)))
}
