import { expect, it } from "vitest"
import { createKids, KIDS, type Played } from "@/src/sound/band/kids"
import { PARTS, ROUND, type Part } from "@/src/sound/band/score"
import { MEMBERS, NEW_CREW, practise, type Crew } from "@/src/sim/crew"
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
/** From here on all of them play, and at the start of a round. */
const ALL_IN =
  ROUND * Math.ceil(Math.max(...NAMES.map((part) => KIDS[part].joins)) / ROUND)
const BEST = practise(
  NEW_CREW,
  Object.fromEntries(MEMBERS.map((who) => [who, 1e6])),
).crew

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

const listen = (steps: number, crew: Crew, stumblesAt?: number) => {
  const kids = createKids(randomFrom(3))
  const played: Played[] = []
  for (let step = 0; step < steps; step += 1) {
    if (step === stumblesAt) kids.stumble(step)
    played.push(...kids.play(step, crew))
  }
  return played
}

it("has each of them play better once they have leveled up", () => {
  const steps = ALL_IN + 3 * ROUND
  const [bad, good] = [NEW_CREW, BEST].map((crew) => listen(steps, crew))
  for (const part of NAMES) {
    const worst = rightIn(bad, part, ALL_IN, steps)
    const best = rightIn(good, part, ALL_IN + ROUND, steps)
    expect(worst, part).toBeLessThan(best)
    expect(best, part).toBeGreaterThan(0.9)
  }
})

it("has nobody get better by what another has learned", () => {
  const steps = ALL_IN + 3 * ROUND
  const nashOnly = { ...NEW_CREW, nash: BEST.nash }
  const played = listen(steps, nashOnly)
  const right = (part: Part) => rightIn(played, part, ALL_IN + ROUND, steps)
  expect(right("kazoo")).toBeGreaterThan(0.9)
  expect(right("recorder")).toBeLessThan(right("kazoo"))
})

it("has nobody play before they come in", () => {
  const played = listen(ALL_IN, NEW_CREW)
  for (const part of NAMES) {
    const first = played.find((each) => each.part === part)?.note[0]
    expect(first, part).toBeGreaterThan(KIDS[part].joins - 1)
  }
})

it("stops when something changes, and finds its way back", () => {
  const at = ALL_IN + 2
  const played = listen(at + ROUND, BEST, at)
  const heardIn = (from: number, to: number) =>
    played.filter(({ note }) => note[0] >= from && note[0] < to).length
  expect(heardIn(at + 1, at + 5)).toBe(0)
  expect(heardIn(at + 24, at + 32)).toBeGreaterThan(0)
})
