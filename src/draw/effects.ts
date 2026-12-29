import { grown } from "@/src/sim/evolve"
import type { Game, Impact } from "@/src/sim/game"
import { goonBox, type Goon } from "@/src/sim/goon"
import { turnsOf } from "./creatures"
import { goonDoodle } from "./doodle/foes"
import {
  burst,
  INK,
  line,
  place,
  spread,
  type Point,
  type Stroke,
} from "./doodle/strokes"

/** Something that flies about for a moment and is gone. */
type Bit = Readonly<{
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  age: number
  life: number
  spin: number
  /** Whether it flies behind the player. */
  isBehind: boolean
  /** The doodle around 0, 0, at a part of its life from 0 to 1. */
  doodle: (part: number) => readonly Stroke[]
  /** The bad guy that is thrown, if the kids had drawn it, and where its middle was. */
  goon?: Goon
  middle?: number
}>

const BLUE = "#2a9fdc"
/** So little of a change that it has only begun. */
const JUST = 0.005
const SMOKE = "#77778a"
const CRAYONS = ["#e4572e", "#f7c325", "#2f8a45", "#3f6bff", "#b48af5"]

const blob = (size: number, color: string, fill = color): Stroke => ({
  ...line(
    Array.from({ length: 9 }, (_, index): Point => {
      const angle = (index / 8) * Math.PI * 2
      return [Math.cos(angle) * size, Math.sin(angle) * size]
    }),
    color,
    2,
    fill,
  ),
  wobble: 0.6,
})

/** Shows what shots do to things. It is told of each step of the game. */
export const createEffects = () => {
  let bits: Bit[] = []
  let shake = 0
  let count = 0

  const add = (bit: Partial<Bit> & Pick<Bit, "x" | "y" | "life" | "doodle">) =>
    bits.push({
      vx: 0,
      vy: 0,
      gravity: 0,
      age: 0,
      spin: 0,
      isBehind: false,
      ...bit,
    })
  const next = () => spread((count += 1))

  /** Lines that shoot out all around, and are thrown further as they go. */
  const rays = (
    { x, y }: Impact,
    size: number,
    many: number,
    color: string,
  ) => {
    const from = next() * 6
    add({
      x,
      y,
      life: 7,
      doodle: (part) =>
        Array.from({ length: many }, (_, index) => {
          const angle = from + (index / many) * Math.PI * 2
          const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
          const near = size * (0.6 + part * 0.7)
          const far = size * (1.1 + part * 0.8)
          return line(
            [
              [cos * near, sin * near],
              [cos * far, sin * far],
            ],
            color,
            2.6,
          )
        }),
    })
  }

  /** Drops that spray back to where the shot came from. */
  const spray = (
    { x, y, vx, vy }: Impact,
    many: number,
    color: string,
    speed = 5,
  ) => {
    const back = Math.atan2(-vy, -vx)
    for (let i = 0; i < many; i += 1) {
      const angle = back + (next() - 0.5) * 2.2
      const fast = speed * (0.5 + next())
      const size = 2 + next() * 3
      add({
        x,
        y,
        vx: Math.cos(angle) * fast,
        vy: Math.sin(angle) * fast - 2.5,
        gravity: 0.38,
        life: 22 + next() * 10,
        doodle: (part) => [blob(size * (1 - part * 0.6), color)],
      })
    }
  }

  const smoke = ({ x, y }: Impact, many: number, color: string) => {
    for (let i = 0; i < many; i += 1) {
      const size = 6 + next() * 6
      add({
        x: x + (next() - 0.5) * 20,
        y,
        vx: (next() - 0.5) * 1.6,
        vy: -1.4 - next() * 1.6,
        life: 22 + next() * 12,
        doodle: (part) => [
          { ...blob(size * (0.6 + part), color, "#ffffff"), width: 1.8 },
        ],
      })
    }
  }

  const star = ({ x, y }: Impact, size: number, life: number, color = INK) => {
    const seed = (count += 1)
    add({
      x,
      y,
      life,
      doodle: (part) => [burst(size * (1 - part * 0.35), seed, color)],
    })
  }

  /** It is loaded with crayons, and throws out what is left of them. */
  const stub = ({ player: { x, y, facing } }: Game) => {
    const color = CRAYONS[(count += 1) % CRAYONS.length]
    add({
      x: x + facing * 26,
      y: y - 62,
      vx: -facing * (2 + next() * 2.5),
      vy: -6 - next() * 3,
      gravity: 0.5,
      life: 34,
      isBehind: true,
      spin: -facing * (0.25 + next() * 0.2),
      doodle: () => [
        {
          ...line(
            [
              [-9, -4],
              [5, -4],
              [11, 0],
              [5, 4],
              [-9, 4],
              [-9, -4],
            ],
            INK,
            2,
            color,
          ),
          wobble: 0.4,
        },
      ],
    })
  }

  const show = (impact: Impact, { seen }: Game) => {
    const isWater = impact.weapon === "water"
    const { kind, goon, vx, vy } = impact
    if (kind === "hit") {
      star(impact, isWater ? 24 : 27, 5, isWater ? BLUE : INK)
      rays(impact, 24, 5, isWater ? BLUE : INK)
      spray(impact, isWater ? 6 : 4, isWater ? BLUE : INK)
      shake = Math.max(shake, 3)
    } else if (kind === "down" && goon) {
      star(impact, 58, 8)
      rays(impact, 52, 9, INK)
      spray(impact, 9, INK, 8)
      const middle = goonBox(goon).height / 2
      const side = Math.sign(Math.round(vx)) || goon.facing * -1
      const isWaldos = turnsOf(`${goon.kind} ${goon.min}`, goon, seen) === 0
      const doodle = isWaldos ? goonDoodle(goon, 0, seen, true) : []
      add({
        x: goon.x,
        y: goon.y - middle,
        vx: side * 7,
        vy: -13,
        gravity: 0.75,
        life: 75,
        ...(isWaldos ? {} : { goon, middle }),
        spin: side * 0.21,
        // He turns around his middle, and not around his feet.
        doodle: () => place(doodle, [0, middle], { flip: goon.facing < 0 }),
      })
      shake = Math.max(shake, 10)
    } else if (kind === "burnUp") {
      star(impact, 15, 4, "#f08a1d")
      smoke(impact, 2, SMOKE)
    } else if (kind === "sizzle") {
      smoke(impact, 5, BLUE)
      spray(impact, 5, BLUE)
    } else if (kind === "ground") {
      const color = isWater ? BLUE : INK
      rays(impact, 12, 5, color)
      spray({ ...impact, vx: vx * 0.2, vy: Math.abs(vy) }, 3, color, 4)
    }
  }

  return {
    see(game: Game) {
      shake *= 0.82
      // While all holds still, what was just hit does too.
      if (game.freeze === 0 || game.impacts.length > 0) {
        bits = bits
          .map((bit) => ({
            ...bit,
            x: bit.x + bit.vx,
            y: bit.y + bit.vy,
            vy: bit.vy + bit.gravity,
            age: bit.age + 1,
          }))
          .filter(({ age, life }) => age < life)
      }
      for (const impact of game.impacts) show(impact, game)
      if (game.events.includes("shoot")) {
        shake = Math.max(shake, 1.4)
        if (game.weapon === "bullet") stub(game)
      }
      if (game.events.includes("evolve")) {
        shake = Math.max(shake, 8)
        for (const foe of [
          ...game.goons,
          ...(game.beast ? [game.beast] : []),
        ]) {
          // Only those that have just changed.
          if (grown(game.seen, foe.kind) % 1 > JUST) continue
          const y = foe === game.beast ? foe.y : foe.y - 40
          const impact: Impact = {
            kind: "hit",
            weapon: "bullet",
            x: foe.x,
            y,
            vx: 0,
            vy: 1,
          }
          star(impact, 110, 9, "#f2a52e")
          rays(impact, 90, 14, "#f2a52e")
          smoke(impact, 6, "#b48af5")
        }
      }
      if (game.events.includes("hurt")) shake = 10
      if (game.events.includes("reel")) shake = 9
      if (game.events.includes("slam")) shake = Math.max(shake, 9)
      if (game.events.includes("crash")) shake = 14
      if (game.events.includes("smack")) shake = Math.max(shake, 7)
      if (game.events.includes("chomp")) shake = 13
      if (game.events.includes("bleugh")) shake = 16
      if (game.beast?.mood === "beam") shake = Math.max(shake, 6)
      if (game.events.includes("win")) shake = 16
    },
    strokes: (behind = false): Stroke[] =>
      bits
        .filter(({ isBehind }) => isBehind === behind)
        .flatMap(({ x, y, age, life, spin, doodle }) =>
          place(doodle(age / life), [x, y], { turn: spin * age }),
        ),
    /** The bad guys that fly off, as the kids had drawn them. */
    tossed: () =>
      bits.flatMap(({ goon, middle = 0, x, y, spin, age }) =>
        goon ? [{ goon, middle, x, y, turn: spin * age }] : [],
      ),
    /** How far the page is thrown off its place. */
    shake: () => shake,
  }
}
