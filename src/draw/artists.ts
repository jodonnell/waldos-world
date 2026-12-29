/*
 * Which of the kids draws which part of the tiger. Waldo starts it as a scribble. Then each of
 * them has it for a while, and after that they fight over it: see docs/cast.md.
 */

export const STYLES = ["anime", "abstract", "real", "weird"] as const
export type Style = (typeof STYLES)[number]

export type Artists = Readonly<{
  head: Style
  body: Style
  front: Style
  back: Style
  tail: Style
}>

const styleAt = (index: number) => STYLES[index % STYLES.length]

/** Who has drawn a form, or nobody while it is still Waldo's scribble. */
export const artistsOf = (form: number): Artists | null => {
  if (form < 1) return null
  const turn = form - 1
  const round = Math.floor(turn / STYLES.length)
  if (round === 0) {
    const all = styleAt(turn)
    return { head: all, body: all, front: all, back: all, tail: all }
  }
  const body = turn + 1 + (round % 3)
  return {
    head: styleAt(turn),
    body: styleAt(body),
    front: styleAt(body + 1 + (round % 2)),
    back: styleAt(body + 2 + (turn % 2)),
    tail: styleAt(turn + 2 + round),
  }
}
