import { describe, expect, it } from "vitest"
import { atDuel, createGame, stepGame, type Game } from "@/src/sim/game"
import { DUELISTS } from "@/src/sim/beast"
import {
  healthOf,
  hitDuel,
  makerOf,
  ROUNDS,
  targetsOf,
  TIGERS,
} from "@/src/sim/duels"
import { NO_INPUT, type Input } from "@/src/sim/input"
import { LEVEL } from "@/src/sim/level"
import { REMARKS, SCRIPT } from "@/src/sim/lines"
import { HALF_WIDTH, HEARTS, withHearts } from "@/src/sim/player"
import { GROUND_Y, PAGE_WIDTH } from "@/src/sim/terrain"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { botInput } from "./bot"

const HOPPER = LEVEL.goons.find(({ kind }) => kind === "hopper")!
const MINUTE = 60 * STEPS_PER_SECOND

/** Goes on until something is so. */
const until = (
  game: Game,
  input: (game: Game) => Input,
  done: (game: Game) => boolean,
  most = 15 * MINUTE,
) => {
  let now = game
  for (let i = 0; !done(now); i += 1) {
    if (i > most) {
      throw new Error(`stuck at ${now.player.x}, ${now.beast?.mood}`)
    }
    now = stepGame(now, input(now))
  }
  return now
}
const nothing = () => NO_INPUT
const place = (game: Game, x: number): Game => ({
  ...game,
  player: { ...game.player, x },
})
const weak = (game: Game): Game => ({
  ...game,
  player: { ...game.player, hp: 1, safe: 0 },
})

describe("the first minute", () => {
  it("can be finished, and always goes the same way for a seed", () => {
    const finish = () =>
      until(createGame(1), botInput, ({ phase }) => phase === "won")
    const game = finish()
    expect(game.duel!.name).toBe(game.tigers.all)
    expect(finish()).toEqual(game)
  })

  it.each([2, 3, 4, 5])("can be finished with seed %s too", (seed) => {
    until(createGame(seed), botInput, ({ phase }) => phase === "won")
  })

  it("starts again after it is won", () => {
    const won = until(createGame(1), botInput, ({ phase }) => phase === "won")
    const isDone = ({ talk }: Game) => !talk.said && talk.next.length === 0
    const quiet = until(won, nothing, isDone)
    const again = stepGame(quiet, { ...NO_INPUT, jump: true })
    expect(again.phase).toBe("playing")
    expect(again.beast).toBeNull()
  })
})

describe.each(TIGERS)("a duel with the %s", (name) => {
  const begun = () => atDuel(createGame(1), name)
  const tired = (game: Game): Game => {
    let { duel } = game
    for (let i = 0; i < 20; i += 1) {
      const [target] = targetsOf(duel!)
      if (target) duel = hitDuel(duel!, target.id)
    }
    return { ...game, duel }
  }

  it("is hurt by shots, and hurts who stands still", () => {
    const shoot = () => ({ ...NO_INPUT, up: true, shoot: true })
    const middle = (LEVEL.arena.left + LEVEL.arena.right) / 2
    const start = place(begun(), middle)
    const later = until(start, shoot, ({ events }) => events.includes("hit"))
    expect(healthOf(later.duel!)).toBeLessThan(healthOf(start.duel!))
    until(start, nothing, ({ player }) => player.hp < start.player.hp)
  })

  it("begins again, the same one, for who dies in it", () => {
    const start = begun()
    const back = until(
      weak(tired(start)),
      nothing,
      ({ phase, step, phaseSince }) =>
        phase === "playing" && step === phaseSince && step > start.step,
    )
    expect(back.player.hp).toBe(HEARTS.hard)
    expect(back.beast).toBeNull()
    expect(back.duel!.name).toBe(name)
    expect(healthOf(back.duel!)).toBe(1)
    expect(back.player.x).toBeGreaterThan(LEVEL.arena.left)
  })

  it("begins without what is told on the way there", () => {
    const start = stepGame(begun(), NO_INPUT)
    expect(start.player.x).toBeGreaterThan(LEVEL.arena.left)
    const onTheWay: readonly string[] = [...SCRIPT.intro, ...SCRIPT.lake]
    until(start, nothing, ({ talk, step }) => {
      expect(onTheWay).not.toContain(talk.said?.text)
      return step > STEPS_PER_SECOND
    })
  })

  it("can be won, and then comes the next round, or the end", () => {
    const isOver = ({ beast, duel, phase }: Game) =>
      beast !== null || duel?.name !== name || phase === "won"
    const after = until(begun(), botInput, isOver)
    const next = ROUNDS[ROUNDS.indexOf(makerOf(name)) + 1]
    if (!next) return expect(after.phase).toBe("won")
    if (next === "all") return expect(after.duel!.name).toBe(after.tigers.all)
    expect(after.beast?.artist).toBe(next)
    expect(after.duel).toBeNull()
  })
})

describe("the duel of a game", () => {
  it("comes once the last of the other tigers is beaten", () => {
    const seen: Game[] = []
    const game = until(createGame(1), botInput, (now) => {
      seen.push(now)
      return now.duel !== null
    })
    expect(seen.at(-2)!.beast?.artist).toBe(DUELISTS[0])
    expect(game.duel!.name).toBe(game.tigers[DUELISTS[0]])
    expect(game.beast).toBeNull()
    expect(game.phase).toBe("playing")
  })

  it("is with one of each kid's by chance, and with all sooner or later", () => {
    const seeds = Array.from({ length: 20 }, (_, seed) => seed)
    const drawn = seeds.map((seed) => createGame(seed).tigers)
    expect(new Set(drawn.flatMap((each) => Object.values(each)))).toEqual(
      new Set(TIGERS),
    )
    for (const tigers of drawn) {
      for (const round of ROUNDS) expect(makerOf(tigers[round])).toBe(round)
    }
    expect(createGame(3).tigers).toEqual(createGame(3).tigers)
  })

  it("is followed by the next kid's", () => {
    const last = DUELISTS.at(-1)!
    const game = until(
      atDuel(createGame(1), TIGERS[0]),
      botInput,
      ({ duel, tigers }) => duel !== null && duel.name === tigers[last],
    )
    expect(game.duel!.name).toBe(game.tigers[last])
  })

  it("can take away the ground, and give other things to stand on", () => {
    const { left } = LEVEL.arena
    const isNew = (from: number) => from > left - PAGE_WIDTH / 2 && from < left
    const flooded = until(
      atDuel(createGame(1), "eater"),
      botInput,
      ({ terrain }) =>
        terrain.platforms.some((each) => each.left > left) &&
        terrain.pits.some((each) => isNew(each.left)),
    )
    expect(flooded.duel).not.toBeNull()
  })
})

describe("shooting", () => {
  it("goes up beside the head, on the side that he looks to", () => {
    const up = { ...NO_INPUT, up: true, shoot: true }
    const right = stepGame(createGame(1), up)
    expect(right.shots[0].x).toBeGreaterThan(right.player.x + HALF_WIDTH)
    const turned = stepGame(createGame(1), { ...NO_INPUT, left: true })
    const left = stepGame(turned, up)
    expect(left.shots[0].x).toBeLessThan(left.player.x - HALF_WIDTH)
  })

  it("goes on while it is held, and kills a bad guy", () => {
    const start = place(createGame(1), HOPPER.min - 100)
    const count = start.goons.length
    until(
      start,
      () => ({ ...NO_INPUT, shoot: true }),
      ({ goons }) => goons.length < count,
      MINUTE,
    )
  })
})

describe("hitting something", () => {
  const shooting = () => ({ ...NO_INPUT, shoot: true })
  const near = () => place(createGame(1), HOPPER.min - 100)

  it("knocks a bad guy back, and tells where he was hit", () => {
    let before = near()
    const game = until(
      before,
      (now) => {
        before = now
        return shooting()
      },
      ({ impacts }) => impacts.some(({ kind }) => kind === "hit"),
      MINUTE,
    )
    const hurt = game.goons.findIndex((goon) => goon.hurt > 0)
    expect(game.goons[hurt].x).toBeGreaterThan(before.goons[hurt].x)
    expect(game.impacts[0].y).toBeLessThan(GROUND_Y)
  })

  it("holds everything still for a moment when one goes down", () => {
    const down = until(
      near(),
      shooting,
      ({ impacts }) => impacts.some(({ kind }) => kind === "down"),
      MINUTE,
    )
    const next = stepGame(down, { ...NO_INPUT, right: true })
    expect(next.player.x).toBe(down.player.x)
    expect(next.shots).toEqual(down.shots)
    const later = until(
      next,
      () => ({ ...NO_INPUT, right: true }),
      (game) => game.player.x > down.player.x,
      MINUTE,
    )
    expect(later.step - down.step).toBeLessThan(STEPS_PER_SECOND / 4)
  })

  it("doesn't reach a bad guy who is still far out of sight", () => {
    const start = place(createGame(1), HOPPER.x - PAGE_WIDTH)
    let game = start
    for (let i = 0; i < 3 * STEPS_PER_SECOND; i += 1) {
      game = stepGame(game, shooting())
    }
    const { hp } = start.goons.find(({ kind }) => kind === "hopper")!
    expect(game.goons.find(({ kind }) => kind === "hopper")?.hp).toBe(hp)
  })

  it("shoots down what is thrown, but not a shaking of the ground", () => {
    const after = (kind: "spiky" | "wave") => {
      const start = createGame(1)
      const { x, y } = start.player
      const fire = { kind, x: x + 200, y: y - 50, vx: 0, vy: 0, life: 500 }
      let game: Game = { ...start, fires: [fire] }
      for (let i = 0; i < 20; i += 1) game = stepGame(game, shooting())
      return game.fires.length
    }
    expect(after("spiky")).toBe(0)
    expect(after("wave")).toBe(1)
  })

  it("tells where a shot ends in the ground", () => {
    until(
      createGame(1),
      () => ({ ...NO_INPUT, shoot: true, lock: true, down: true, right: true }),
      ({ impacts }) => impacts.some(({ kind }) => kind === "ground"),
      MINUTE,
    )
  })
})

describe("Waldo's rules", () => {
  it("keeps nobody waiting for long at the lake, whatever he was saying", () => {
    const edge = LEVEL.lake.left - 60
    const there = until(
      createGame(1),
      botInput,
      ({ player }) => player.x > edge,
    )
    const heard = new Set<string | undefined>()
    until(
      there,
      (game) => {
        heard.add(game.talk.said?.text)
        return botInput(game)
      },
      ({ terrain }) => terrain.platforms.length > LEVEL.ledges.length,
      4 * STEPS_PER_SECOND,
    )
    // How far he gets depends on how slowly he says it.
    const [first, ...others] = heard
    expect(first).toBe(SCRIPT.lake[0])
    for (const text of others) expect(SCRIPT.rocks).toContain(text)
  })

  it("draws the rocks only after he says there's no way across", () => {
    const start = place(createGame(1), LEVEL.tells.lake + 1)
    const { length } = start.terrain.platforms
    const game = until(
      start,
      nothing,
      ({ terrain }) => terrain.platforms.length > length,
      MINUTE,
    )
    expect(game.terrain.platforms).toHaveLength(length + LEVEL.rocks.length)
  })

  it("draws the rocks even if he was interrupted", () => {
    const start = stepGame(place(createGame(1), LEVEL.tells.lake + 1), NO_INPUT)
    const burnt = place(start, (LEVEL.lake.left + LEVEL.lake.right) / 2)
    const { length } = start.terrain.platforms
    until(
      burnt,
      nothing,
      ({ terrain }) => terrain.platforms.length > length,
      MINUTE,
    )
  })

  it("asks what is taking so long when nobody does anything", () => {
    until(
      createGame(1),
      nothing,
      ({ talk }) => talk.said?.text === REMARKS.idle[0],
      MINUTE,
    )
  })
})

describe("the beam", () => {
  it("hurts who stands in it, and not who ducks", () => {
    const start = until(
      createGame(1),
      botInput,
      ({ beast }) => beast?.mood === "beam",
    )
    const { hp } = start.player
    const safe = { ...start.player, safe: 0 }
    const under = (input: Input) =>
      until(
        { ...start, player: safe },
        () => input,
        ({ beast }) => beast?.mood !== "beam",
      ).player.hp
    expect(under(NO_INPUT)).toBeLessThan(hp)
    expect(under({ ...NO_INPUT, down: true })).toBe(hp)
  })
})

describe("the grass", () => {
  it("lets shots through where the tiger hides", () => {
    const hiding = until(
      createGame(1),
      botInput,
      ({ beast }) => beast?.mood === "stalk",
    )
    const beast = { ...hiding.beast!, x: hiding.player.x + 300, facing: -1 }
    const player = { ...hiding.player, facing: 1, aim: { x: 1, y: 0 } }
    const start = { ...hiding, beast, player, shots: [], reload: 0 } as Game
    const shot = until(
      stepGame(start, { ...NO_INPUT, shoot: true }),
      nothing,
      ({ shots, player: { x } }) => shots.length === 0 || shots[0].x > x + 420,
    )
    expect(shot.shots).toHaveLength(1)
  })
})

describe("dying", () => {
  const dies = ({ player, ...game }: Game) =>
    until(
      { ...game, player: { ...player, hp: 0 } },
      nothing,
      ({ phase }) => phase === "dead",
    )
  const inLava = (game: Game) =>
    place(game, (LEVEL.pits[0].left + LEVEL.pits[0].right) / 2)

  it("lava only throws out whoever is invincible", () => {
    const start = inLava(weak(createGame(1)))
    const invincible = { ...NO_INPUT, isInvincible: true }
    const burnt = until(
      start,
      () => invincible,
      ({ events }) => events.includes("hurt"),
    )
    expect(burnt.player.hp).toBe(1)
    expect(burnt.player.vy).toBeLessThan(0)
    expect(burnt.phase).toBe("playing")
  })

  it("lava takes a heart and throws you out", () => {
    const start = inLava(createGame(1))
    const burnt = until(start, nothing, ({ player }) => player.hp < HEARTS.hard)
    expect(burnt.player.hp).toBe(HEARTS.hard - 1)
    expect(burnt.player.vy).toBeLessThan(0)
  })

  it("goes back to the last checkpoint with all hearts", () => {
    const [, second] = LEVEL.checkpoints
    const there = stepGame(place(createGame(1), second + 1), NO_INPUT)
    const dead = dies(there)
    const back = until(dead, nothing, ({ phase }) => phase === "playing")
    expect(back.player.x).toBe(second)
    expect(back.player.hp).toBe(HEARTS.hard)
  })

  it.each(LEVEL.checkpoints.slice(1))(
    "has nobody behind whoever comes back at %i, but all that are ahead",
    (checkpoint) => {
      const there = stepGame(place(createGame(1), checkpoint + 1), NO_INPUT)
      const dead = dies(there)
      const back = until(dead, nothing, ({ phase }) => phase === "playing")
      expect(back.goons.map(({ min }) => min)).toEqual(
        LEVEL.goons.filter(({ max }) => max > checkpoint).map(({ min }) => min),
      )
    },
  )

  it("at the tiger, comes back outside the arena, before it is drawn", () => {
    const fighting = until(
      createGame(1),
      botInput,
      ({ beast }) => beast?.mood === "prowl",
    )
    const dead = until(weak(fighting), nothing, ({ phase }) => phase === "dead")
    const back = until(dead, nothing, ({ phase }) => phase === "playing")
    const after = stepGame(back, NO_INPUT)
    expect(after.beast).toBeNull()
    expect(after.player.x).toBeLessThan(LEVEL.arena.left)
  })

  it.each(["anime", "real"] as const)(
    "comes back to the %s one, as it was at first, without those before it",
    (artist) => {
      const isIts = ({ beast }: Game) => beast?.artist === artist
      const start = until(
        createGame(1),
        (game) => ({ ...botInput(game), isInvincible: true }),
        isIts,
      )
      const { beast } = start
      const hit = { ...start, beast: { ...beast!, hp: 1 } }
      const back = until(dies(hit), nothing, ({ phase }) => phase === "playing")
      expect(back.beast).toMatchObject({ artist, hp: beast!.hp })
      expect(back.player.x).toBeGreaterThan(LEVEL.arena.left)
      expect(back.player.x).toBeLessThan(back.beast!.x - 500)
      expect(back.player.hp).toBe(HEARTS.hard)
      expect(back.goons).toEqual([])
      // And then it goes on.
      until(back, nothing, ({ beast: now }) => now!.mood !== "redrawn")
    },
  )

  it("says something else each time", () => {
    const die = (game: Game) =>
      until(inLava(weak(game)), nothing, ({ phase }) => phase === "dead")
    const first = die(createGame(1))
    const back = until(first, nothing, ({ phase }) => phase === "playing")
    const second = die(back)
    expect(second.talk.said?.text).not.toBe(first.talk.said?.text)
  })
})

describe("who is invincible", () => {
  const invincible = () => ({ ...NO_INPUT, isInvincible: true })
  const isHurt = ({ events }: Game) => events.includes("hurt")

  it("flinches when hit, and keeps every heart", () => {
    const hit = until(weak(atDuel(createGame(1))), invincible, isHurt)
    expect(hit.player.hp).toBe(1)
    expect(hit.player.safe).toBeGreaterThan(0)
    expect(hit.phase).toBe("playing")
  })

  it("can be hurt again once it is switched off", () => {
    const hit = until(weak(atDuel(createGame(1))), invincible, isHurt)
    until(hit, nothing, ({ phase }) => phase === "dead")
  })

  it("is still idle when nothing is pressed", () => {
    expect(stepGame(createGame(1), invincible()).idle).toBe(
      stepGame(createGame(1), NO_INPUT).idle,
    )
  })
})

describe("how hard it is", () => {
  const as = (game: Game, hearts: number): Game => ({
    ...game,
    player: withHearts(game.player, hearts),
  })

  it("begins with all of its hearts, of which there are more if it is easier", () => {
    expect(as(createGame(1), HEARTS.normal).player.hp).toBe(HEARTS.normal)
    expect(HEARTS.easy).toBeGreaterThan(HEARTS.normal)
    expect(HEARTS.normal).toBeGreaterThan(HEARTS.hard)
  })

  it("keeps the wounds if it is changed on the way, but kills nobody", () => {
    const { player } = createGame(1)
    const wounded = { ...withHearts(player, HEARTS.normal), hp: 1 }
    const lost = HEARTS.normal - 1
    expect(withHearts(wounded, HEARTS.easy).hp).toBe(HEARTS.easy - lost)
    expect(withHearts(wounded, HEARTS.hard).hp).toBe(1)
    expect(withHearts({ ...wounded, hp: 0 }, HEARTS.easy).hp).toBe(0)
  })

  it("stays as it is for whoever comes back", () => {
    const start = as(createGame(1), HEARTS.easy)
    const back = until(
      { ...start, player: { ...start.player, hp: 0 } },
      nothing,
      ({ phase, step, phaseSince }) =>
        phase === "playing" && step === phaseSince && step > 0,
    )
    expect(back.player.hp).toBe(HEARTS.easy)
  })

  it("stays as it is at a tiger, and in the house", () => {
    const start = as(createGame(1), HEARTS.easy)
    for (const boss of [undefined, "house"] as const) {
      expect(atDuel(start, boss).player.hp).toBe(HEARTS.easy)
    }
  })
})
