import { expect, it } from "vitest"
import { REMARKS, SCRIPT } from "@/src/sim/lines"
import { LINES } from "@/src/voice/script"

it("has everything that Waldo says to be read, and all of it once", () => {
  const all = [SCRIPT, REMARKS].flatMap((each) =>
    Object.values(each).flatMap((texts): readonly string[] => texts),
  )
  expect(LINES.map(({ text }) => text).toSorted()).toEqual(all.toSorted())
})
