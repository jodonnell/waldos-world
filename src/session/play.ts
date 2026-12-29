import { createMenuPage } from "@/src/draw/menu"
import type { View } from "@/src/draw/view"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { createControls } from "./controls"
import { createLoop } from "./loop"
import { createMenu } from "./menu"

/** Plays the game: reads the controls, runs the steps and shows them. */
export const play = (view: View, hear: (game: Game) => void): void => {
  const controls = createControls()
  let game = createGame(Date.now())
  let before = game
  const loop = createLoop({
    step() {
      before = game
      game = stepGame(game, controls.read())
      view.see(game)
      hear(game)
    },
  })
  const begin = (next: Game) => {
    before = game = next
  }
  const menu = createMenu({
    restart: () => begin(createGame(Date.now(), game.seen, game.crew)),
    quit() {
      begin(createGame(Date.now()))
      // This closes the app. A page can't close itself, and shows its title.
      if (navigator.userAgent.includes("Electron")) window.close()
    },
  })
  const showMenu = createMenuPage(menu.choose)
  let isPaused = false
  loop.start()
  const draw = () => {
    for (const press of controls.presses()) menu.press(press)
    const page = menu.page()
    showMenu(page)
    if (isPaused !== (page !== null)) {
      isPaused = page !== null
      controls.forget()
      if (isPaused) loop.stop()
      else loop.start()
    }
    loop.advance()
    view.draw(before, game, loop.alpha())
    requestAnimationFrame(draw)
  }
  draw()
}
