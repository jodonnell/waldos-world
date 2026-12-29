import type { View } from "@/src/draw/view"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { createControls } from "./controls"
import { createLoop } from "./loop"

type Looks = Readonly<{ draw: View["draw"]; swap: () => void }>

/** Plays the game: reads the controls, runs the steps and shows them. */
export const play = (looks: Looks, hear: (game: Game) => void): void => {
  const controls = createControls()
  let game = createGame(Date.now())
  let before = game
  const loop = createLoop({
    step() {
      before = game
      game = stepGame(game, controls.read())
      hear(game)
    },
  })
  loop.start()
  const draw = () => {
    if (controls.swapped()) looks.swap()
    loop.advance()
    looks.draw(before, game, loop.alpha())
    requestAnimationFrame(draw)
  }
  draw()
}
