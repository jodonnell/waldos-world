import { Assets, Rectangle, Texture } from "pixi.js"
import dust from "@/assets/moon/dust.webp"
import flood from "@/assets/moon/flood.webp"
import hillsFar from "@/assets/moon/hills-far.webp"
import hillsNear from "@/assets/moon/hills-near.webp"
import sky from "@/assets/moon/sky.webp"
import places from "@/assets/moon/things.json"
import things from "@/assets/moon/things.webp"

type Thing = keyof typeof places.pieces

const load = (src: string) =>
  Assets.load<Texture>({ src, data: { autoGenerateMipmaps: true } })

/** The paintings of the moon. scripts/moon/make.mjs makes them. */
export const loadMoonArt = async () => {
  const [sheet, ...rest] = await Promise.all(
    [things, sky, hillsFar, hillsNear, dust, flood].map(load),
  )
  const pieces = new Map(
    Object.entries(places.pieces).map(([name, { frame, at, ratio }]) => {
      const [x, y, width, height] = frame
      const { source } = sheet
      const texture = new Texture({
        source,
        frame: new Rectangle(x, y, width, height),
      })
      return [name, { texture, at, ratio }] as const
    }),
  )
  return {
    /** Something that stands or flies about, where its foot is, and how fine it is. */
    piece: (name: Thing) => pieces.get(name)!,
    sky: rest[0],
    hills: { far: rest[1], near: rest[2] },
    dust: rest[3],
    flood: rest[4],
    textures: [...rest, ...[...pieces.values()].map(({ texture }) => texture)],
  }
}
export type MoonArt = Awaited<ReturnType<typeof loadMoonArt>>
