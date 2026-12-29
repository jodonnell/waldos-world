import { expect, it } from "vitest"
import { nameOf, REMARKS, SCRIPT } from "@/src/sim/lines"
import { interrupt, queue, SILENCE, stepsFor, stepTalk } from "@/src/sim/talk"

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

it("waits until a line has been said out loud", () => {
  const text = "HEY!"
  const long = stepsFor(text, {}) * 3
  expect(stepsFor(text, { [nameOf(text)]: long })).toBeGreaterThan(long)
  expect(stepsFor(text, { [nameOf(text)]: 1 })).toBe(stepsFor(text, {}))
})

it("has another name for the recording of each line", () => {
  const all = [SCRIPT, REMARKS].flatMap((each) =>
    Object.values(each).flatMap((texts): readonly string[] => texts),
  )
  expect(new Set(all.map(nameOf)).size).toBe(new Set(all).size)
  for (const text of all) expect(nameOf(text)).toMatch(/^[a-z0-9-]+$/)
})
