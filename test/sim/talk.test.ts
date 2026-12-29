import { expect, it } from "vitest"
import { interrupt, queue, SILENCE, stepTalk } from "@/src/sim/talk"

const hear = (talk = SILENCE, from = 0, steps = 2000) => {
  const heard: string[] = []
  let now = talk
  for (let step = from; step < from + steps; step += 1) {
    now = stepTalk(now, step)
    const text = now.said?.text
    if (text && text !== heard[heard.length - 1]) heard.push(text)
  }
  return { heard, talk: now }
}

it("says one line after another, and is then quiet", () => {
  const { heard, talk } = hear(queue(SILENCE, ["one", "two"]))
  expect(heard).toEqual(["one", "two"])
  expect(talk.said).toBeNull()
})

it("takes longer over a longer line", () => {
  const stepsOf = (text: string) => {
    let talk = stepTalk(queue(SILENCE, [text]), 0)
    let step = 0
    while (talk.said) talk = stepTalk(talk, (step += 1))
    return step
  }
  expect(stepsOf("a much longer line than that")).toBeGreaterThan(stepsOf("a"))
})

it("drops what it was going to say when interrupted", () => {
  const talk = stepTalk(queue(SILENCE, ["one", "two"]), 0)
  expect(talk.said?.text).toBe("one")
  expect(hear(interrupt(["no wait"], 1), 1).heard).toEqual(["no wait"])
})
