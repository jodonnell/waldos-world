import { describe, expect, it } from "vitest"
import { createRecorder } from "@/src/session/recorder"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT } from "@/src/sim/input"
import { botInput } from "../sim/bot"

type Sent = Parameters<Parameters<typeof createRecorder>[0]>[0]

const replay = ({ seed, seen, crew, keys, held }: Sent): Game => {
  let game = createGame(seed, seen, crew)
  for (const [now, steps] of held) {
    const input = { ...NO_INPUT }
    keys.forEach((key, index) => {
      input[key] = Math.floor(now / 2 ** index) % 2 === 1
    })
    for (let i = 0; i < steps; i += 1) game = stepGame(game, input)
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
      game = stepGame(game, input)
      recorder.step(input, game)
    }
    recorder.save()
    expect(replay(sent.at(-1)!)).toEqual(game)
  })
})
