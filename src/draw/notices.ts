import type { LevelUp } from "@/src/sim/crew"
import type { Game } from "@/src/sim/game"
import { PAGE_WIDTH } from "@/src/sim/terrain"
import { CARDS, faceOf } from "./crew"
import { FONT } from "./doodle/scenery"
import { INK, line, paint, place, type Point } from "./doodle/strokes"

/** For how many steps one is there, and how many it takes to come in and go. */
const STAYS = 165
const SLIDES = 12
/** So many are there at once. The others wait. */
const MOST = 3
const CARD = { width: 246, height: 74, gap: 8, top: 18, right: 14 }
/** Their colors, one after the other. */
const PAPERS = ["#fff3b8", "#d8f0ff", "#ffe0ea", "#e2f7d4"]

type Notice = Readonly<{ up: LevelUp; age: number; paper: string }>

/** Tells at the top right who has leveled up. */
export const createNotices = () => {
  let shown: readonly Notice[] = []
  let waiting: readonly LevelUp[] = []
  let count = 0

  return {
    see({ levelUps }: Game) {
      shown = shown
        .map((each) => ({ ...each, age: each.age + 1 }))
        .filter(({ age }) => age < STAYS)
      // Whoever is still waiting with one is only told of once, with the latest.
      const isNew = ({ who }: LevelUp) =>
        !levelUps.some((each) => each.who === who)
      waiting = [...waiting.filter(isNew), ...levelUps]
      if (shown.length >= MOST || waiting.length === 0) return
      const [up, ...others] = waiting
      waiting = others
      count += 1
      const paper = PAPERS[count % PAPERS.length]
      shown = [...shown, { up, age: 0, paper }]
    },
    /** Changes whenever there is something new to see. */
    key: () =>
      shown
        .map(({ up, age }) => {
          const isMoving = age <= SLIDES || age >= STAYS - SLIDES
          return `${up.who}${up.level}${isMoving ? age : ""}`
        })
        .join(),
    draw(context: CanvasRenderingContext2D, seed: number) {
      const { width, height, gap, top, right } = CARD
      shown.forEach(({ up: { who, level }, age, paper }, index) => {
        const { does, from } = CARDS[who]
        const part = Math.min(1, (age + 1) / SLIDES, (STAYS - age) / SLIDES)
        const out = (1 - part) ** 2 * (width + right + 10)
        const x = PAGE_WIDTH - right - width + out
        const y = top + index * (height + gap)
        const card: Point[] = [
          [0, 2],
          [width, 0],
          [width - 2, height],
          [3, height - 2],
          [0, 2],
        ]
        paint(context, place([line(card, INK, 3, paper)], [x, y]), seed, 3)
        paint(context, place(faceOf(who), [x + 34, y + 41]), seed + 3, 3)
        const write = (text: string, down: number, most: number) => {
          let size = most
          const room = width - 72
          do {
            context.font = `${size}px "${FONT}"`
            size -= 1
          } while (context.measureText(text).width > room)
          context.fillText(text, x + 66, y + down)
        }
        context.fillStyle = INK
        write(`${who.toUpperCase()} LEVELED UP!`, 27, 19)
        write(`${does} level ${level}`, 48, 17)
        context.fillStyle = "#77778a"
        write(from, 65, 12)
      })
    },
  }
}
