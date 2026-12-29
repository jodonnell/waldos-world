import type { Input } from "@/src/sim/input"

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
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
]
const STICK_REACH = 0.4

/** Tab, and View on the gamepad, which is Back on an older one. */
const SWAP_KEY = "Tab"
const SWAP_BUTTON = 8

type Pad = Readonly<{
  connected: boolean
  axes: readonly number[]
  buttons: readonly Readonly<{ pressed: boolean }>[]
}>

export type Controls = Readonly<{
  /** What is held now, or was tapped since it was last read. */
  read: () => Input
  /** If the button for the other look was pressed since this was last asked. */
  swapped: () => boolean
  stop: () => void
}>

export const createControls = (
  pads: () => readonly (Pad | null)[] = () => navigator.getGamepads(),
): Controls => {
  const held = new Set<string>()
  const clicked = new Set<Action>()
  const tapped = new Set<Action>()

  let wantsSwap = false
  let heldSwap = false

  const down = (event: KeyboardEvent) => {
    if (event.code === SWAP_KEY) {
      event.preventDefault()
      if (!event.repeat) wantsSwap = true
      return
    }
    const action = KEYS[event.code]
    if (!action || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    held.add(event.code)
    if (!event.repeat) tapped.add(action)
  }
  const up = (event: KeyboardEvent) => held.delete(event.code)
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
    swapped() {
      const isHeld = pads().some((pad) => pad?.buttons[SWAP_BUTTON]?.pressed)
      const result = wantsSwap || (isHeld && !heldSwap)
      wantsSwap = false
      heldSwap = isHeld
      return result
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
