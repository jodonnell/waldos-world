import { PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"

/** Puts a canvas in the middle of the window, as large as the page can be. */
export const fitPage = (canvas: HTMLCanvasElement) => {
  const scale = Math.min(
    window.innerWidth / PAGE_WIDTH,
    window.innerHeight / PAGE_HEIGHT,
  )
  const width = Math.round(PAGE_WIDTH * scale)
  const height = Math.round(PAGE_HEIGHT * scale)
  Object.assign(canvas.style, {
    position: "absolute",
    left: `${(window.innerWidth - width) / 2}px`,
    top: `${(window.innerHeight - height) / 2}px`,
    width: `${width}px`,
    height: `${height}px`,
  })
  return { width, height, scale, pixels: Math.min(2, window.devicePixelRatio) }
}
