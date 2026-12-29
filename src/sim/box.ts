export type Box = Readonly<{
  left: number
  top: number
  width: number
  height: number
}>

export const boxAround = (
  x: number,
  y: number,
  width: number,
  height: number,
): Box => ({ left: x - width / 2, top: y - height / 2, width, height })

export const overlap = (a: Box, b: Box): boolean =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height

/** A box with so much more on each side. */
export const around = ({ left, top, width, height }: Box, by: number): Box => ({
  left: left - by,
  top: top - by,
  width: width + by * 2,
  height: height + by * 2,
})
