type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** Whether it is still the same thing, and not another one in its place. */
const isSame = (before: Fields, now: Fields) =>
  before.id === now.id &&
  before.slot === now.slot &&
  before.kind === now.kind &&
  // What it does has begun anew.
  !(Number(now.t) < Number(before.t))

/**
 * What is between two steps. Numbers go over into each other. Things in a list do so if they
 * can be told apart, or while nothing is added to them or taken away.
 */
export const blend = <Value>(
  before: Value,
  now: Value,
  alpha: number,
): Value => {
  if (typeof before === "number" && typeof now === "number") {
    return (before + (now - before) * alpha) as Value
  }
  if (Array.isArray(before) && Array.isArray(now)) {
    const known = new Map(
      before.flatMap((each) =>
        isObject(each) && "id" in each ? [[each.id, each] as const] : [],
      ),
    )
    return now.map((each, index) => {
      if (isObject(each) && "id" in each) {
        return blend(known.get(each.id), each, alpha)
      }
      return before.length === now.length
        ? blend(before[index], each, alpha)
        : each
    }) as Value
  }
  if (isObject(before) && isObject(now)) {
    if (!isSame(before, now)) return now
    return Object.fromEntries(
      Object.entries(now).map(([key, value]) => [
        key,
        key in before ? blend(before[key], value, alpha) : value,
      ]),
    ) as Value
  }
  return now
}
