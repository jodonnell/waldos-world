import fontUrl from "@/assets/fonts/GloriaHallelujah.ttf"
import { FONT } from "./doodle/scenery"
import { createOverlay } from "./overlay"
import { createPixiView } from "./pixi"
import type { View } from "./view"

/** The game as it is drawn in Waldo's notebook, with his words over it. */
export const createNotebook = async (): Promise<View> => {
  document.fonts.add(await new FontFace(FONT, `url(${fontUrl})`).load())
  const view = await createPixiView()
  const overlay = createOverlay()
  return {
    see(game) {
      view.see(game)
      overlay.see(game)
    },
    draw(before, game, alpha, isHeard) {
      view.draw(before, game, alpha)
      overlay.draw(game, isHeard)
    },
  }
}
