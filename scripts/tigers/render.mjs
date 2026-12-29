/*
 * Draws the parts of the tiger as each of the four kids does it. The realistic one is worked
 * out hair by hair, by the graphics card of a browser, which has to be started with GPU.
 */
import { readFileSync } from "node:fs"
import { flat } from "./flat.mjs"

export const GPU = { args: ["--use-angle=metal", "--enable-gpu"] }
/** In the order in which real.frag counts them. */
export const NAMES = [
  "tail",
  "farFront",
  "farHind",
  "body",
  "bald",
  "nearFront",
  "nearHind",
  "head",
]
/** Besides those, a long piece of the fur of the realistic one. */
const FUR = NAMES.length + 1

/** The realistic one's joints, as places in its world */
const REAL_JOINTS = {
  neck: [-0.86, 0.42, 0.12],
  tail: [1.1, 0.3, 0],
  nearFront: [-0.72, 0.02, 0.28],
  farFront: [-0.6, 0, -0.25],
  nearHind: [0.86, 0.1, 0.26],
  farHind: [0.75, 0.1, -0.24],
}
/** Where a place in that world is on the page: as in main() of real.frag */
const onPage = (place) => {
  const sub = (a, b) => a.map((v, i) => v - b[i])
  const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0)
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
  const unit = (a) => a.map((v) => v / Math.sqrt(dot(a, a)))
  const eye = [-2.35, 0.62, 4.15]
  const w = unit(sub([0.1, 0.02, 0], eye))
  const r = unit(cross(w, [0, 1, 0]))
  const v = cross(r, w)
  const to = sub(place, eye)
  const near = (2.75 * 310) / dot(to, w)
  return [450 + dot(to, r) * near, 310 - dot(to, v) * near].map(Math.round)
}
const joints = Object.fromEntries(
  Object.entries(REAL_JOINTS).map(([name, place]) => [name, onPage(place)]),
)
const real = {
  joints,
  ground: 530,
  feet: { nearFront: 534, farFront: 500, nearHind: 478, farHind: 458 },
  middle: 400,
  scale: 0.33,
}

export const TIGERS = {
  anime: flat.anime,
  abstract: flat.abstract,
  real,
  weird: flat.weird,
}

/** In the browser: cuts away what is empty around it. */
const setUp = () => {
  window.cut = (source, ratio, type) => {
    const canvas = document.createElement("canvas")
    const [width, height] = [900 * ratio, 620 * ratio].map(Math.round)
    Object.assign(canvas, { width, height })
    const context = canvas.getContext("2d")
    context.imageSmoothingQuality = "high"
    context.drawImage(source, 0, 0, width, height)
    const { data } = context.getImageData(0, 0, width, height)
    let [left, top, right, bottom] = [width, height, 0, 0]
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] < 6) continue
        left = Math.min(left, x - 1)
        right = Math.max(right, x + 2)
        top = Math.min(top, y - 1)
        bottom = Math.max(bottom, y + 2)
      }
    left = Math.max(0, left)
    top = Math.max(0, top)
    const piece = document.createElement("canvas")
    Object.assign(piece, { width: right - left, height: bottom - top })
    piece.getContext("2d").drawImage(canvas, -left, -top)
    return {
      at: [left / ratio, top / ratio],
      size: [piece.width / ratio, piece.height / ratio],
      url: piece.toDataURL(type, 0.92),
    }
  }
}

const drawFlat = (page, svg, ratio, type) =>
  page.evaluate(
    async ([text, ratio, type]) => {
      // A page forgives more than an image does, such as the same attribute twice.
      const holder = document.createElement("div")
      holder.innerHTML = text
      const strict = new XMLSerializer().serializeToString(holder.firstChild)
      const image = new Image()
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(strict)}`
      await image.decode()
      return window.cut(image, ratio, type)
    },
    [svg, ratio, type],
  )

const drawReal = async (page, part, ratio, type) => {
  const code = readFileSync(new URL("real.frag", import.meta.url), "utf8")
  return page.evaluate(
    async ([code, part, ratio, type]) => {
      const near = Math.max(1, ratio)
      const [wide, high] = [900 * near, 620 * near].map(Math.round)
      const canvas = document.createElement("canvas")
      Object.assign(canvas, { width: wide, height: high })
      const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true })
      const shader = (type, text) => {
        const made = gl.createShader(type)
        gl.shaderSource(made, text)
        gl.compileShader(made)
        if (!gl.getShaderParameter(made, gl.COMPILE_STATUS))
          throw new Error(gl.getShaderInfoLog(made))
        return made
      }
      const program = gl.createProgram()
      const corners =
        "#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,0,1);}"
      gl.attachShader(program, shader(gl.VERTEX_SHADER, corners))
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, code))
      gl.linkProgram(program)
      gl.useProgram(program)
      gl.uniform1i(gl.getUniformLocation(program, "PART"), part)
      gl.uniform1f(gl.getUniformLocation(program, "NEAR"), near)
      const jit = gl.getUniformLocation(program, "jit")
      gl.enable(gl.SCISSOR_TEST)
      const N = 3
      const one = new Uint8Array(4)
      for (let i = 0; i < N * N; i++) {
        gl.uniform2f(
          jit,
          ((i % N) + 0.5) / N - 0.5,
          (Math.floor(i / N) + 0.5) / N - 0.5,
        )
        if (i > 0) {
          gl.enable(gl.BLEND)
          gl.blendColor(0, 0, 0, 1 / (i + 1))
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
        }
        // In tiles, for the graphics card not to be busy for too long at once
        for (let y = 0; y < high; y += 62)
          for (let x = 0; x < wide; x += 150) {
            gl.scissor(x, y, 150, 62)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one)
          }
      }
      return window.cut(canvas, ratio, type)
    },
    [code, part, ratio, type],
  )
}

/** One part, with this many pixels for each of the drawing, and where it belongs. */
export const drawPart = async (
  page,
  style,
  name,
  ratio,
  type = "image/webp",
) => {
  await page.evaluate(setUp)
  if (style === "real") {
    return drawReal(page, name === "fur" ? FUR : NAMES.indexOf(name) + 1, ratio, type)
  }
  const { defs, parts } = TIGERS[style]
  const [width, height] = [900 * ratio, 620 * ratio]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 620" width="${width}" height="${height}">${defs}${parts[name]}</svg>`
  return drawFlat(page, svg, ratio, type)
}
