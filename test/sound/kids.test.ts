import { expect, it } from "vitest"
import { createKids, KIDS, type Played } from "@/src/sound/band/kids"
import { PARTS, ROUND, type Part } from "@/src/sound/band/score"
import { randomBelow, seedRandom } from "@/src/sim/random"

const PRECISE = 2 ** 20
const randomFrom = (seed: number) => {
  let random = seedRandom(seed)
  return () => {
    const drawn = randomBelow(random, PRECISE)
    random = drawn.random
    return drawn.value / PRECISE
  }
}
const NAMES = Object.keys(KIDS) as Part[]
const allLearned = Math.max(
  ...NAMES.map((part) => KIDS[part].joins + KIDS[part].learns),
)

/** The share of its notes that a part gets right in some rounds. */
const rightIn = (
  played: readonly Played[],
  part: Part,
  from: number,
  to: number,
) => {
  const due = []
  for (let round = 0; round * ROUND < to; round += 1) {
    for (const [at, pitch] of PARTS[part]) {
      const step = round * ROUND + at
      if (step >= from && step < to) due.push({ step, pitch })
    }
  }
  const right = due.filter(({ step, pitch }) =>
    played.some(
      ({ part: who, note: [at, heard] }) =>
        who === part &&
        Math.abs(at - step) < 0.6 &&
        Math.abs(heard - pitch) < 0.5,
    ),
  )
  return right.length / due.length
}

const listen = (steps: number, stumblesAt?: number) => {
  const kids = createKids(randomFrom(3))
  const played: Played[] = []
  for (let step = 0; step < steps; step += 1) {
    if (step === stumblesAt) kids.stumble(step)
    played.push(...kids.play(step))
  }
  return played
}

it("has each of them get better at it", () => {
  const played = listen(allLearned + 2 * ROUND)
  for (const part of NAMES) {
    const { joins } = KIDS[part]
    const first = rightIn(played, part, joins, joins + ROUND / 2)
    const last = rightIn(played, part, allLearned, allLearned + ROUND)
    expect(first, part).toBeLessThan(last)
    expect(last, part).toBeGreaterThan(0.9)
  }
})

it("has nobody play before they come in", () => {
  const played = listen(allLearned)
  for (const part of NAMES) {
    const first = played.find((each) => each.part === part)?.note[0]
    expect(first, part).toBeGreaterThan(KIDS[part].joins - 1)
  }
})

it("stops when something changes, and finds its way back", () => {
  const at = Math.ceil(allLearned / ROUND) * ROUND + 2
  const played = listen(at + ROUND, at)
  const heardIn = (from: number, to: number) =>
    played.filter(({ note }) => note[0] >= from && note[0] < to).length
  expect(heardIn(at + 1, at + 5)).toBe(0)
  expect(heardIn(at + 24, at + 32)).toBeGreaterThan(0)
})
