/* Which of the kids draws which part of the tiger: see docs/cast.md. */

export type Style = "anime" | "real"
export const STYLES: readonly Style[] = ["anime", "real"]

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
