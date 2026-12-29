import type { View } from "./view"
import fontUrl from "@/assets/fonts/GloriaHallelujah.ttf"
import { FONT } from "./doodle/scenery"
import { createOverlay } from "./overlay"
import { createPixiView } from "./pixi"
import { createThreeView } from "./three"

/** Both looks of the game, of which one is shown. */
export const createLooks = async () => {
  document.fonts.add(await new FontFace(FONT, `url(${fontUrl})`).load())
  const views: readonly View[] = [await createPixiView(), createThreeView()]
  const overlay = createOverlay()
  let shown = 0
  const show = (index: number) => {
    shown = index
    views.forEach(({ canvas }, each) => {
      canvas.style.visibility = each === index ? "visible" : "hidden"
    })
  }
  show(0)

  return {
    draw: ((before, game, alpha) => {
      views[shown].draw(before, game, alpha)
      overlay(game)
    }) as View["draw"],
    /** Shows the other one, at the same moment of the game. */
    swap: () => show((shown + 1) % views.length),
  }
}
