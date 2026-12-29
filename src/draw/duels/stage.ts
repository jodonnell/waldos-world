import { Container, Graphics, Rectangle, Sprite, Texture } from "pixi.js"

/** Where each piece is on the sheet: see scripts/duels/make.mjs. */
export type Places = Readonly<
  Record<
    string,
    Readonly<{
      frame: readonly number[]
      /** Its own 0, 0, on the page. */
      at: readonly number[]
      ratio: number
    }>
  >
>
export type Look = Readonly<{
  size?: number
  /** Besides its size, and to turn it around if it is less than 0. */
  wide?: number
  high?: number
  turn?: number
  alpha?: number
  tint?: number
}>
export type Point = readonly [number, number]

export const cut = <Name extends string>(sheet: Texture, places: Places) =>
  Object.fromEntries(
    Object.entries(places).map(([name, { frame, at, ratio }]) => {
      const [x, y, width, height] = frame
      const texture = new Texture({
        source: sheet.source,
        frame: new Rectangle(x, y, width, height),
        defaultAnchor: {
          x: (at[0] * ratio) / width,
          y: (at[1] * ratio) / height,
        },
      })
      return [name, { texture, ratio }]
    }),
  ) as Record<Name, { texture: Texture; ratio: number }>

/**
 * All of it is put up anew for each frame, one thing over the other. What was used for the
 * frame before is used again.
 */
export const createStage = <Name extends string>(
  pieces: Record<Name, { texture: Texture; ratio: number }>,
) => {
  const view = new Container()
  const slots: { sprite: Sprite; pen: Graphics }[] = []
  let used = 0
  const next = () => {
    const slot = slots[used] ?? { sprite: new Sprite(), pen: new Graphics() }
    if (used === slots.length) {
      slots.push(slot)
      view.addChild(slot.sprite, slot.pen)
    }
    used += 1
    return slot
  }

  return {
    view,
    begin() {
      used = 0
    },
    end() {
      for (const { sprite, pen } of slots.slice(used)) {
        sprite.visible = false
        pen.visible = false
      }
    },
    put(name: Name, x: number, y: number, look: Look = {}) {
      const { size = 1, wide = 1, high = 1, turn = 0 } = look
      const { sprite, pen } = next()
      const { texture, ratio } = pieces[name]
      pen.visible = false
      sprite.visible = true
      sprite.texture = texture
      sprite.anchor.copyFrom(texture.defaultAnchor!)
      sprite.position.set(x, y)
      sprite.scale.set((size * wide) / ratio, (size * high) / ratio)
      sprite.rotation = turn
      sprite.alpha = look.alpha ?? 1
      sprite.tint = look.tint ?? 0xffffff
    },
    /** A thick line, with an edge of ink and some light on it. */
    tube(points: readonly Point[], width: number, color: string, light = "") {
      const { sprite, pen } = next()
      sprite.visible = false
      pen.visible = true
      pen.clear()
      const along = (shift: number) => {
        points.forEach(([x, y], index) => {
          if (index === 0) pen.moveTo(x + shift, y - shift * 0.4)
          else pen.lineTo(x + shift, y - shift * 0.4)
        })
        return pen
      }
      const round = { cap: "round", join: "round" } as const
      along(0).stroke({ color: "#3a1420", width: width + 9, ...round })
      along(0).stroke({ color, width, ...round })
      if (light) {
        along(-width * 0.22).stroke({
          color: light,
          width: width * 0.2,
          ...round,
        })
      }
    },
    /** Lines of ink alone. */
    ink(lines: readonly (readonly Point[])[], width: number) {
      const { sprite, pen } = next()
      sprite.visible = false
      pen.visible = true
      pen.clear()
      for (const points of lines) {
        pen.poly(points.flat(), false)
        pen.stroke({ color: "#3a1420", width, cap: "round", join: "round" })
      }
    },
  }
}
export type Stage<Name extends string> = ReturnType<typeof createStage<Name>>
