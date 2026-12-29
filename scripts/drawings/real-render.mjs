/* Has the graphics card of a browser work out what real.mjs describes. */
import { readFileSync } from "node:fs"
import { real as others } from "./real.mjs"
import { realGuns } from "./real-guns.mjs"

const real = { ...others, ...realGuns }
const CODE = readFileSync(new URL("real.glsl", import.meta.url), "utf8")
const NONE = {
  LEAF1: "vec3(0)",
  LEAF2: "vec3(0)",
  CORE: "vec3(0)",
  BARK: "vec3(0)",
  LEAFS: "10.",
}

const codeOf = ({
  map = "",
  paint = "",
  comb = "vec3(0.,1.,.2)",
  pace = 0.9,
  steps = 260,
  moss = 1,
  defines = {},
}) => {
  const all = {
    ...NONE,
    ...defines,
    COMB: comb,
    HAIR: "vec3(.62)",
    PACE: pace.toFixed(2),
    STEPS: steps,
    MOSS: moss.toFixed(2),
  }
  const lines = Object.entries(all).map(
    ([name, value]) => `#define ${name} ${value}`,
  )
  return CODE.replace(
    "precision highp float;",
    `precision highp float;\n${lines.join("\n")}`,
  )
    .replace("//MAP", map)
    .replace("//PAINT", paint)
}

export const drawReal = (
  page,
  name,
  part,
  { width, height },
  ratio,
  samples,
) => {
  const thing = part === "all" ? real[name] : real[name][part]
  return page.evaluate(
    ([code, width, height, ratio, N]) => {
      const canvas = document.createElement("canvas")
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
      Object.assign(canvas, { width: w, height: h })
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
      const at = (name) => gl.getUniformLocation(program, name)
      gl.uniform2f(at("size"), width, height)
      gl.uniform1f(at("ratio"), ratio)
      gl.viewport(0, 0, w, h)
      gl.enable(gl.SCISSOR_TEST)
      const one = new Uint8Array(4)
      for (let i = 0; i < N * N; i += 1) {
        gl.uniform2f(
          at("jit"),
          ((i % N) + 0.5) / N - 0.5,
          (Math.floor(i / N) + 0.5) / N - 0.5,
        )
        if (i > 0) {
          gl.enable(gl.BLEND)
          gl.blendColor(0, 0, 0, 1 / (i + 1))
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
        }
        // In tiles, for the graphics card not to be busy for too long at once
        for (let y = 0; y < h; y += 96)
          for (let x = 0; x < w; x += 128) {
            gl.scissor(x, y, 128, 96)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one)
          }
      }
      const copy = document.createElement("canvas")
      Object.assign(copy, { width: w, height: h })
      copy.getContext("2d").drawImage(canvas, 0, 0)
      gl.getExtension("WEBGL_lose_context").loseContext()
      window.made = copy
      return copy.toDataURL("image/webp", 0.92)
    },
    [codeOf(thing), width, height, ratio, samples],
  )
}
