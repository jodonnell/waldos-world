import { Graphics } from "pixi.js"
import { GROUND_Y, type Pit, type Terrain } from "@/src/sim/terrain"

type Place = Readonly<{ x: number; y: number }>

/** Under everyone, on the ground below them, less the higher they are. */
export const createShadows = () => {
  const view = new Graphics()
  return {
    view,
    draw(
      { pits, platforms }: Terrain,
      all: readonly Readonly<{ at: Place; wide: number }>[],
    ) {
      view.clear()
      for (const { at, wide } of all) {
        const isOver = ({ left, right }: Pit) => at.x > left && at.x < right
        const under = platforms
          .filter((each) => isOver(each) && each.y >= at.y - 4)
          .map(({ y }) => y)
        if (!pits.some(isOver)) under.push(GROUND_Y)
        if (under.length === 0) continue
        const ground = Math.min(...under)
        const near = Math.max(0.35, 1 - Math.max(0, ground - at.y) / 420)
        for (const part of [1, 0.75]) {
          view
            .ellipse(at.x, ground + 9, wide * near * part, 7 * near * part)
            .fill({ color: "#2c2638", alpha: 0.3 * near })
        }
      }
    },
  }
}
