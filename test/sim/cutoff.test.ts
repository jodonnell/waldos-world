import { describe, expect, it } from "vitest"
import { createGame, stepGame, type Game } from "@/src/sim/game"
import { NO_INPUT } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { KIDS, SCRIPT } from "@/src/sim/lines"
import { SILENCE, stepsFor, type Talk } from "@/src/sim/talk"
import { botInput } from "./bot"

const { tells } = LEVEL
type Place = keyof typeof tells
const PLACES = Object.keys(tells) as Place[]

/** Somebody who is just about to get to where he tells of something, while he says this. */
const comesTo = (place: Place, said?: string): Game => {
  const game = createGame(1)
  const talk: Talk = said
    ? { said: { text: said, since: 0 }, next: [] }
    : SILENCE
  return {
    ...game,
    goons: [],
    player: { ...game.player, x: tells[place] - 1 },
    beats: PLACES.indexOf(place),
    talk,
  }
}
const go = (game: Game) => stepGame(game, { ...NO_INPUT, right: true })
/** What he says and is going to say, a moment later. */
const after = (game: Game) => {
  let next = go(game)
  next = go(next)
  return [next.talk.said?.text, ...next.talk.next]
}

describe("each joke has its place", () => {
  it.each(PLACES)("tells of the %s there", (place) => {
    expect(after(comesTo(place))[0]).toBe(SCRIPT[place][0])
  })

  it("leaves out a small one if he is still talking there", () => {
    const busy = comesTo("moreGoons", SCRIPT.rocks[0])
    expect(after(busy)).toEqual([SCRIPT.rocks[0]])
    expect(after(comesTo("babyLava"))[0]).toBe(SCRIPT.babyLava[0])
  })

  it("drops what he says about a kid for any of them", () => {
    const busy = comesTo("moreGoons", KIDS[0].text)
    expect(after(busy)[0]).toBe(SCRIPT.moreGoons[0])
  })

  it("has the tiger wait for nothing", () => {
    const game = comesTo("babyLava", SCRIPT.rocks[0])
    const x = LEVEL.arena.left + 299
    const there = go({
      ...game,
      beats: PLACES.length,
      player: { ...game.player, x },
    })
    expect(there.beast).not.toBeNull()
    expect(after(there)[0]).toBe(SCRIPT.tiger[0])
  })
})

/** Everything that he says on the way to the tiger, and whether he got to its end. */
const heardOnTheWay = (seed: number) => {
  const heard: { text: string; isWhole: boolean }[] = []
  const isNope = ({ talk }: Game) => talk.said?.text === SCRIPT.wider[0]
  let game = createGame(seed)
  while (!game.beast) {
    const { said } = game.talk
    game = stepGame(game, { ...botInput(game), isInvincible: true })
    if (!said || game.talk.said?.since === said.since) continue
    // That he changes the rules in the middle of a word is the joke.
    const isWhole =
      isNope(game) || game.step - said.since >= stepsFor(said.text)
    heard.push({ text: said.text, isWhole })
  }
  return heard
}

it.each([1, 2])(
  "has room for them even for who only runs, with seed %i",
  (seed) => {
    const heard = heardOnTheWay(seed)
    // What he says of who one is takes longer than somebody who only runs.
    const kids = KIDS.map(({ text }) => text)
    const intro: readonly string[] = SCRIPT.intro
    const isStory = (text: string) =>
      !kids.includes(text) && !intro.includes(text)
    const cut = heard.filter(({ text, isWhole }) => isStory(text) && !isWhole)
    expect(cut.map(({ text }) => text)).toEqual([])
    const texts = heard.map(({ text }) => text)
    // Who runs all the way still misses only one of them.
    const missed = PLACES.filter((place) => !texts.includes(SCRIPT[place][0]))
    expect(missed.length).toBeLessThan(2)
    for (const text of intro.slice(-2)) expect(texts).toContain(text)
    // And then nothing has happened.
    expect([SCRIPT.quiet[0], SCRIPT.crossed[0]]).toContain(texts.at(-1))
  },
)
