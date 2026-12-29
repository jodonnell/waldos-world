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
