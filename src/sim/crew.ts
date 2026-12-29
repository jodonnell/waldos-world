/* The kids whom Waldo has hired: see docs/cast.md. Each gets better at one thing that you do. */

/** How much of its own thing each needs to see for level 2. After that it takes more and more. */
const FIRST = {
  /** Lead kazoo: bad guys that go down. */
  nash: 1,
  /** Pots: shots. */
  dot: 50,
  /** Toy piano: hits, once there are a few of them in a row. */
  winnie: 14,
  /** Recorder: how far you get in a life, as he hopes that it is over soon. */
  gus: 600,
  /** Second kazoo: jumps. */
  mo: 3,
  /** Third kazoo: dashes. */
  flo: 2,
  /** Low kazoo: hits on whoever is large. */
  tiny: 20,
  /** Anime: close calls. */
  dash: 1,
  /** Abstract: shots that hit nothing. */
  morgan: 25,
  /** Photorealistic: steps for which you hold still. */
  juno: 150,
  /** Weird: ducking, and lava even more. */
  benji: 1,
  /** Sounds: the noises that the bad guys make. */
  oscar: 5,
} as const

export type Member = keyof typeof FIRST
export const MEMBERS = Object.keys(FIRST) as Member[]
/** How much each has seen, in all lives together. */
export type Crew = Readonly<Record<Member, number>>
export type LevelUp = Readonly<{ who: Member; level: number }>

export const NEW_CREW = Object.fromEntries(
  MEMBERS.map((who) => [who, 0]),
) as Crew

export const BEST_LEVEL = 10
/** By how much of the first level each one after it is longer. */
const LONGER = 1

export const levelOf = (crew: Crew, who: Member): number => {
  let level = 1
  let left = crew[who]
  while (level < BEST_LEVEL) {
    left -= FIRST[who] * (1 + LONGER * (level - 1))
    if (left < 0) break
    level += 1
  }
  return level
}

/** They have seen more of what each of them learns from. */
export const practise = (
  before: Crew,
  deeds: Readonly<Partial<Crew>>,
): { crew: Crew; levelUps: LevelUp[] } => {
  const crew = { ...before }
  const levelUps: LevelUp[] = []
  for (const who of MEMBERS) {
    crew[who] += deeds[who] ?? 0
    const level = levelOf(crew, who)
    if (level > levelOf(before, who)) levelUps.push({ who, level })
  }
  return { crew, levelUps }
}
