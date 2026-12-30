import { beforeEach, expect, it, vi } from "vitest"
import { createMenu } from "@/src/session/menu"

const restart = vi.fn()
const goTo = vi.fn()
const quit = vi.fn()
const leave = vi.fn()
let menu: ReturnType<typeof createMenu>
beforeEach(() => {
  vi.resetAllMocks()
  menu = createMenu({ restart, goTo, quit, leave })
})
const chosen = () => menu.page()?.choices[menu.page()!.at]

it("is opened by Enter and by the pad's Start, and closed by Start", () => {
  expect(menu.page()).toBeNull()
  menu.press("enter")
  expect(chosen()).toBe("Keep going")
  menu.press("start")
  expect(menu.page()).toBeNull()
  menu.press("start")
  expect(menu.page()).not.toBeNull()
})

it("isn't opened by what is pressed to play", () => {
  for (const press of ["up", "down", "choose", "back"] as const) {
    menu.press(press)
  }
  expect(menu.page()).toBeNull()
})

it("goes on when that is chosen, or with a step back", () => {
  for (const press of ["enter", "choose", "back"] as const) {
    menu.press("start")
    menu.press(press)
    expect(menu.page()).toBeNull()
  }
  expect(restart).not.toHaveBeenCalled()
})

it("goes around its choices, and starts over", () => {
  menu.press("start")
  menu.press("up")
  expect(chosen()).toBe("Quit")
  menu.press("down")
  menu.press("down")
  menu.press("choose")
  expect(restart).toHaveBeenCalledOnce()
  expect(menu.page()).toBeNull()
})

it("goes to another level", () => {
  menu.press("start")
  for (const press of ["down", "down", "down"] as const) menu.press(press)
  expect(chosen()).toBe("Level 2")
  menu.press("choose")
  expect(goTo).toHaveBeenCalledExactlyOnceWith(2)
  expect(menu.page()).toBeNull()
})

it("quits to its title, from where it can be played again", () => {
  menu.press("start")
  menu.press("up")
  menu.press("enter")
  expect(quit).toHaveBeenCalledOnce()
  expect(chosen()).toBe("Play")
  // There is nothing behind it to go back to.
  menu.press("back")
  expect(chosen()).toBe("Play")
  menu.press("start")
  expect(menu.page()).toBeNull()
})

it("is left from its title, and says so if it is still there", () => {
  menu.press("start")
  menu.press("up")
  menu.press("enter")
  expect(leave).not.toHaveBeenCalled()
  menu.press("up")
  expect(chosen()).toBe("Quit")
  menu.press("enter")
  expect(leave).toHaveBeenCalledOnce()
  // A browser doesn't let every page close itself.
  expect(menu.page()?.title).toMatch(/close/)
  menu.press("enter")
  expect(menu.page()).toBeNull()
})

it("switches being invincible on and off, and stays open", () => {
  expect(menu.isInvincible()).toBe(false)
  menu.press("start")
  for (const press of ["up", "up"] as const) menu.press(press)
  expect(chosen()).toBe("Invincible: off")
  menu.press("choose")
  expect(chosen()).toBe("Invincible: on")
  expect(menu.isInvincible()).toBe(true)
  // It stays on for the next game.
  menu.press("start")
  menu.press("start")
  expect(menu.page()?.choices).toContain("Invincible: on")
  menu.choose(menu.page()!.choices.indexOf("Invincible: on"))
  expect(menu.isInvincible()).toBe(false)
})

it("switches Waldo's voice off and on, and stays open", () => {
  expect(menu.isVoiceOn()).toBe(true)
  menu.press("start")
  menu.choose(menu.page()!.choices.indexOf("Waldo's voice: on"))
  expect(chosen()).toBe("Waldo's voice: off")
  expect(menu.isVoiceOn()).toBe(false)
  menu.press("choose")
  expect(menu.isVoiceOn()).toBe(true)
})

it("goes through how hard it is, and stays open", () => {
  expect(menu.difficulty()).toBe("normal")
  menu.press("start")
  menu.choose(menu.page()!.choices.indexOf("Difficulty: normal"))
  expect(chosen()).toBe("Difficulty: hard")
  expect(menu.difficulty()).toBe("hard")
  menu.press("choose")
  expect(menu.difficulty()).toBe("easy")
  menu.press("choose")
  expect(menu.difficulty()).toBe("normal")
})

it("can be made easier on its title, too", () => {
  menu.press("start")
  menu.press("up")
  menu.press("enter")
  menu.press("down")
  expect(chosen()).toBe("Difficulty: normal")
  menu.press("choose")
  expect(chosen()).toBe("Difficulty: hard")
  expect(menu.page()?.isTitle).toBe(true)
})

it("does what is clicked", () => {
  menu.press("start")
  menu.choose(1)
  expect(restart).toHaveBeenCalledOnce()
})
