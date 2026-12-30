import type { Input } from "@/src/sim/input"
import type { Press } from "./menu"

type Action = keyof Input

/** For the arrows with Z and X, as in Cuphead, and for WASD with the mouse. */
const KEYS: Readonly<Record<string, Action>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
  KeyZ: "jump",
  Space: "jump",
  KeyX: "shoot",
  KeyF: "shoot",
  ShiftLeft: "dash",
  ShiftRight: "dash",
  KeyC: "lock",
}

/** The left button, and the right one. */
const MOUSE: Readonly<Record<number, Action>> = { 0: "shoot", 2: "lock" }

/** Numbers of the standard gamepad, which has an Xbox pad's buttons. */
const BUTTONS: readonly (readonly [number, Action])[] = [
  [0, "jump"], // A
  [2, "shoot"], // X
  [3, "dash"], // Y
  [5, "lock"], // RB
  [7, "dash"], // RT
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
]
const STICK_REACH = 0.4

const MENU_KEYS: Readonly<Record<string, Press>> = {
  Enter: "enter",
  NumpadEnter: "enter",
  Escape: "start",
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  KeyZ: "choose",
  Space: "choose",
}
const MENU_BUTTONS: readonly (readonly [number, Press])[] = [
  [0, "choose"], // A
  [1, "back"], // B
  [9, "start"], // Start
  [12, "up"],
  [13, "down"],
]

type Pad = Readonly<{
  connected: boolean
  axes: readonly number[]
  buttons: readonly Readonly<{ pressed: boolean }>[]
}>

export type Controls = Readonly<{
  /** What is held now, or was tapped since it was last read. */
  read: () => Omit<Input, "isInvincible">
  /** What was newly pressed for the menu since this was last asked. */
  presses: () => Press[]
  /** What was pressed in the menu isn't meant for the game. */
  forget: () => void
  stop: () => void
}>

export const createControls = (
  pads: () => readonly (Pad | null)[] = () => navigator.getGamepads(),
): Controls => {
  const held = new Set<string>()
  const clicked = new Set<Action>()
  const tapped = new Set<Action>()
  let pressed: Press[] = []
  let padHeld = new Set<Press>()
  /** It has to be let go before it jumps again. */
  let ignoresJump = false

  const down = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey) return
    const press = MENU_KEYS[event.code]
    const action = KEYS[event.code]
    if (press || action) event.preventDefault()
    if (press && !event.repeat) pressed.push(press)
    if (!action) return
    held.add(event.code)
    if (!event.repeat) tapped.add(action)
  }
  const up = (event: KeyboardEvent) => {
    held.delete(event.code)
    // A Mac doesn't tell of keys that are let go while Command is held.
    if (event.key === "Meta") held.clear()
  }
  const mouseDown = ({ button }: MouseEvent) => {
    const action = MOUSE[button]
    if (!action) return
    clicked.add(action)
    tapped.add(action)
  }
  const mouseUp = ({ button }: MouseEvent) => clicked.delete(MOUSE[button])
  const noMenu = (event: Event) => event.preventDefault()
  const letGo = () => {
    held.clear()
    clicked.clear()
  }
  window.addEventListener("mousedown", mouseDown)
  window.addEventListener("mouseup", mouseUp)
  window.addEventListener("contextmenu", noMenu)
  window.addEventListener("keydown", down)
  window.addEventListener("keyup", up)
  window.addEventListener("blur", letGo)

  return {
    read() {
      const actions = new Set([...tapped, ...clicked])
      tapped.clear()
      for (const code of held) actions.add(KEYS[code])
      for (const pad of pads()) {
        if (!pad?.connected) continue
        for (const [index, action] of BUTTONS) {
          if (pad.buttons[index]?.pressed) actions.add(action)
        }
        const [x = 0, y = 0] = pad.axes
        if (x < -STICK_REACH) actions.add("left")
        if (x > STICK_REACH) actions.add("right")
        if (y < -STICK_REACH) actions.add("up")
        if (y > STICK_REACH) actions.add("down")
      }
      if (!actions.has("jump")) ignoresJump = false
      if (ignoresJump) actions.delete("jump")
      const is = (action: Action) => actions.has(action)
      return {
        left: is("left"),
        right: is("right"),
        up: is("up"),
        down: is("down"),
        jump: is("jump"),
        shoot: is("shoot"),
        dash: is("dash"),
        lock: is("lock"),
      }
    },
    presses() {
      const now = new Set<Press>()
      for (const pad of pads()) {
        if (!pad?.connected) continue
        for (const [index, press] of MENU_BUTTONS) {
          if (pad.buttons[index]?.pressed) now.add(press)
        }
        const y = pad.axes[1] ?? 0
        if (y < -STICK_REACH) now.add("up")
        if (y > STICK_REACH) now.add("down")
      }
      const all = [...pressed, ...[...now].filter((each) => !padHeld.has(each))]
      pressed = []
      padHeld = now
      return all
    },
    forget() {
      tapped.clear()
      ignoresJump = true
    },
    stop() {
      window.removeEventListener("mousedown", mouseDown)
      window.removeEventListener("mouseup", mouseUp)
      window.removeEventListener("contextmenu", noMenu)
      window.removeEventListener("keydown", down)
      window.removeEventListener("keyup", up)
      window.removeEventListener("blur", letGo)
    },
  }
}
