import { createMenuPage } from "@/src/draw/menu"
import type { View } from "@/src/draw/view"
import type { Sound } from "@/src/sound/sound"
import type { Crew } from "@/src/sim/crew"
import type { Seen } from "@/src/sim/evolve"
import { TIGERS, type Boss } from "@/src/sim/duels"
import {
  atDuel,
  createGame,
  stepGame,
  type Game,
  type Level,
} from "@/src/sim/game"
import { HEARTS, withHearts } from "@/src/sim/player"
import { createControls } from "./controls"
import { createLoop } from "./loop"
import { createMenu } from "./menu"
import { createRecorder } from "./recorder"

/**
 * While it is being made, a game can begin at the duel: http://localhost:5173/?duel, or
 * ?duel=toppler for a certain one, or ?duel=house for the end of the moon.
 */
const asked = import.meta.env.DEV
  ? new URLSearchParams(location.search).get("duel")
  : null

const BOSSES: readonly Boss[] = [...TIGERS, "house"]

/** Plays the game: reads the controls, runs the steps and shows them. */
export const play = (view: View, sound: Sound): void => {
  const controls = createControls()
  const recorder = createRecorder((recording) => {
    // Only on the computer that it is made on. See vite.config.ts.
    if (!import.meta.env.DEV) return
    const body = JSON.stringify(recording)
    void fetch("/plays", { method: "POST", body }).catch(() => {})
  })
  const start = (seen?: Seen, crew?: Crew, level?: Level): Game => {
    const seed = Date.now()
    const duel = BOSSES.find((name) => name === asked)
    const isAtDuel = asked !== null
    recorder.begin({ seed, seen, crew, level, isAtDuel, duel })
    const game = createGame(seed, seen, crew, level)
    return isAtDuel && !level ? atDuel(game, duel) : game
  }
  let game = start()
  let before = game
  let isHeard = false
  const loop = createLoop({
    step() {
      before = game
      const input = { ...controls.read(), isInvincible: menu.isInvincible() }
      const player = withHearts(game.player, HEARTS[menu.difficulty()])
      game = stepGame({ ...game, player }, input)
      recorder.step(input, game)
      view.see(game)
      isHeard = sound.hear(game, menu.isVoiceOn())
    },
  })
  const begin = (next: Game) => {
    before = game = next
  }
  const menu = createMenu({
    restart: () => begin(start(game.seen, game.crew, game.level)),
    goTo: (level) => begin(start(game.seen, game.crew, level)),
    quit() {
      begin(start())
      // In the app there is no need for the title first.
      if (navigator.userAgent.includes("Electron")) window.close()
    },
    // Chrome allows it where nothing was opened before the game, as from Steam.
    leave: () => window.close(),
  })
  const showMenu = createMenuPage(menu.choose)
  let isPaused = false
  loop.start()
  const draw = () => {
    // First of all, so that one picture that fails is not the last one.
    requestAnimationFrame(draw)
    for (const press of controls.presses()) menu.press(press)
    const page = menu.page()
    showMenu(page)
    if (isPaused !== (page !== null)) {
      isPaused = page !== null
      recorder.save()
      controls.forget()
      sound.hold(isPaused)
      if (isPaused) loop.stop()
      else loop.start()
    }
    loop.advance()
    view.draw(before, game, loop.alpha(), isHeard)
  }
  draw()
}
