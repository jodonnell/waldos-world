import { MeshPlane, type Texture } from "pixi.js"
import { spread } from "../doodle/strokes"

const MESH = 11
/** How far the wobble moves a part of a painting. */
const LOOSE = 1.5

type Painting = Readonly<{
  /** Where its foot is. */
  x: number
  y: number
  texture: Texture
  /** Pixels for each of its size. */
  ratio: number
  /** Where its foot is in the painting. */
  foot: readonly number[]
  size?: number
}>
type View = Readonly<{ left: number; right: number }>

/** Paintings that come once Waldo has drawn their lines, and then wobble like these. */
export const createStanding = (paintings: readonly Painting[]) => {
  const all = paintings.map(({ x, y, texture, ratio, foot, size = 1 }) => {
    const mesh = new MeshPlane({ texture, verticesX: MESH, verticesY: MESH })
    mesh.scale.set(size / ratio)
    mesh.position.set(x - foot[0] * size, y - foot[1] * size)
    const buffer = mesh.geometry.getAttribute("aPosition").buffer
    const reach = {
      left: foot[0] * size,
      right: (texture.width / ratio - foot[0]) * size,
    }
    const flat = Float32Array.from(buffer.data)
    return { x, mesh, buffer, flat, reach, loose: (LOOSE * ratio) / size }
  })
  return {
    views: all.map(({ mesh }) => mesh),
    /** `partAt` is how much of the one at a place is drawn, from 0 to 1. */
    draw(
      { left, right }: View,
      seed: number,
      isNew: boolean,
      partAt: (x: number) => number,
    ) {
      all.forEach(({ x, mesh, buffer, flat, reach, loose }, index) => {
        const part = partAt(x)
        mesh.visible =
          part > 0.35 && x > left - reach.right && x < right + reach.left
        if (!mesh.visible) return
        mesh.alpha = Math.min(1, (part - 0.35) / 0.65)
        if (!isNew) return
        const { data } = buffer
        for (let i = 0; i < flat.length; i += 1) {
          const off = spread(seed + i * 0.37 + index) * 2 - 1
          data[i] = flat[i] + off * loose
        }
        buffer.update()
      })
    },
  }
}
