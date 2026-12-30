import { expect, it } from "vitest"
import { atDuel, createGame, stepGame } from "@/src/sim/game"
import { SCRIPT } from "@/src/sim/lines"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { botInput } from "./bot"

const MINUTE = 60 * STEPS_PER_SECOND

it("has Benji complain about his own tiger, and be told to shut up", () => {
  let game = atDuel(createGame(1), "toppler")
  const texts: string[] = []
  for (let i = 0; i < MINUTE; i += 1) {
    game = stepGame(game, { ...botInput(game), isInvincible: true })
    const text = game.talk.said?.text
    if (text && text !== texts.at(-1)) texts.push(text)
  }
  const at = texts.indexOf(SCRIPT.under[0])
  expect(texts.slice(at, at + 3)).toEqual([...SCRIPT.under])
})
