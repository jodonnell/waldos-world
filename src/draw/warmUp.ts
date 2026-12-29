import {
  Container,
  Mesh,
  Sprite,
  Text,
  type Renderer,
  type Texture,
  TilingSprite,
  type WebGLRenderer,
} from "pixi.js"

/**
 * Shows everything once before the game begins. Otherwise the graphics card is only given
 * a picture as it is first seen, and holds up the game for it.
 */
export const warmUp = (
  renderer: Renderer,
  stage: Container,
  /** Those that nothing on the stage has yet. */
  others: readonly Texture[],
): void => {
  const hidden: Container[] = []
  const textures = new Set(others)
  const visit = (each: Container) => {
    if (!each.visible) {
      hidden.push(each)
      each.visible = true
    }
    const hasTexture =
      each instanceof Sprite ||
      each instanceof Mesh ||
      each instanceof TilingSprite
    if (hasTexture && !(each instanceof Text)) textures.add(each.texture)
    for (const child of each.children) visit(child)
  }
  visit(stage)

  const all = new Container()
  for (const source of new Set([...textures].map(({ source }) => source))) {
    // It would be thrown out when it isn't seen for a minute, and be missed later.
    source.autoGarbageCollect = false
  }
  for (const texture of textures) {
    const sprite = new Sprite(texture)
    sprite.setSize(4)
    all.addChild(sprite)
  }
  stage.addChild(all)
  renderer.render(stage)
  // Reading something back waits until all of it is really done.
  const { gl } = renderer as WebGLRenderer
  gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  stage.removeChild(all)
  all.destroy({ children: true })
  for (const each of hidden) each.visible = false
}
