import { Graphics } from "pixi.js"
import { GROUND_Y, type Terrain } from "@/src/sim/terrain"

type Place = Readonly<{ x: number; y: number }>

/** Under everyone, on the ground below them, less the higher they are. */
export const createShadows = () => {
  const view = new Graphics()
  return {
    view,
    draw(
      { pits }: Terrain,
      all: readonly Readonly<{ at: Place; wide: number }>[],
    ) {
      view.clear()
      for (const { at, wide } of all) {
        if (pits.some(({ left, right }) => at.x > left && at.x < right)) {
          continue
        }
        const near = Math.max(0.35, 1 - Math.max(0, GROUND_Y - at.y) / 420)
        for (const part of [1, 0.75]) {
          view
            .ellipse(at.x, GROUND_Y + 9, wide * near * part, 7 * near * part)
            .fill({ color: "#2c2638", alpha: 0.3 * near })
        }
      }
    },
  }
}
