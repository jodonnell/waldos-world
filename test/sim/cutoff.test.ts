import { expect, it } from "vitest"
import { createGame, stepGame, type Level } from "@/src/sim/game"
import { REMARKS, SCRIPT } from "@/src/sim/lines"
import { stepsFor } from "@/src/sim/talk"
import { botInput } from "./bot"

/** Only these are jokes about cutting somebody off, and change the rules at once. */
const URGENT: readonly string[] = [
  ...SCRIPT.wider,
  ...SCRIPT.noGravity,
  ...SCRIPT.gravityBack,
]

/** Each line that isn't said to its end, and what is said instead. */
const cutOff = (level: Level, seed: number) => {
  const cut: string[][] = []
  const texts: string[] = []
  let game = createGame(seed, undefined, undefined, level)
  while (game.phase !== "won") {
    const { said } = game.talk
    const isAlive = game.phase === "playing"
    game = stepGame(game, botInput(game))
    const now = game.talk.said
    if (now && now !== said) texts.push(now.text)
    if (!said || now?.since === said.since || !isAlive) continue
    const isDone = game.step - said.since >= stepsFor(said.text)
    if (!isDone) cut.push([said.text, now?.text ?? ""])
  }
  return { cut, texts }
}

it.each([
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
] as const)("lets Waldo finish in level %s with seed %s", (level, seed) => {
  const { cut } = cutOff(level, seed)
  expect(cut.filter(([, by]) => !URGENT.includes(by))).toEqual([])
})

it("has nothing happen until he has said that it was safe", () => {
  const { texts } = cutOff(1, 1)
  const at = texts.indexOf(SCRIPT.quiet[0])
  expect(at).toBeGreaterThan(0)
  expect(texts[at + 1]).toBe(SCRIPT.tiger[0])
})

it("says nothing about the lava to whoever burns while he talks", () => {
  let game = createGame(1)
  const said = { text: SCRIPT.goons[0], since: 0 }
  const player = { ...game.player, x: 990 }
  game = { ...game, player, beats: 4, talk: { said, next: [] } }
  while (game.remarks.burnt === 0) {
    game = stepGame(game, botInput(game))
  }
  expect(game.talk.said?.text).toBe(said.text)
  expect(
    game.talk.next.some((each) =>
      REMARKS.burnt.some((burnt) => burnt === each),
    ),
  ).toBe(false)
})
