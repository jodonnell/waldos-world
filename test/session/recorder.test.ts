import { describe, expect, it } from "vitest"
import { createRecorder } from "@/src/session/recorder"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT } from "@/src/sim/input"
import { HEARTS, withHearts } from "@/src/sim/player"
import { botInput } from "../sim/bot"

type Sent = Parameters<Parameters<typeof createRecorder>[0]>[0]

const as = (game: Game, hearts: number): Game => ({
  ...game,
  player: withHearts(game.player, hearts),
})
const replay = ({ seed, seen, crew, keys, held, hearts }: Sent): Game => {
  let game = createGame(seed, seen, crew)
  let done = 0
  for (const [now, steps] of held) {
    const input = { ...NO_INPUT }
    keys.forEach((key, index) => {
      input[key] = Math.floor(now / 2 ** index) % 2 === 1
    })
    for (let i = 0; i < steps; i += 1) {
      done += 1
      const changed = hearts.find(({ step }) => step === done)
      if (changed) game = as(game, changed.most)
      game = stepGame(game, input)
    }
  }
  return game
}

describe("a recording", () => {
  it("gives the same game again", () => {
    const sent: Sent[] = []
    const recorder = createRecorder((recording) => sent.push(recording))
    let game = createGame(7)
    recorder.begin({ seed: 7 })
    while (game.beast === null) {
      const input = botInput(game)
      // It is made easier on the way.
      const isLater = game.step > 100
      game = stepGame(as(game, isLater ? HEARTS.easy : HEARTS.normal), input)
      recorder.step(input, game)
    }
    recorder.save()
    expect(replay(sent.at(-1)!)).toEqual(game)
  })
})
