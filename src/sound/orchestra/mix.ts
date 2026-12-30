import type { Cue } from "@/src/sim/duel"
import { cueOf, makerOf } from "@/src/sim/duels"
import type { Game } from "@/src/sim/game"
import type { Part } from "./song"

/**
 * How far they have come: at first there is only a piano, then more and more join in, and at last
 * whoever is winning says who plays.
 */
export type Stage = "alone" | "together" | "all"
export type Moment = Readonly<{ stage: Stage } & Cue>
export type Mix = Readonly<Partial<Record<Part, number>>>

const ALONE: Mix = {
  tunePiano: 1,
  piano: 0.8,
  strings: 0.35,
  cello: 0.35,
  flute: 0.35,
  bass: 0.2,
  harp: 0.25,
}
const TOGETHER: Mix = {
  tunePiano: 0.55,
  tuneViolins: 0.75,
  piano: 0.75,
  strings: 0.8,
  cello: 0.8,
  bass: 0.6,
  flute: 0.65,
  harp: 0.55,
  choir: 0.35,
  celesta: 0.3,
  timpani: 0.3,
  cymbals: 0.4,
}
/** Each kid likes others best, but it is always the same song. */
const LEADS: Readonly<Record<NonNullable<Cue["lead"]>, Mix>> = {
  // The end of the last episode.
  anime: {
    tuneViolins: 1,
    tuneHorns: 0.85,
    highViolins: 0.8,
    strings: 0.9,
    piano: 0.55,
    bass: 1,
    choir: 0.4,
    harp: 0.4,
    timpani: 1,
    cymbals: 1,
  },
  // Music boxes and glass.
  abstract: {
    tuneCelesta: 0.9,
    celesta: 0.9,
    harp: 1,
    flute: 0.8,
    piano: 0.5,
    strings: 0.6,
    bass: 0.5,
    timpani: 0.35,
    cymbals: 0.4,
  },
  // Every single note is right.
  real: {
    tunePiano: 1,
    piano: 1,
    cello: 1,
    strings: 0.45,
    bass: 0.4,
  },
  // A choir from who knows where.
  weird: {
    tuneChoir: 1,
    choir: 0.8,
    flute: 1,
    cello: 0.8,
    strings: 0.65,
    harp: 0.7,
    bass: 0.7,
    timpani: 0.4,
    cymbals: 0.5,
  },
  all: {
    tuneViolins: 1,
    tuneHorns: 0.6,
    tuneChoir: 0.5,
    tunePiano: 0.4,
    highViolins: 0.9,
    piano: 0.7,
    strings: 1,
    cello: 0.9,
    bass: 1,
    flute: 0.8,
    choir: 0.7,
    harp: 0.7,
    celesta: 0.4,
    timpani: 0.9,
    cymbals: 0.9,
  },
}
/** These grow with how much is going on. */
const DRIVEN: readonly Part[] = ["timpani", "cymbals", "tuneHorns", "bass"]

/** What they are to play now, if it is their turn: from the first tiger on that is as large as the page. */
export const momentOf = ({
  level,
  phase,
  duel,
  beast,
}: Pick<Game, "level" | "phase" | "duel" | "beast">): Moment | null => {
  if (level !== 1) return null
  // Only the piano is left as he says goodbye.
  if (phase === "won") return { stage: "all", lead: "real", wild: 0 }
  const maker =
    duel && duel.name !== "house" ? makerOf(duel.name) : beast?.artist
  if (maker === "abstract") return { stage: "alone", lead: "real", wild: 0 }
  if (maker === "weird") return { stage: "together", lead: "all", wild: 0.5 }
  if (!duel || maker !== "all") return null
  return { stage: "all", ...(cueOf(duel) ?? { lead: "all", wild: 0.5 }) }
}

/** How loud each of them is, up to 1. Whoever isn't in it is silent. */
export const mixOf = ({ stage, lead, wild }: Moment): Mix => {
  if (lead === null) return {}
  if (stage !== "all") return stage === "alone" ? ALONE : TOGETHER
  const mix = { ...LEADS[lead] }
  for (const part of DRIVEN) {
    const much = mix[part]
    if (much) mix[part] = much * (0.45 + 0.55 * wild)
  }
  return mix
}
