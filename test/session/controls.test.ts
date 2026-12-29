// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from "vitest"
import { createControls, type Controls } from "@/src/session/controls"

let buttons: Set<number>
let axes: number[]
let controls: Controls
beforeEach(() => {
  buttons = new Set()
  axes = [0, 0]
  const pad = () => ({
    connected: true,
    axes,
    buttons: Array.from({ length: 17 }, (_, index) => ({
      pressed: buttons.has(index),
    })),
  })
  controls = createControls(() => [null, pad()])
})
afterEach(() => controls.stop())

const key = (type: "keydown" | "keyup", code: string) =>
  window.dispatchEvent(new KeyboardEvent(type, { code }))

it("reads the keys of Cuphead", () => {
  for (const code of ["ArrowRight", "KeyZ", "KeyX"]) key("keydown", code)
  expect(controls.read()).toMatchObject({
    right: true,
    left: false,
    jump: true,
    shoot: true,
    dash: false,
  })
  key("keyup", "KeyX")
  controls.read()
  expect(controls.read().shoot).toBe(false)
})

it("shoots with F and the left mouse button, and aims with the right", () => {
  const mouse = (type: "mousedown" | "mouseup", button: number) =>
    window.dispatchEvent(new MouseEvent(type, { button }))
  key("keydown", "KeyF")
  expect(controls.read().shoot).toBe(true)
  key("keyup", "KeyF")
  expect(controls.read().shoot).toBe(false)

  mouse("mousedown", 0)
  mouse("mousedown", 2)
  controls.read()
  expect(controls.read()).toMatchObject({ shoot: true, lock: true })
  mouse("mouseup", 0)
  expect(controls.read()).toMatchObject({ shoot: false, lock: true })
})

it("reads the gamepad: its buttons, its stick and its D-pad", () => {
  buttons = new Set([0, 3, 5, 14])
  axes = [0.1, -0.9]
  expect(controls.read()).toMatchObject({
    jump: true,
    dash: true,
    lock: true,
    left: true,
    right: false,
    up: true,
    shoot: false,
  })
})

it("dashes with the right trigger", () => {
  buttons = new Set([7])
  expect(controls.read()).toMatchObject({ dash: true, lock: false })
})

it("tells once of each press for the menu, from the keys and the pad", () => {
  key("keydown", "Enter")
  key("keydown", "ArrowDown")
  expect(controls.presses()).toEqual(["enter", "down"])
  expect(controls.presses()).toEqual([])
  buttons = new Set([9])
  expect(controls.presses()).toEqual(["start"])
  expect(controls.presses()).toEqual([])
  buttons = new Set()
  axes = [0, 0.9]
  expect(controls.presses()).toEqual(["down"])
  expect(controls.presses()).toEqual([])
})

it("doesn't jump by the button that closed the menu, until it is let go", () => {
  buttons = new Set([0])
  controls.forget()
  expect(controls.read().jump).toBe(false)
  buttons = new Set()
  controls.read()
  buttons = new Set([0])
  expect(controls.read().jump).toBe(true)
})

it("doesn't miss a tap that is over before the next step", () => {
  key("keydown", "KeyZ")
  key("keyup", "KeyZ")
  expect(controls.read().jump).toBe(true)
  expect(controls.read().jump).toBe(false)
})

it("lets go of everything when the window loses the keyboard", () => {
  key("keydown", "ArrowRight")
  controls.read()
  window.dispatchEvent(new Event("blur"))
  expect(controls.read().right).toBe(false)
})

it("lets go of all keys with Command, as a Mac doesn't tell of them", () => {
  key("keydown", "KeyS")
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Meta" }))
  window.dispatchEvent(new KeyboardEvent("keyup", { key: "Meta" }))
  controls.read()
  expect(controls.read().down).toBe(false)
})
