import { LEVEL } from "@/src/sim/level"
import { PAGE_WIDTH } from "@/src/sim/terrain"

/** How much larger than the page everything is seen, with nobody to fight. */
const NEAREST = 1.3
/** What there is around the two in a fight, both sides taken together. */
const ROOM = 340
/** The player is seen this far from the left, as what comes is on the right. */
const PLAYER_AT = 0.36

export type Seen = Readonly<{ left: number; zoom: number }>

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

/** Follows the player, and keeps whoever is being fought in sight as well. */
export const createCamera = () => {
  let seen: Seen | null = null
  let last = 0

  return (
    player: number,
    /** Where it is, if there is one. */
    foe: number | "everywhere" | null,
    seconds: number,
  ): Seen => {
    // One that is as large as the page is seen best from its middle, and from afar.
    const isHuge = foe === "everywhere"
    const beast = isHuge ? (LEVEL.arena.left + LEVEL.arena.right) / 2 : foe
    const apart = beast === null ? 0 : Math.abs(beast - player)
    const zoom =
      beast === null
        ? NEAREST
        : isHuge
          ? 1
          : clamp(PAGE_WIDTH / (apart + ROOM), 1, NEAREST)
    const wide = PAGE_WIDTH / zoom
    const left =
      beast === null
        ? player - wide * PLAYER_AT
        : (player + beast) / 2 - wide / 2
    const start = beast === null ? LEVEL.left : LEVEL.arena.left
    const to = {
      zoom,
      left: clamp(left, start, LEVEL.arena.right - wide),
    }

    const passed = Math.max(0, seconds - last)
    last = seconds
    if (!seen || Math.abs(to.left - seen.left) > PAGE_WIDTH) {
      seen = to
      return seen
    }
    // Zooming is slower than following, so that it isn't noticed much.
    const follow = 1 - Math.exp(-passed * (beast === null ? 9 : 5))
    const near = seen.zoom + (zoom - seen.zoom) * (1 - Math.exp(-passed * 4))
    seen = {
      zoom: near,
      left: clamp(
        seen.left + (to.left - seen.left) * follow,
        LEVEL.left,
        LEVEL.arena.right - PAGE_WIDTH / near,
      ),
    }
    return seen
  }
}
