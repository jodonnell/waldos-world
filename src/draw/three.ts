import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from "three"
import type { Game } from "@/src/sim/game"
import { LEVEL } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { FIRE_SIZE } from "@/src/sim/shots"
import { GROUND_Y, LAVA_Y, PAGE_HEIGHT, PAGE_WIDTH } from "@/src/sim/terrain"
import { badGuy, beastDoodle, flame, kid } from "./doodle/figures"
import { FONT, NOTE_COLOR, NOTES, SCENERY } from "./doodle/scenery"
import { crayon, paint, place, type Point, type Stroke } from "./doodle/strokes"
import { fitPage } from "./fit"
import {
  between,
  boil,
  createCamera,
  isStrong,
  pencil,
  rocksDrawn,
  shaking,
  type View,
} from "./view"

/** The page stands at 0, and everyone plays on a ledge in front of it. */
const LEDGE = 170
const PLAY_Z = 85
const VIEW_ANGLE = 30
/** From here, a page's height just fits where everyone plays. */
const DISTANCE =
  PAGE_HEIGHT / 2 / Math.tan(((VIEW_ANGLE / 2) * Math.PI) / 180) + PLAY_Z
/** Paper has a white edge where it was cut out. */
const CUT_EDGE = 6

const mix = (from: number, to: number, part: number) =>
  from + (to - from) * part

const canvasOf = (width: number, height: number, sharpness: number) => {
  const canvas = document.createElement("canvas")
  canvas.width = width * sharpness
  canvas.height = height * sharpness
  const context = canvas.getContext("2d")!
  context.scale(sharpness, sharpness)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return { context, texture }
}

/** A doodle cut out of paper. It turns around like paper too. */
const createCutout = (width: number, height: number, foot: number) => {
  const { context, texture } = canvasOf(width, height, 2)
  const material = new MeshStandardMaterial({
    map: texture,
    alphaTest: 0.5,
    side: DoubleSide,
    roughness: 1,
  })
  const mesh = new Mesh(new PlaneGeometry(width, height), material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  let turned = 0
  return {
    mesh,
    /** Puts the doodle's 0, 0 at a place on the page. */
    show(strokes: readonly Stroke[], x: number, y: number, seed: number) {
      context.clearRect(0, 0, width, height)
      paint(context, place(strokes, [width / 2, foot]), seed, CUT_EDGE)
      texture.needsUpdate = true
      mesh.position.set(x, -y + foot - height / 2, PLAY_Z)
      mesh.visible = true
    },
    face(facing: 1 | -1) {
      turned = mix(turned, facing < 0 ? Math.PI : 0, 0.25)
      mesh.rotation.y = turned
    },
  }
}
type Cutout = ReturnType<typeof createCutout>

/** As many of something as are needed now. The rest of them are hidden. */
const createPool = <T extends { mesh: { visible: boolean } }>(
  create: () => T,
) => {
  const all: T[] = []
  return (count: number): T[] => {
    while (all.length < count) all.push(create())
    all.forEach(({ mesh }, index) => {
      mesh.visible = index < count
    })
    return all.slice(0, count)
  }
}

const createPencil = () => {
  const pencil = new Group()
  const part = (
    geometry: ConeGeometry | CylinderGeometry,
    color: string,
    y: number,
  ) => {
    const material = new MeshStandardMaterial({
      color,
      roughness: 0.5,
      flatShading: true,
    })
    const mesh = new Mesh(geometry, material)
    mesh.position.y = y
    mesh.castShadow = true
    pencil.add(mesh)
    return mesh
  }
  part(new ConeGeometry(5, 14, 6), "#33333d", 7).rotation.x = Math.PI
  part(new CylinderGeometry(15, 5, 32, 6), "#f0d2a0", 30)
  part(new CylinderGeometry(15, 15, 250, 6), "#f7c325", 171)
  part(new CylinderGeometry(16, 16, 22, 12), "#b9bcc4", 306)
  part(new CylinderGeometry(15, 15, 26, 12), "#ee8d9c", 330)
  pencil.rotation.set(0.5, 0, -0.55)
  return pencil
}

/** The page behind it all, with its lines and what is written on it. */
const createPages = () => {
  const pages = new Group()
  for (let x = LEVEL.left; x < LEVEL.arena.right; x += PAGE_WIDTH) {
    const { context, texture } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT, 1.5)
    context.fillStyle = "#fbf9f1"
    context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
    context.fillStyle = "#cfe0ee"
    for (let y = 40; y < PAGE_HEIGHT; y += 36) {
      context.fillRect(0, y, PAGE_WIDTH, 1.5)
    }
    context.fillStyle = "#f0b5b5"
    context.fillRect(90, 0, 2, PAGE_HEIGHT)
    context.fillStyle = NOTE_COLOR
    context.textAlign = "center"
    for (const { at, text, size } of NOTES) {
      context.font = `${size}px "${FONT}"`
      text.split("\n").forEach((each, index) => {
        context.fillText(each, at[0] - x, at[1] + (index - 0.5) * size * 1.6)
      })
    }
    // Bent a little at both sides, as in a notebook that lies open.
    const geometry = new PlaneGeometry(PAGE_WIDTH, PAGE_HEIGHT, 48, 1)
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i += 1) {
      const side = Math.abs(position.getX(i)) / (PAGE_WIDTH / 2)
      position.setZ(i, -22 * side ** 8)
    }
    geometry.computeVertexNormals()
    const page = new Mesh(
      geometry,
      new MeshStandardMaterial({ map: texture, roughness: 1 }),
    )
    page.position.set(x + PAGE_WIDTH / 2, -PAGE_HEIGHT / 2, 0)
    page.receiveShadow = true
    pages.add(page)
  }
  return pages
}

const createSpiral = () => {
  const gap = 44
  const count = Math.floor((LEVEL.arena.right - LEVEL.left) / gap)
  const rings = new InstancedMesh(
    new TorusGeometry(20, 3, 8, 24),
    new MeshStandardMaterial({
      color: "#9aa0ab",
      metalness: 0.7,
      roughness: 0.35,
    }),
    count,
  )
  const turn = new Matrix4().makeRotationY(Math.PI / 2 - 0.2)
  for (let i = 0; i < count; i += 1) {
    const at = new Matrix4().makeTranslation(
      LEVEL.left + (i + 0.5) * gap,
      -8,
      4,
    )
    rings.setMatrixAt(i, at.multiply(turn))
  }
  rings.castShadow = true
  rings.frustumCulled = false
  return rings
}

const crayonTexture = (paper: string, color: string) => {
  const { context, texture } = canvasOf(256, 256, 1)
  context.fillStyle = paper
  context.fillRect(0, 0, 256, 256)
  const shape: Point[] = [
    [-20, -20],
    [276, -20],
    [276, 276],
    [-20, 276],
  ]
  // 256 is so many gaps wide that the lines go on into the next tile.
  paint(context, crayon(shape, color, 16, 6), 5)
  texture.wrapS = texture.wrapT = RepeatWrapping
  return texture
}

/** The game as paper cut-outs that stand on a notebook. */
export const createThreeView = (): View => {
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  document.body.appendChild(renderer.domElement)

  const scene = new Scene()
  scene.background = new Color("#6b4a35")
  const eye = new PerspectiveCamera(
    VIEW_ANGLE,
    PAGE_WIDTH / PAGE_HEIGHT,
    100,
    4000,
  )

  scene.add(new AmbientLight("#fff4e6", 1.7))
  const lamp = new DirectionalLight("#fff1d6", 2.3)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(2048, 2048)
  lamp.shadow.radius = 5
  lamp.shadow.bias = -0.0008
  Object.assign(lamp.shadow.camera, {
    left: -900,
    right: 900,
    top: 650,
    bottom: -650,
    near: 10,
    far: 2600,
  })
  scene.add(lamp, lamp.target)

  const glow = new PointLight("#ff6a20", 0, 700, 1)
  scene.add(glow)

  scene.add(createPages(), createSpiral())

  const scenery = SCENERY.map(({ at: [x, y], hangs, doodle }) => {
    const cutout = hangs
      ? createCutout(180, 180, 90)
      : createCutout(260, 380, 360)
    cutout.show(doodle(0), x, y, x)
    cutout.mesh.position.z = hangs ? 24 : 34
    scene.add(cutout.mesh)
    return { cutout, hangs, x }
  })

  // Ground, lava and rocks are blocks, stretched to where they are now.
  const block = (material: MeshStandardMaterial, casts = true) => {
    const mesh = new Mesh(new BoxGeometry(1, 1, 1), material)
    mesh.castShadow = casts
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const stretch = (
    mesh: Mesh,
    left: number,
    right: number,
    top: number,
    bottom: number,
    depth = LEDGE,
  ) => {
    mesh.scale.set(Math.max(0.01, right - left), bottom - top, depth)
    mesh.position.set((left + right) / 2, -(top + bottom) / 2, LEDGE / 2)
  }
  const earth = crayonTexture("#efdcbf", "#d2ae82")
  const pits = [...LEVEL.pits, LEVEL.trick]
  const grounds = Array.from({ length: pits.length + 1 }, () => {
    const map = earth.clone()
    return block(new MeshStandardMaterial({ map, roughness: 1 }))
  })
  const heat = crayonTexture("#ffa04a", "#ee4f1d")
  const lavas = pits.map(() => {
    const map = heat.clone()
    return block(
      new MeshStandardMaterial({
        map,
        emissive: "#ff5a1f",
        emissiveMap: map,
        emissiveIntensity: 0.9,
      }),
      false,
    )
  })
  const stone = crayonTexture("#dddbd5", "#a5a29b")
  const rocks = LEVEL.rocks.map(() =>
    block(new MeshStandardMaterial({ map: stone, roughness: 1 })),
  )

  const drawTerrain = (game: Game, time: number) => {
    let from: number = LEVEL.left - 400
    const solid = (index: number, to: number) => {
      const ground = grounds[index]
      stretch(ground, from, to, GROUND_Y, PAGE_HEIGHT + 60)
      const { map } = ground.material as MeshStandardMaterial
      map!.repeat.set((to - from) / 200, 1)
    }
    game.terrain.pits.forEach(({ left, right }, index) => {
      solid(index, left)
      const top = LAVA_Y - 20 + Math.sin(time / 18 + index) * 4
      stretch(lavas[index], left, right, top, PAGE_HEIGHT + 60, LEDGE - 6)
      const { map } = lavas[index].material as MeshStandardMaterial
      map!.repeat.set((right - left) / 200, 1)
      map!.offset.set(time / 700, Math.sin(time / 40) * 0.05)
      from = right
    })
    solid(pits.length, LEVEL.arena.right + 400)
    LEVEL.rocks.forEach(({ left, right, y }, index) => {
      const part = Math.min(1, rocksDrawn(game) * LEVEL.rocks.length - index)
      rocks[index].visible = part > 0
      const wide = ((right - left) / 2) * Math.max(0, part)
      const middle = (left + right) / 2
      stretch(rocks[index], middle - wide, middle + wide, y, y + 26, 110)
    })
  }

  const cutoutPool = (width: number, height: number, foot: number) =>
    createPool((): Cutout => {
      const cutout = createCutout(width, height, foot)
      scene.add(cutout.mesh)
      return cutout
    })
  const player = cutoutPool(260, 190, 150)
  const goons = cutoutPool(130, 110, 90)
  const beasts = cutoutPool(420, 400, 220)
  const flames = cutoutPool(110, 110, 60)
  const ball = new SphereGeometry(1, 12, 10)
  const looks = {
    bullet: new MeshStandardMaterial({ color: "#3a3a44", roughness: 0.4 }),
    water: new MeshStandardMaterial({
      color: "#39b6ee",
      roughness: 0.1,
      emissive: "#1272a8",
      emissiveIntensity: 0.4,
    }),
  }
  const shots = createPool(() => {
    const mesh = new Mesh(ball, looks.bullet)
    mesh.castShadow = true
    scene.add(mesh)
    return { mesh }
  })
  const pencilModel = createPencil()
  scene.add(pencilModel)

  const camera = createCamera()
  /** How near the camera has come to what Waldo draws, from 0 to 1. */
  let near = 0
  let focus = { x: 0, y: 0 }

  const drawFigures = (before: Game, game: Game, alpha: number) => {
    const time = game.step - 1 + alpha
    const seed = boil(time)
    const isDead = game.phase === "dead"
    const at = between(before.player, game.player, alpha)
    const isSeen = game.player.safe % 10 <= 5 || isDead
    for (const cutout of player(isSeen ? 1 : 0)) {
      const doodle = kid({ ...game.player, ...at }, game.weapon, isDead, time)
      cutout.show(doodle, at.x, at.y, seed)
      cutout.face(game.player.facing)
    }
    goons(game.goons.length).forEach((cutout, index) => {
      const goon = game.goons[index]
      cutout.show(badGuy(goon, isStrong(goon)), goon.x, GROUND_Y, seed)
      cutout.face(goon.facing)
    })
    const { beast } = game
    for (const cutout of beasts(beast ? 1 : 0)) {
      const { x, y } = between(before.beast, beast!, alpha)
      cutout.show(beastDoodle(beast!, time), x, y, seed)
      cutout.face(beast!.facing)
    }
    const back = 1 - alpha
    shots(game.shots.length).forEach(({ mesh }, index) => {
      const { kind, x, y, vx, vy } = game.shots[index]
      mesh.material = looks[kind]
      mesh.scale.setScalar(kind === "water" ? 9 : 7)
      mesh.position.set(x - vx * back, -(y - vy * back), PLAY_Z)
    })
    flames(game.fires.length).forEach((cutout, index) => {
      const { kind, x, y, vx, vy } = game.fires[index]
      const doodle = flame(FIRE_SIZE[kind] * 1.1, time + x)
      cutout.show(doodle, x - vx * back, y - vy * back, seed)
    })
    const tip = pencil(game, time)
    pencilModel.visible = tip !== null
    if (tip) pencilModel.position.set(tip.x, -tip.y, PLAY_Z + 12)
    return at
  }

  /** The nearest thing that burns shines on the paper. */
  const drawGlow = (game: Game, x: number, time: number) => {
    const [fire] = game.fires
    const { beast } = game
    const burns =
      beast?.kind === "dragon" && beast.heat > 0 && beast.mood !== "drawn"
    const pit = game.terrain.pits.find(
      ({ left, right }) => x > left - 500 && x < right + 500,
    )
    const source = fire ?? (burns ? beast : null)
    if (source) glow.position.set(source.x, -source.y, PLAY_Z + 60)
    else if (pit) {
      glow.position.set((pit.left + pit.right) / 2, -GROUND_Y + 30, PLAY_Z)
    }
    glow.intensity = source || pit ? 330 + Math.sin(time * 0.3) * 50 : 0
  }

  return {
    canvas: renderer.domElement,
    draw(before, game, alpha) {
      const { width, height, pixels } = fitPage(renderer.domElement)
      renderer.setPixelRatio(pixels)
      renderer.setSize(width, height, false)

      const time = game.step - 1 + alpha
      const at = drawFigures(before, game, alpha)
      drawTerrain(game, time)
      drawGlow(game, at.x, time)
      for (const { cutout, hangs, x } of scenery) {
        const sway = Math.sin(time / 45 + x) * (hangs ? 0.05 : 0.015)
        cutout.mesh.rotation.z = sway
      }

      const { beast } = game
      const isDrawing = beast?.mood === "drawn"
      if (isDrawing) focus = { x: beast.x, y: beast.y }
      near = mix(near, isDrawing ? 1 : 0, 0.06)
      const middle = camera(at.x, time / STEPS_PER_SECOND) + PAGE_WIDTH / 2
      const shake = shaking(game, time)
      const look = {
        x: mix(middle, focus.x, near * 0.5) + Math.sin(time * 1.9) * shake * 9,
        y:
          mix(PAGE_HEIGHT / 2, focus.y, near * 0.4) +
          Math.cos(time * 2.3) * shake * 6,
      }
      const distance = DISTANCE * (1 - near * 0.24)
      eye.position.set(look.x + near * 150, -look.y + 150, distance)
      eye.lookAt(look.x, -look.y, PLAY_Z)
      lamp.position.set(middle - 420, 420, 1000)
      lamp.target.position.set(middle, -PAGE_HEIGHT / 2, 0)
      renderer.render(scene, eye)
    },
  }
}
