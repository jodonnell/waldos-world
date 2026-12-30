import type { Level } from "@/src/sim/game"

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

type Switches = Readonly<{ isVoiceOn: boolean; isInvincible: boolean }>

const paused = ({ isVoiceOn, isInvincible }: Switches): MenuPage => ({
  title: "Paused",
  choices: [
    "Keep going",
    "Start over",
    "Level 1",
    "Level 2",
    `Waldo's voice: ${isVoiceOn ? "on" : "off"}`,
    `Invincible: ${isInvincible ? "on" : "off"}`,
    "Quit",
  ],
  at: 0,
  isTitle: false,
})
const TITLE = {
  title: "Waldo's World",
  choices: ["Play", "Quit"],
  at: 0,
  isTitle: true,
} as const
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
  let switches: Switches = { isVoiceOn: true, isInvincible: false }

  const choose = (index: number) => {
    const choice = page?.choices[index]
    if (choice === "Quit" && page?.isTitle) {
      page = LEFT
      leave()
      return
    }
    const { isVoiceOn, isInvincible } = switches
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
    page = choice === "Quit" ? TITLE : null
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
