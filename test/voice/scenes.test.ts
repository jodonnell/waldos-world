import { expect, it } from "vitest"
import { stepGame } from "@/src/sim/game"
import { findScenes, type Scene } from "@/src/voice/scenes"
import { LINES } from "@/src/voice/script"

/** It plays all of the game, which takes longer than any other test. */
const LONG = 60_000

it(
  "shows the moment of the game for every line, just before he says it",
  () => {
    const scenes = new Map<string, Scene>(findScenes())
    const missing = LINES.filter(({ text }) => !scenes.has(text))
    expect(missing).toEqual([])
    for (const { text } of LINES) {
      const { start, inputs } = scenes.get(text)!
      const states = inputs.reduce(
        (all, input) => {
          all.push(stepGame(all.at(-1)!, input))
          return all
        },
        [start],
      )
      const said = states.map(({ talk }) => talk.said?.text === text)
      expect([text, said.includes(true)]).toEqual([text, true])
    }
  },
  LONG,
)
