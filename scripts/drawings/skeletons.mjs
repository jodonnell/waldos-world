/*
 * How large each drawing is, where the game puts it, and where the parts of a creature hold on to each other. All who draw it keep to these, so that
 * the parts of one fit those of another. It looks to the right. `at` is what the game says it is
 * at: the middle of the feet, or the middle of the dragon.
 */
const PAGE = { width: 480, height: 460, at: [240, 440] }

/** What is all in one piece */
const prop = (at, scale) => ({
  width: 240,
  height: 240,
  at,
  scale,
  joints: { all: at },
})

export const skeletons = {
  hopper: {
    ...PAGE,
    scale: 0.25,
    joints: {
      legBack: [205, 370],
      legFront: [275, 370],
      armBack: [155, 290],
      armFront: [325, 290],
      body: [240, 370],
    },
  },
  thrower: {
    ...PAGE,
    scale: 0.25,
    joints: {
      armBack: [184, 285],
      legBack: [215, 385],
      legFront: [265, 385],
      armFront: [296, 285],
      body: [240, 390],
    },
  },
  strong: {
    ...PAGE,
    scale: 0.3,
    joints: {
      legBack: [200, 370],
      legFront: [280, 370],
      armBack: [130, 215],
      body: [240, 380],
      head: [240, 190],
      armFront: [350, 215],
    },
  },
  bird: {
    ...PAGE,
    scale: 0.27,
    joints: { wingFar: [250, 335], body: [240, 365], wingNear: [225, 350] },
  },
  dragon: {
    width: 700,
    height: 520,
    at: [320, 304],
    scale: 0.36,
    joints: {
      wingFar: [345, 200],
      tail: [150, 285],
      legBack: [215, 345],
      legFront: [425, 345],
      fire: [300, 185],
      body: [320, 270],
      head: [475, 225],
      wingNear: [300, 205],
    },
  },
  ...Object.fromEntries(
    [
      ["birds", 0.42],
      ["spiral", 0.42],
      ["star", 0.42],
      ["rocket", 0.46],
      ["fish", 0.46],
      ["box", 0.42],
      ["bolt", 0.44],
      ["skull", 0.44],
      ["saucer", 0.46],
      ["ball", 0.3],
      ["spiky", 0.2],
    ].map(([name, scale]) => [name, prop([120, 120], scale)]),
  ),
  ...Object.fromEntries(
    [
      ["house", 0.6],
      ["flower", 0.5],
      ["mountains", 0.8],
      ["somebody", 0.42],
      ["cactus", 0.46],
      ["snail", 0.46],
      ["grass", 0.26],
      ["fire", 0.3],
    ].map(([name, scale]) => [name, prop([120, 226], scale)]),
  ),
  // They are held by the handle, and the shots are where their heads are.
  gun: { ...prop([108, 102], 0.3), width: 360, height: 180 },
  soaker: { ...prop([108, 102], 0.3), width: 360, height: 180 },
  bullet: { ...prop([292, 60], 0.3), width: 360, height: 120 },
  drop: { ...prop([292, 60], 0.3), width: 360, height: 120 },
  boom: prop([120, 120], 0.5),
  puff: prop([120, 120], 0.45),
  cloud: { ...prop([180, 110], 0.55), width: 360, height: 220 },
  sun: { ...prop([180, 180], 0.55), width: 360, height: 360 },
  rock: { ...prop([180, 20], 0.5), width: 360, height: 120 },
  ...Object.fromEntries(
    [0, 1, 2].map((kind) => [
      `tree${kind}`,
      {
        width: 640,
        height: 470,
        at: [320, 440],
        scale: 1,
        joints: { all: [320, 440] },
      },
    ]),
  ),
}
