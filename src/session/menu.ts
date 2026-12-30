import type { Level } from "@/src/sim/game"
import type { Difficulty } from "@/src/sim/player"

/** What is pressed in a menu. Enter opens it too, and Start opens and closes it. */
export type Press = "enter" | "start" | "up" | "down" | "choose" | "back"

/** What it shows: its choices, and which of them is chosen now. */
export type MenuPage = Readonly<{
  title: string
  choices: readonly string[]
  at: number
  /** It covers the game, which is over. */
  isTitle: boolean
}>

type Switches = Readonly<{
  difficulty: Difficulty
  isVoiceOn: boolean
  isInvincible: boolean
}>
const HARDER = { easy: "normal", normal: "hard", hard: "easy" } as const

const paused = ({
  difficulty,
  isVoiceOn,
  isInvincible,
}: Switches): MenuPage => ({
  title: "Paused",
  choices: [
    "Keep going",
    "Start over",
    "Level 1",
    "Level 2",
    `Difficulty: ${difficulty}`,
    `Waldo's voice: ${isVoiceOn ? "on" : "off"}`,
    `Invincible: ${isInvincible ? "on" : "off"}`,
    "Quit",
  ],
  at: 0,
  isTitle: false,
})
const titled = ({ difficulty }: Switches): MenuPage => ({
  title: "Waldo's World",
  choices: ["Play", `Difficulty: ${difficulty}`, "Quit"],
  at: 0,
  isTitle: true,
})
/** Seen only where the browser doesn't let the page close itself. */
const LEFT = {
  title: "You can close this now",
  choices: ["Play"],
  at: 0,
  isTitle: true,
} as const

export const createMenu = ({
  restart,
  goTo,
  quit,
  leave,
}: Readonly<{
  restart: () => void
  /** Begins a level, whichever is played now. */
  goTo: (level: Level) => void
  /** Ends the game that is played, and goes to the title. */
  quit: () => void
  /** Closes all of it. */
  leave: () => void
}>) => {
  let page: MenuPage | null = null
  let switches: Switches = {
    difficulty: "normal",
    isVoiceOn: true,
    isInvincible: false,
  }

  const choose = (index: number) => {
    const choice = page?.choices[index]
    if (choice === "Quit" && page?.isTitle) {
      page = LEFT
      leave()
      return
    }
    const { difficulty, isVoiceOn, isInvincible } = switches
    if (choice?.startsWith("Difficulty")) {
      switches = { ...switches, difficulty: HARDER[difficulty] }
      const show = page?.isTitle ? titled : paused
      page = { ...show(switches), at: index }
      return
    }
    if (choice?.startsWith("Waldo's voice")) {
      switches = { ...switches, isVoiceOn: !isVoiceOn }
      page = { ...paused(switches), at: index }
      return
    }
    if (choice?.startsWith("Invincible")) {
      switches = { ...switches, isInvincible: !isInvincible }
      page = { ...paused(switches), at: index }
      return
    }
    page = choice === "Quit" ? titled(switches) : null
    if (choice === "Quit") quit()
    if (choice === "Start over") restart()
    if (choice === "Level 1") goTo(1)
    if (choice === "Level 2") goTo(2)
  }

  return {
    /** What is shown now, or nothing while the game goes on. */
    page: () => page,
    choose,
    /** These stay as they are until they are switched again, or the page is closed. */
    difficulty: () => switches.difficulty,
    isInvincible: () => switches.isInvincible,
    isVoiceOn: () => switches.isVoiceOn,
    press(press: Press) {
      if (!page) {
        if (press === "enter" || press === "start") page = paused(switches)
        return
      }
      const { at, choices, isTitle } = page
      const move = press === "down" ? 1 : press === "up" ? -1 : 0
      if (move !== 0) {
        page = { ...page, at: (at + move + choices.length) % choices.length }
      } else if (press === "enter" || press === "choose") choose(at)
      else if (press === "start" || !isTitle) page = null
    },
  }
}
