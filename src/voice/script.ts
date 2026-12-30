import { isBenji, REMARKS, SCRIPT } from "@/src/sim/lines"

type Beat = keyof typeof SCRIPT | keyof typeof REMARKS
export type Line = Readonly<{ text: string; scene: string; about: string }>

/** All of it in the order in which it is heard, with what goes on meanwhile. */
const SCENES: readonly (readonly [string, string, readonly Beat[]])[] = [
  [
    "Level 1: the forest",
    "You're telling the story, and making it up as you go.",
    [
      "intro",
      "band",
      "artists",
      "oscar",
      "bird",
      "lava",
      "goons",
      "lake",
      "rocks",
      "moreGoons",
      "babyLava",
      "wider",
      "crossed",
      "quiet",
      "tiger",
    ],
  ],
  [
    "Dash's tiger",
    "Dash draws your tiger over as an anime one.",
    ["anime", "skates", "crash"],
  ],
  [
    "Juno's tiger",
    "Juno's looks real. It scares you.",
    ["real", "stripes", "bald"],
  ],
  [
    "Morgan's tiger",
    "Morgan's is made of paper shapes, and you want a normal one.",
    ["abstract", "normal", "rug", "iSaid", "floor", "yourself", "atLast"],
  ],
  [
    "Morgan's other tiger",
    "It keeps changing its shape, and you color it in.",
    ["front", "holes", "colored", "twoOfThem"],
  ],
  [
    "Benji's tiger",
    "It's disgusting, it eats people, and Gary lives in it.",
    ["weird", "eaten", "inside", "gary", "mum"],
  ],
  [
    "Benji's other tiger",
    "It's huge, it has too many legs, and it falls over.",
    ["lodgers", "under", "timber", "moreLegs", "over"],
  ],
  [
    "The big finish: they fight over one tiger",
    "You're the boss of all four of them, and nobody listens.",
    [
      "all",
      "grabbing",
      "whole",
      "rubOut",
      "rubbedOut",
      "bigger",
      "broke",
      "fridge",
    ],
  ],
  [
    "The other big finish: they cut up the page",
    "Everybody wants their own piece of it.",
    [
      "last",
      "share",
      "shoes",
      "mine",
      "exempt",
      "greedy",
      "scissors",
      "signed",
    ],
  ],
  [
    "The third big finish: the folded paper",
    "Each of them draws a part without seeing the others.",
    [
      "peeking",
      "touching",
      "stapling",
      "ripping",
      "paper",
      "decide",
      "goodPaper",
    ],
  ],
  ["They beat level 1", "You don't care AT ALL.", ["won"]],
  [
    "Level 2: the moon",
    "It's your dad's moon. You're showing off, and you miss him.",
    [
      "moon",
      "bowls",
      "tooGood",
      "noGravity",
      "forever",
      "jellies",
      "dad",
      "earth",
      "gravityBack",
      "landed",
      "mansion",
    ],
  ],
  [
    "The moon house",
    "Your dad's house stands up and fights. You try to help it, and it goes wrong.",
    [
      "houseUp",
      "bathrooms",
      "ceiling",
      "onHead",
      "floorAgain",
      "nobodyGets",
      "gold",
      "goIn",
      "nobody",
    ],
  ],
  ["They died", "One of these each time.", ["dead"]],
  ["They fell in the lava", "One of these each time.", ["burnt"]],
  [
    "They're just standing there",
    "You're bored. Your band is playing.",
    ["idle"],
  ],
]

const BENJI =
  "This one is BENJI, who is mad at you. It is made higher by itself."

export const LINES: readonly Line[] = SCENES.flatMap(([scene, about, beats]) =>
  beats.flatMap((beat) =>
    ({ ...SCRIPT, ...REMARKS })[beat].map((text) => ({
      text,
      scene,
      about: isBenji(text) ? BENJI : about,
    })),
  ),
)
