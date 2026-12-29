/**
 * What is between two steps. Numbers go over into each other; lists only while nothing is
 * added to them or taken away.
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
    if (before.length !== now.length) return now
    return now.map((each, index) => blend(before[index], each, alpha)) as Value
  }
  if (before && now && typeof before === "object" && typeof now === "object") {
    const was = before as Record<string, unknown>
    return Object.fromEntries(
      Object.entries(now).map(([key, value]) => [
        key,
        key in was ? blend(was[key], value, alpha) : value,
      ]),
    ) as Value
  }
  return now
}
