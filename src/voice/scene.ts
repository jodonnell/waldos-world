import { createNotebook } from "@/src/draw/notebook"
import { createLoop } from "@/src/session/loop"
import { stepGame, type Game } from "@/src/sim/game"
import { searchScenes, type Scene } from "./scenes"

/*
 * Shows on record.html where in the game a line is said, over and over and without a sound. It is
 * a page of its own, as the game always fills one.
 */

/** Which line is asked for, and the words that he says instead, if there are any. */
export type Asked = Readonly<{ text: string; words: string }>

const SLICE_MS = 9
const PAUSE_STEPS = 50

const scenes = new Map<string, Scene>()
const note = document.querySelector("p")!
const view = await createNotebook()
document.documentElement.dataset.started = "true"

let asked: Asked | null = null
let scene: Scene | null = null
let before: Game | null = null
let game: Game | null = null
let at = 0

const begin = () => {
  scene = (asked && scenes.get(asked.text)) ?? null
  before = game = scene?.start ?? null
  at = 0
  note.hidden = scene !== null || asked === null
}
const loop = createLoop({
  step() {
    if (!scene || !game) return
    const input = scene.inputs[at]
    at += 1
    if (at > scene.inputs.length + PAUSE_STEPS) return begin()
    before = game
    if (!input) return
    game = stepGame(game, input)
    view.see(worded(game))
  },
})
/** With the words as he has changed them. */
const worded = (now: Game): Game => {
  const { said } = now.talk
  if (!asked || said?.text !== asked.text) return now
  return {
    ...now,
    talk: { ...now.talk, said: { ...said, text: asked.words } },
  }
}

const search = searchScenes()
const searchOn = () => {
  const until = performance.now() + SLICE_MS
  while (performance.now() < until) {
    const { value, done } = search.next()
    if (done) {
      note.textContent = "I couldn't find where he says that."
      return
    }
    if (!value || scenes.has(value[0])) continue
    scenes.set(...value)
    if (!scene && asked?.text === value[0]) begin()
  }
  setTimeout(searchOn)
}

window.addEventListener("message", ({ data, origin }: MessageEvent<Asked>) => {
  if (origin !== location.origin || typeof data?.text !== "string") return
  const isSame = data.text === asked?.text
  asked = data
  if (!isSame) begin()
})
// Whoever has opened it may ask from now on.
parent.postMessage("ready", location.origin)
searchOn()
loop.start()
const draw = () => {
  requestAnimationFrame(draw)
  loop.advance()
  if (before && game) view.draw(before, worded(game), loop.alpha())
}
draw()
