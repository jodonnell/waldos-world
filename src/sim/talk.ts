import { nameOf } from "./lines"
/** How many steps each line takes that is recorded. The page for that writes it. */
import SPOKEN from "./spoken.json"

const LEAST_STEPS = 30
const STEPS_PER_LETTER = 2.4

type Said = Readonly<{ text: string; since: number }>

/** What Waldo is saying now, and what he will say after it. */
export type Talk = Readonly<{ said: Said | null; next: readonly string[] }>

export const SILENCE: Talk = { said: null, next: [] }

/** Until he goes on, once he has said it out loud. */
const BREATH_STEPS = 12

/** For how long a line stays, which is at least as long as it takes to say it. */
export const stepsFor = (
  text: string,
  spoken: Readonly<Record<string, number>> = SPOKEN,
) =>
  Math.max(
    LEAST_STEPS + text.length * STEPS_PER_LETTER,
    (spoken[nameOf(text)] ?? 0) + BREATH_STEPS,
  )

/** He says them faster than he waits, so that there is time to read. */
export const lettersSaid = ({ text, since }: Said, step: number): number =>
  Math.min(text.length, Math.floor((step - since) / 2) + 1)

export const queue = (talk: Talk, texts: readonly string[]): Talk => ({
  ...talk,
  next: [...talk.next, ...texts],
})

/** Says it once he has finished his line, and nothing else of what he was going to say. */
export const follow = (talk: Talk, texts: readonly string[]): Talk => ({
  ...talk,
  next: texts,
})

/** Says it at once, and nothing of what he was going to say. */
export const interrupt = (
  [text, ...next]: readonly string[],
  step: number,
): Talk => ({ said: text ? { text, since: step } : null, next })

export const stepTalk = (talk: Talk, step: number): Talk => {
  const { said } = talk
  if (said && step - said.since < stepsFor(said.text)) return talk
  const [text, ...next] = talk.next
  return { said: text ? { text, since: step } : null, next }
}
