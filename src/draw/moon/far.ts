import { Container, Graphics, Sprite } from "pixi.js"
import { MOON } from "@/src/sim/moon"
import { LAVA_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import type { View } from "../camera"
import type { MoonArt } from "./art"

/** What part of the sky's painting is above the top of the page, on the ground. */
const SPACE = 965
/** The farther away, the slower it goes by: along the ground, and on the way up. */
const SPEED = {
  sky: { along: 0.058, up: 0.125 },
  far: { along: 0.38, up: 0.45, size: 1.15 },
  near: { along: 0.55, up: 0.7, size: 1.3 },
}
/** Where the Earth is on the screen, from 0 to 1, and how large: from the ground, and from the top. */
const EARTH = {
  low: { x: 0.8, y: 0.34, size: 0.38 },
  high: { x: 0.5, y: 0.5, size: 0.98 },
  /** So much of the way it goes back along the ground. */
  along: 0.16,
}
const RINGED = { x: 380, y: 430 }
const RULE = 36

const mix = (from: number, to: number, part: number) =>
  from + (to - from) * part

/** All that is far away: the sky, the Earth, and the hills. */
export const createFar = (art: MoonArt) => {
  const view = new Container()
  const sky = new Sprite(art.sky)
  const ringed = new Sprite(art.piece("ringed").texture)
  const earth = new Sprite(art.piece("earth").texture)
  const hills = ([SPEED.far, SPEED.near] as const).flatMap((speed, index) =>
    // To the left of where they begin they go on as in a mirror.
    [1, -1].map((way) => {
      const sprite = new Sprite(index === 0 ? art.hills.far : art.hills.near)
      sprite.anchor.set(0, 1)
      sprite.scale.set(speed.size * way, speed.size)
      return { sprite, speed }
    }),
  )
  earth.anchor.set(0.5)
  ringed.anchor.set(0.5)
  // It is still a page of a notebook, below all that paint.
  const rules = new Graphics()
  for (let y = 0; y < 24; y += 1) {
    rules
      .moveTo(-20, y * RULE)
      .lineTo(PAGE_WIDTH + 20, y * RULE)
      .stroke({ width: 1.5, color: "#7f9fd0", alpha: 0.2 })
  }
  view.addChild(sky, ringed, earth, rules)
  view.addChild(...hills.map(({ sprite }) => sprite))

  return {
    view,
    draw({ left, right, top, bottom }: View, up: number) {
      sky.position.set(
        left - (left - MOON.left) * SPEED.sky.along,
        -SPACE - up * (1 - SPEED.sky.up),
      )
      ringed.position.set(sky.x + RINGED.x + left * 0.02, sky.y + RINGED.y)
      const part = Math.min(1, up / MOON.top)
      const { low, high, along } = EARTH
      const far = (left - MOON.left) / (MOON.right - MOON.left)
      const from = low.x - along * far
      earth.position.set(
        mix(left, right, mix(from, high.x, part)),
        mix(top, bottom, mix(low.y, high.y, part)),
      )
      earth.scale.set(mix(low.size, high.size, part ** 1.3))
      rules.position.set(left, Math.floor(top / RULE) * RULE + 4)
      for (const { sprite, speed } of hills) {
        sprite.position.set(
          left * (1 - speed.along),
          LAVA_Y - up * (1 - speed.up),
        )
        sprite.visible = sprite.y > top
      }
    },
  }
}
