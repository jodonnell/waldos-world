/* Runs in a browser: paints all of the moon, and gives back the pictures. */
import { chance, curve, ink, outline } from "../../src/draw/paint/brush.ts"
import { HOUSE, HOUSE_SIZE } from "./house.mjs"
import { LIGHT, round, sizeOf, THINGS } from "./things.mjs"
import { BALL, DUST, FRONT, HILLS, SKY, THING } from "./wet.mjs"

const DARK = "#1f1c26"
const sheet = (width, height) =>
  Object.assign(document.createElement("canvas"), {
    width: Math.round(width),
    height: Math.round(height),
  })

const glass = sheet(1, 1)
const gl = glass.getContext("webgl2", {
  premultipliedAlpha: true,
  preserveDrawingBuffer: true,
})
const VERTEX =
  "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}"

/** What a shader paints on a paper of this size, with so many pixels for each of it. */
const wet = (code, width, height, fine, values = {}, from = null) => {
  glass.width = Math.round(width * fine)
  glass.height = Math.round(height * fine)
  gl.viewport(0, 0, glass.width, glass.height)
  const program = gl.createProgram()
  for (const [type, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, code],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader))
    }
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  const corners = new Float32Array([-1, -1, 3, -1, -1, 3])
  gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  const place = gl.getAttribLocation(program, "a")
  gl.enableVertexAttribArray(place)
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0)
  const at = (name) => gl.getUniformLocation(program, name)
  gl.uniform2f(at("size"), width, height)
  gl.uniform1f(at("fine"), fine)
  for (const [name, value] of Object.entries(values)) {
    if (Array.isArray(value)) gl.uniform3f(at(name), ...value)
    else gl.uniform1f(at(name), value)
  }
  if (from) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from)
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
      gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR)
    }
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    }
  }
  // In tiles, for the graphics card not to be busy for too long at once.
  gl.enable(gl.SCISSOR_TEST)
  const one = new Uint8Array(4)
  for (let y = 0; y < glass.height; y += 256)
    for (let x = 0; x < glass.width; x += 512) {
      gl.scissor(x, y, 512, 256)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one)
    }
  gl.disable(gl.SCISSOR_TEST)
  const copy = sheet(glass.width, glass.height)
  copy.getContext("2d").drawImage(glass, 0, 0)
  return copy
}

const edges = (shape) => {
  const [xs, ys] = [0, 1].map((axis) => shape.map((point) => point[axis]))
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}

/** Short lines on the side that is away from the light. */
const hatch = (context, random, shape) => {
  const [l, r, t, b] = edges(shape)
  context.save()
  outline(context, shape)
  context.clip()
  context.globalAlpha = 0.7
  for (let y = t; y < b + 30; y += 6.5) {
    const long = (r - l) * random(0.12, 0.34)
    const line = [
      [r + 3, y - 6 + random(-1, 1)],
      [r - long / 2, y + 3],
      [r - long, y + 7],
    ]
    ink(context, line, 1.4, DARK)
  }
  for (let i = 0; i < ((r - l) * (b - t)) / 2200; i += 1) {
    const [x, y] = [random(l, r), random(t, b)]
    const line = [
      [x, y],
      [x + 4, y + 2],
      [x + random(6, 15), y + random(-1, 4)],
    ]
    ink(context, line, 1.2, DARK)
  }
  context.restore()
}

/** First colored in, and then drawn over that: the two don't quite fit. */
const paintThing = (parts, { width, height, at }, seed, fine) => {
  const flat = sheet(width, height)
  const color = flat.getContext("2d")
  color.translate(...at)
  for (const { shape, color: fill } of parts) {
    outline(color, shape)
    color.fillStyle = fill
    color.fill()
    const [l, r, t, b] = edges(shape)
    if (r - l < 20 || fill === LIGHT) continue
    color.save()
    outline(color, shape)
    color.clip()
    color.globalCompositeOperation = "multiply"
    const shade = color.createLinearGradient(l, 0, r, 0)
    shade.addColorStop(0.42, "#ffffff")
    shade.addColorStop(0.62, "#a79ad6")
    shade.addColorStop(1, "#5a55a8")
    color.fillStyle = shade
    color.fillRect(l, t, r - l, b - t)
    color.restore()
  }
  const paper = wet(THING, width, height, fine, { seed }, flat)
  const lines = sheet(width * fine, height * fine)
  const pen = lines.getContext("2d")
  pen.scale(fine, fine)
  pen.translate(...at)
  pen.lineJoin = pen.lineCap = "round"
  const random = chance(seed * 41 + 7)
  for (const { shape, plain, wide = 5 } of parts) {
    // Those that are in front hide the lines behind them.
    pen.globalCompositeOperation = "destination-out"
    outline(pen, shape)
    pen.fill()
    pen.globalCompositeOperation = "source-over"
    if (!plain) hatch(pen, random, shape)
    // Two tries at the same line.
    for (const thick of [wide * 0.62, wide * 0.3]) {
      const off = () => random(-1.3, 1.3)
      outline(
        pen,
        shape.map(([x, y]) => [x + off(), y + off()]),
      )
      pen.strokeStyle = DARK
      pen.lineWidth = thick
      pen.stroke()
    }
  }
  paper.getContext("2d").drawImage(lines, 0, 0)
  return paper
}

/** What Waldo's pencil draws of it, before there is any paint. */
const sketchOf = (name) =>
  THINGS[name].map(({ shape }) => {
    const some = shape.length > 12 ? shape.filter((_, i) => i % 3 === 0) : shape
    return [...some, some[0]].map((point) => point.map(Math.round))
  })

const DUST_SIZE = { width: 1024, height: 170, more: 160 }
const paintDust = () => {
  const { width, height, more } = DUST_SIZE
  const strip = wet(DUST, width + more, height, 1.5)
  const all = sheet(width * 1.5, height * 1.5)
  const context = all.getContext("2d")
  context.drawImage(strip, 0, 0)
  // Its end goes over into its beginning.
  const end = sheet(more * 1.5, height * 1.5)
  const over = end.getContext("2d")
  over.drawImage(strip, -width * 1.5, 0)
  over.globalCompositeOperation = "destination-in"
  const fade = over.createLinearGradient(0, 0, more * 1.5, 0)
  fade.addColorStop(0, "#000000ff")
  fade.addColorStop(1, "#00000000")
  over.fillStyle = fade
  over.fillRect(0, 0, end.width, end.height)
  context.drawImage(end, 0, 0)
  context.scale(1.5, 1.5)
  const random = chance(12)
  for (let i = 0; i < 11; i += 1) {
    const [x, y, r] = [i * 93 + random(0, 34), random(34, 84), random(12, 40)]
    for (const shift of [-width, 0, width]) {
      context.save()
      context.translate(shift + x, y)
      context.globalCompositeOperation = "multiply"
      ;["#8f84c9aa", "#6a5cae88", "#4a3f8a77"].forEach((color, n) => {
        const size = r * (1 - n * 0.16)
        const hole = round(n * 2, n, size, size * 0.36, 0, 6.1, 11)
        outline(context, curve([...hole, hole[0]], 4))
        context.fillStyle = color
        context.fill()
      })
      context.globalCompositeOperation = "source-over"
      const { PI } = Math
      const rim = round(0, 0, r, r * 0.36, PI * 0.95, PI * 2.05, 9)
      ink(context, rim, 2.6, DARK)
      const lit = round(0, 3, r * 1.08, r * 0.42, 0.3, PI - 0.3, 9)
      ink(context, lit, 2.6, "#fffaf2")
      context.restore()
    }
  }
  return all
}

/** Crystals and pebbles, a few of each. */
const PAIRS = [
  ["#59c4c0", "#1f6f86"],
  ["#ee8fb5", "#8a3d7c"],
  ["#8f9af0", "#4a479f"],
]
const paintCrystals = (kind, fine) => {
  const [width, height] = [64, 60]
  const random = chance(kind * 13 + 3)
  const [light, dark] = PAIRS[kind % PAIRS.length]
  const flat = sheet(width, height)
  const context = flat.getContext("2d")
  context.translate(32, 54)
  const shapes = [0, 1, 2, 3, 4].map((i) => {
    const [x, high] = [(i - 2) * 6, random(16, 46)]
    const lean = (i - 2) * random(2, 6)
    return [
      [x - 4, 2],
      [x + lean - 5, -high * 0.7],
      [x + lean, -high],
      [x + lean + 5, -high * 0.72],
      [x + 4, 2],
    ]
  })
  shapes.forEach((shape, i) => {
    outline(context, shape)
    context.fillStyle = i % 2 ? light : dark
    context.fill()
  })
  const all = sheet(width * fine, height * fine)
  const pen = all.getContext("2d")
  pen.drawImage(flat, 0, 0, all.width, all.height)
  pen.scale(fine, fine)
  pen.translate(32, 54)
  pen.lineJoin = "round"
  for (const shape of shapes) {
    outline(pen, shape)
    pen.strokeStyle = DARK
    pen.lineWidth = 1.7
    pen.stroke()
    ink(
      pen,
      [shape[2], shape[1], shape[0]].map(([x, y]) => [x + 3, y + 4]),
      1.8,
      "#ffffff",
    )
  }
  return all
}

/** The fishbowl that lets a bad guy breathe. */
const paintBowl = (fine) => {
  const all = sheet(120 * fine, 120 * fine)
  const context = all.getContext("2d")
  context.scale(fine, fine)
  context.translate(60, 60)
  const glow = context.createRadialGradient(-12, -14, 8, 0, 0, 50)
  glow.addColorStop(0, "#ffffff10")
  glow.addColorStop(0.7, "#9fdcf055")
  glow.addColorStop(1, "#4f9fcfaa")
  outline(context, round(0, 0, 50, 48))
  context.fillStyle = glow
  context.fill()
  context.lineWidth = 3.4
  context.strokeStyle = DARK
  context.stroke()
  ink(
    context,
    round(0, 0, 40, 38, Math.PI * 1.02, Math.PI * 1.42, 8),
    7,
    "#ffffff",
  )
  ink(
    context,
    round(0, 0, 40, 38, Math.PI * 1.5, Math.PI * 1.58, 4),
    5,
    "#ffffff",
  )
  ink(context, round(0, 0, 41, 39, 0.3, 0.9, 6), 4, "#ffffffaa")
  return all
}

/** The same without what is empty around it. */
const trim = ({ source, at, ratio, ...rest }) => {
  const { width, height } = source
  const { data } = source.getContext("2d").getImageData(0, 0, width, height)
  let [left, top, right, bottom] = [width, height, 0, 0]
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] < 6) continue
      left = Math.min(left, x)
      right = Math.max(right, x + 1)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + 1)
    }
  const small = sheet(right - left, bottom - top)
  small.getContext("2d").drawImage(source, -left, -top)
  const foot = [at[0] - left / ratio, at[1] - top / ratio]
  return { ...rest, source: small, ratio, at: foot }
}

/** All small pictures on one sheet. */
const pack = (pieces) => {
  const [WIDE, GAP] = [2048, 4]
  let [x, y, row] = [GAP, GAP, 0]
  const placed = pieces
    .map(trim)
    .toSorted((a, b) => b.source.height - a.source.height)
    .map((piece) => {
      const { width, height } = piece.source
      if (x + width + GAP > WIDE) [x, y, row] = [GAP, y + row + GAP, 0]
      const frame = [x, y, width, height]
      x += width + GAP
      row = Math.max(row, height)
      return { ...piece, frame }
    })
  const all = sheet(WIDE, y + row + GAP)
  const context = all.getContext("2d")
  const places = {}
  for (const { source, name, at, ratio, frame } of placed) {
    context.drawImage(source, frame[0], frame[1])
    places[name] = { frame, at, ratio }
  }
  return { all, places }
}

const urlOf = (canvas, quality = 0.88) =>
  canvas.toDataURL("image/webp", quality)

window.paintAll = () => {
  const fine = 1.5
  const pieces = Object.keys(THINGS).map((name, index) => ({
    name,
    source: paintThing(THINGS[name], sizeOf(name), index * 1.7 + 1, fine),
    at: sizeOf(name).at,
    ratio: fine,
  }))
  const ball = (name, which, size) => ({
    name,
    source: wet(BALL, size, size, 1, { which }),
    at: [size / 2, size / 2],
    ratio: 1,
  })
  pieces.push(ball("earth", 0, 620), ball("ringed", 1, 290))
  for (const kind of [0, 1, 2, 3, 4, 5]) {
    pieces.push({
      name: `crystals${kind}`,
      source: paintCrystals(kind, 2),
      at: [32, 54],
      ratio: 2,
    })
  }
  pieces.push({ name: "bowl", source: paintBowl(2), at: [60, 60], ratio: 2 })
  const { all, places } = pack(pieces)
  const house = pack(
    Object.keys(HOUSE).map((name, index) => ({
      name,
      source: paintThing(HOUSE[name], HOUSE_SIZE, index * 1.3 + 40, fine),
      at: HOUSE_SIZE.at,
      ratio: fine,
    })),
  )
  const sketches = Object.fromEntries(
    ["rocket", "mansion", "arch", "spires"].map((name) => [
      name,
      sketchOf(name),
    ]),
  )
  const far = { seed: 3, one: [0.62, 0.52, 0.8], two: [0.42, 0.34, 0.66] }
  const near = { seed: 8, one: [0.34, 0.42, 0.72], two: [0.16, 0.16, 0.44] }
  return {
    pictures: {
      sky: urlOf(wet(SKY, 2100, 1640, 1)),
      "hills-far": urlOf(wet(HILLS, 3500, 300, 1, far)),
      "hills-near": urlOf(wet(HILLS, 4000, 230, 1, near)),
      dust: urlOf(paintDust()),
      flood: urlOf(wet(FRONT, 1600, 720, 0.5)),
      things: urlOf(all, 0.9),
      house: urlOf(house.all, 0.9),
    },
    places: { things: { pieces: places, sketches }, house: house.places },
  }
}
