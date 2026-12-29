/*
 * What there is in the fight over the page, besides what is on the sheet of war.mjs: the fur
 * of the arm that goes through all of it, in four ways, what is thrown, and Waldo's fence.
 */
import { DEFS, eye, INK, range, shoe, SKIN, st, word } from "./benji.mjs"
import {
  BLACK,
  BLUE,
  CREAM,
  cutOut,
  defs as paperDefs,
  RED,
  TEAL,
  YELLOW,
} from "./morgan.mjs"
import { drawPart } from "../tigers/render.mjs"

const HURTS = "#e0202b"
const NIGHT = "#1b1f3b"
const PURPLE = "#8a3fc0"
const LILAC = "#b06fe0"
const line = (wide = 4, color = NIGHT) =>
  `stroke="${color}" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round"`
/** Each of the letters is a bit crooked. */
const font = (family) => `font-family="${family}"`
const HAND = font("Chalkboard SE, Comic Sans MS")

const defs = `${DEFS}${paperDefs}<defs>
<linearGradient id="fur" x2="0" y2="1"><stop stop-color="#ffd27a"/><stop offset=".16" stop-color="#ffb13a"/><stop offset=".6" stop-color="#ff8d1a"/><stop offset=".62" stop-color="#e8650c"/><stop offset="1" stop-color="#d04f08"/></linearGradient>
<linearGradient id="fist" x2=".3" y2="1"><stop stop-color="#ffc75e"/><stop offset=".58" stop-color="#ff9a1f"/><stop offset=".6" stop-color="#ea6d10"/><stop offset="1" stop-color="#d9560a"/></linearGradient>
<linearGradient id="skin" x2="0" y2="1"><stop stop-color="#f9cdb8"/><stop offset=".45" stop-color="${SKIN}"/><stop offset="1" stop-color="#c06a58"/></linearGradient>
<radialGradient id="brass" cx=".36" cy=".28" r=".85"><stop stop-color="#fffbd6"/><stop offset=".22" stop-color="#ffdf5a"/><stop offset=".62" stop-color="#f0a818"/><stop offset="1" stop-color="#8e5206"/></radialGradient>
<radialGradient id="duck" cx=".36" cy=".28" r=".9"><stop stop-color="#fff6a8"/><stop offset=".5" stop-color="#ffd52e"/><stop offset="1" stop-color="#d98d0a"/></radialGradient>
<radialGradient id="shell" cx=".34" cy=".28" r=".85"><stop stop-color="#c98a4a"/><stop offset=".45" stop-color="#7c4417"/><stop offset="1" stop-color="#1c0c04"/></radialGradient>
<linearGradient id="spine" x2="1"><stop stop-color="#fff8e2"/><stop offset=".45" stop-color="#d9c290"/><stop offset="1" stop-color="#57391a"/></linearGradient>
<linearGradient id="soil" x2="0" y2="1"><stop stop-color="#5c4a2f"/><stop offset=".2" stop-color="#3f3220"/><stop offset="1" stop-color="#191209"/></linearGradient>
<filter id="dirt" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".045 .09" numOctaves="5" seed="5"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .03  0 0 0 0 .01  1.7 0 0 0 -.72"/><feComposite in2="SourceGraphic" operator="in" result="n"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="n"/></feMerge></filter>
<filter id="wax" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" result="d"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -5 0 0 3.75" result="holes"/><feComposite in="d" in2="holes" operator="in"/></filter>
<filter id="lead"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="2"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -4 0 0 2.9"/><feComposite in="SourceGraphic" operator="in"/></filter>
</defs>`

/** The middle of each is at 0. The next one goes on at its side, turned around. */
const LONG = 320
const HIGH = 205
const furs = {
  animeFur: `<rect x="-162" y="-98" width="324" height="196" fill="url(#fur)"/>${range(
    7,
  )
    .map((i) => {
      const x = -160 + i * 53
      const way = i % 2 ? 1 : -1
      return `<path d="M${x - 15} ${98 * way} Q${x - 6} ${20 * way} ${x + 8} ${-34 * way} Q${x + 14} ${30 * way} ${x + 19} ${98 * way}Z" fill="${NIGHT}"/>`
    })
    .join(
      "",
    )}<path d="M-162 -78 H162" ${line(9, "#fff0b8")} opacity=".75"/><path d="M-170 -98 H170 M-170 98 H170" ${line(10)}/>`,
  abstractFur: cutOut(
    `<rect x="-164" y="-98" width="84" height="196" fill="#f26419"/><rect x="-80" y="-98" width="82" height="196" fill="${YELLOW}"/><rect x="0" y="-98" width="82" height="196" fill="${RED}"/><rect x="80" y="-98" width="84" height="196" fill="${BLUE}"/><polygon points="-150,-98 -94,-98 -122,80" fill="${BLACK}"/><rect x="-60" y="-98" width="16" height="196" fill="${BLACK}"/><rect x="-32" y="-98" width="9" height="196" fill="${BLACK}"/><polygon points="12,98 70,98 41,-78" fill="${BLACK}"/><circle cx="122" cy="0" r="26" fill="${CREAM}"/><circle cx="122" cy="0" r="12" fill="${BLACK}"/>`,
  ),
  weirdFur: `<rect x="-162" y="-96" width="324" height="192" fill="url(#skin)"/>${[
    -128, -34, 62,
  ]
    .map(
      (x) =>
        `<path d="M${x - 4} -96 Q${x + 2} -40 ${x + 12} 4 Q${x + 26} -46 ${x + 28} -96Z" fill="#4a1525"/>`,
    )
    .join(
      "",
    )}${eye(-78, 34, 25, 1.4, "#5fb52f")}${eye(112, 12, 32, 1.9, "#4f8fe0")}${eye(22, 58, 15, 0.6, "#c93030")}<path d="M-140 66 q4 12 -2 20 M-120 70 q6 10 2 20 M66 72 q6 8 2 18 M84 68 q2 12 -6 18" fill="none" ${st(3)}/><path d="M-170 -96 H170 M-170 96 H170" ${st(9)}/>`,
}

const things = {
  // It flies to the right, knuckles first.
  fist: [
    [-190, -94, 284, 190],
    `<path d="M-184 -70 H-20 V70 H-184Z" fill="url(#fur)"/>${[-160, -108, -56]
      .map(
        (x, i) =>
          `<path d="M${x - 12} ${i % 2 ? 70 : -70} Q${x - 4} 0 ${x + 6} ${i % 2 ? -26 : 26} Q${x + 16} 0 ${x + 20} ${i % 2 ? 70 : -70}Z" fill="${NIGHT}"/>`,
      )
      .join(
        "",
      )}<path d="M-190 -70 H-20 M-190 70 H-20" ${line(8)}/><path d="M-46 -72 C-10 -96 44 -90 62 -66 C84 -60 90 -34 82 -18 C94 -2 92 20 80 30 C84 54 66 72 46 72 C20 90 -30 86 -48 66 C-66 26 -64 -34 -46 -72Z" fill="url(#fist)" ${line(9, HURTS)}/><path d="M-46 -72 C-10 -96 44 -90 62 -66 C84 -60 90 -34 82 -18 C94 -2 92 20 80 30 C84 54 66 72 46 72 C20 90 -30 86 -48 66 C-66 26 -64 -34 -46 -72Z" fill="none" ${line(5)}/><path d="M82 -18 C66 -10 48 -14 34 -22 M80 30 C62 36 46 30 32 22 M62 -66 C50 -66 40 -62 30 -56" fill="none" ${line(5)}/><path d="M-30 20 C-16 -2 22 2 34 18 C40 34 20 48 -4 46 C-24 46 -36 36 -30 20Z" fill="#ffd07a" ${line(5)}/><path d="M-22 -64 Q10 -78 40 -68" fill="none" ${line(8, "#fff0b8")}/>`,
  ],
  // Its wrist is at 0. It hangs down, as nobody told it what to do.
  hand: [
    [-30, -40, 92, 108],
    `<path d="M-22 -22 C2 -28 24 -20 34 -8 C48 -4 56 12 54 28 C53 38 43 37 42 27 L36 14 L42 46 C43 57 31 59 28 48 L20 20 L20 54 C19 65 7 65 6 54 L3 22 L-6 44 C-11 53 -22 47 -18 37 L-14 18 C-24 14 -28 -4 -22 -22Z" fill="url(#skin)" ${st(5)}/><path d="M44 32 q5 5 8 -2 M30 52 q6 5 9 -2 M8 59 q6 5 10 0 M-19 43 q3 6 9 2" fill="none" stroke="#e33d5b" stroke-width="6" stroke-linecap="round"/>`,
  ],
  runner: [
    [-44, -34, 64, 38],
    `<g transform="scale(-.46 .46)">${shoe("#c93030", "\u2605")}</g>`,
    [-34, -36, 68, 40],
  ],
  bell: [
    [-38, -40, 76, 80],
    `<path d="M-30 -30 Q0 -18 30 -30 L28 -18 Q0 -8 -28 -18Z" fill="#d02030" ${line(3.5)}/><circle cy="4" r="27" fill="url(#brass)" ${line(5)}/><path d="M-26 6 Q0 14 26 6" fill="none" ${line(5)}/><path d="M-26 1 Q0 9 26 1" fill="none" ${line(2.5, "#fff3b0")}/><circle cy="17" r="5" fill="${NIGHT}"/><path d="M0 18 V29" ${line(4)}/><path d="M-15 -10 Q-10 -17 -2 -18" fill="none" ${line(5, "#fffdf0")}/>`,
  ],
  // Off a tree that nobody has ever seen.
  burr: [
    [-56, -56, 112, 112],
    `${range(15)
      .map((i) => {
        const turn = (i * 360) / 15 + (i % 3) * 4
        const long = 46 + (i % 3) * 4
        return `<path transform="rotate(${turn})" d="M-7 -24 Q-3 -38 4 -${long} Q4 -36 8 -24Z" fill="url(#spine)" stroke="#2a1507" stroke-width="1"/>`
      })
      .join(
        "",
      )}<circle r="31" fill="none" stroke="${HURTS}" stroke-width="4"/><circle r="30" fill="url(#shell)"/><g filter="url(#dirt)"><circle r="29" fill="url(#shell)"/></g>${range(
      11,
    )
      .map((i) => {
        const [x, y] = [
          Math.cos(i * 2.4) * (4 + i * 2),
          Math.sin(i * 2.4) * (4 + i * 2),
        ]
        return `<path d="M${x - 3.5} ${y + 3} Q${x} ${y - 5} ${x + x * 0.35 + 2} ${y + y * 0.35 - 7} Q${x + 3} ${y - 2} ${x + 4} ${y + 3}Z" fill="url(#spine)" stroke="#2a1507" stroke-width=".8"/>`
      })
      .join(
        "",
      )}<ellipse cx="-11" cy="-15" rx="8" ry="4" fill="#fff" opacity=".35" transform="rotate(-35 -11 -15)"/>`,
  ],
  // It points at the tile that it will bring down the block on.
  pointer: [
    [-42, -20, 84, 84],
    cutOut(
      `<polygon points="-36,-14 36,-14 0,56" fill="${HURTS}"/><polygon points="-26,-8 26,-8 0,42" fill="${YELLOW}"/><circle cy="6" r="9" fill="${CREAM}"/><circle cy="6" r="4" fill="${BLACK}"/>`,
    ),
  ],
  // The best thing that Benji ever drew. It runs to the right.
  duck: [
    [-52, -76, 112, 92],
    `<path d="M-40 -14 C-50 -26 -46 -38 -36 -36 C-30 -30 -18 -30 -8 -34 C-18 -52 -6 -70 14 -68 C36 -66 40 -42 26 -30 C36 -18 32 4 12 8 H-18 C-34 8 -40 -2 -40 -14Z" fill="url(#duck)" ${st(5)}/><path d="M-26 -14 C-20 -26 0 -26 6 -14 C2 0 -18 2 -26 -14Z" fill="#ffe268" ${st(4)}/><path d="M32 -52 C44 -56 56 -50 56 -44 C54 -36 42 -34 32 -38Z" fill="#f2701e" ${st(4)}/><path d="M34 -45 H54" ${st(3)}/>${eye(17, -51, 13, 0.4, "#4f8fe0")}<path d="M8 -69 q-4 -8 3 -6 q3 -6 7 5" fill="none" ${st(4)}/>`,
  ],
  // Waldo's fence is made of these, one over the other. He pressed hard.
  plank: [
    [-24, -62, 48, 124],
    `<g filter="url(#wax)"><path d="M-13 -54 L-2 -58 L14 -52 L12 55 L-14 52Z" fill="${LILAC}"/><path d="M-10 -50 L9 -46 L-10 -34 L10 -26 L-10 -14 L10 -6 L-11 8 L10 14 L-11 28 L10 34 L-10 48" fill="none" stroke="${PURPLE}" stroke-width="7" stroke-linejoin="round"/><path d="M-13 -54 L-2 -58 L14 -52 L12 55 L-14 52Z" fill="none" ${line(7, "#6a2a9c")}/></g>`,
  ],
  sign: [
    [-128, -58, 256, 116],
    `<path d="M-116 -40 L112 -48 L118 40 L-110 48Z" fill="#fffdf4" ${line(3, "#d8c8e4")}/><g filter="url(#wax)"><path d="M-116 -40 L112 -48 L118 40 L-110 48Z" fill="none" ${line(9, PURPLE)}/><text text-anchor="middle" dominant-baseline="central" y="-2" font-size="39" font-weight="bold" ${HAND} fill="${PURPLE}" stroke="${PURPLE}" stroke-width="3" transform="rotate(-2)">KEEP OUT!</text></g>`,
  ],
  // Whatever Waldo thinks belongs on a page of his own.
  mine: [
    [-130, -150, 260, 300],
    `<g filter="url(#wax)" fill="none" ${line(8, PURPLE)}><path d="M-90 130 V10 L0 -50 L90 10 V130Z M-24 130 V74 H22 V130 M-66 36 h30 v26 h-30Z M36 36 h30 v26 h-30Z"/><path d="M-20 -62 L-24 -112 L-8 -92 L0 -122 L10 -92 L26 -112 L20 -62Z" fill="#ffd84a"/><path d="M-104 130 q12 -26 20 0 M84 130 q12 -26 20 0"/></g>`,
  ],
  gumline: [
    [-92, -6, 184, 160],
    `<rect x="-91" y="0" width="182" height="154" fill="url(#gums)"/>${range(6)
      .map((i) => {
        const x = -90 + i * 30.4
        const deep = 32 + ((i * 7) % 3) * 6
        return `<path d="M${x + 2} -2 H${x + 28} L${x + 25} ${deep} Q${x + 15} ${deep + 9} ${x + 5} ${deep}Z" fill="url(#${i === 4 ? "gold" : "tooth"})" ${st(3.5)}/>`
      })
      .join(
        "",
      )}<path d="M-60 86 q20 10 44 2 M20 104 q22 8 46 -4" fill="none" stroke="#ffb7c4" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
  ],
  soil: [
    [0, -4, 400, 200],
    `<rect width="400" height="196" fill="url(#soil)" filter="url(#dirt)"/>${range(
      16,
    )
      .map((i) => {
        const [x, y] = [(i * 67 + (i % 3) * 19) % 390, 26 + ((i * 89) % 150)]
        return `<ellipse cx="${x}" cy="${y}" rx="${5 + (i % 4) * 3}" ry="${3 + (i % 3) * 2}" fill="#8b7a5c" opacity="${0.35 + (i % 3) * 0.12}" transform="rotate(${i * 23} ${x} ${y})"/>`
      })
      .join("")}`,
  ],
  ow: [
    [-120, -60, 240, 124],
    `<g transform="rotate(-7)">${word("OW!", 90, "#ffe14a", HURTS)}</g>`,
  ],
  honk: [
    [-130, -52, 260, 110],
    `<g transform="rotate(6)">${word("HONK!", 72, "#fff3a0", INK)}</g>`,
  ],
  bubble: [
    [-30, -30, 60, 60],
    `<circle r="25" fill="none" ${line(5, "#fff")}/>`,
  ],
}

/** Each kid's name, as they write it: in the ground, and at the end below the drawing. */
const names = {
  animeName: `<g transform="rotate(-4)">${word("DASH!!", 62, "#19a7ec", NIGHT)}</g>`,
  abstractName: cutOut(
    [..."morgan"]
      .map(
        (letter, i) =>
          `<g transform="translate(${(i - 2.5) * 33} ${i % 2 ? -4 : 3}) rotate(${[-6, 4, -3, 7, -5, 3][i]})"><rect x="-16" y="-22" width="32" height="44" fill="${[RED, YELLOW, TEAL, "#f26419", BLUE, CREAM][i]}"/><text text-anchor="middle" dominant-baseline="central" font-size="38" font-weight="bold" ${font("Futura, Avenir Next")} fill="${[CREAM, BLACK, CREAM, BLACK, CREAM, RED][i]}">${letter}</text></g>`,
      )
      .join(""),
  ),
  realName: `<g filter="url(#lead)"><text text-anchor="middle" dominant-baseline="central" font-size="43" ${font("Snell Roundhand, Savoye LET")} fill="#23262c" stroke="#23262c" stroke-width="1.4" transform="rotate(-3)">Juno, age 8</text></g>`,
  weirdName: `<g transform="rotate(3)">${[..."benji"]
    .map((letter, i) =>
      letter === "i"
        ? `<path d="M${(i - 2) * 34} -4 V24" ${st(13)}/><path d="M${(i - 2) * 34} -4 V24" ${line(7, "#7fcf45")}/>${eye((i - 2) * 34, -24, 13, 0.7, "#c93030")}`
        : `<text x="${(i - 2) * 34}" y="${i % 2 ? 6 : -3}" text-anchor="middle" dominant-baseline="central" font-size="62" font-weight="bold" ${HAND} fill="#7fcf45" stroke="${INK}" stroke-width="8" stroke-linejoin="round" paint-order="stroke">${letter}</text>`,
    )
    .join("")}</g>`,
  waldoName: `<g filter="url(#wax)"><text text-anchor="middle" dominant-baseline="central" font-size="58" font-weight="bold" ${HAND} fill="${PURPLE}" stroke="${PURPLE}" stroke-width="4">WALDO</text></g>`,
  // What he writes that with. Its tip is at 0.
  waldoTool: `<path d="M-9 -20 Q-5 -2 0 0 Q6 -2 10 -20Z" fill="${PURPLE}" ${st(4)}/><path d="M-15 -120 H15 V-20 H-15Z" fill="${LILAC}" ${st(4)}/><path d="M-15 -104 H15 M-15 -36 H15" ${st(3.5)}/><text transform="translate(1 -70) rotate(90)" text-anchor="middle" dominant-baseline="central" font-size="19" font-weight="bold" ${HAND} fill="#fff">MINE</text>`,
}

/** Two pixels of the large tigers for each of these. */
const FUR_RATIO = 1.5
const drawFur = async (page) => {
  const drawn = await drawPart(page, "real", "fur", FUR_RATIO, "image/png")
  const [width, height] = drawn.size.map((each) => each * 0.8)
  const box = [-width / 2 + 4, -height / 2, width - 8, height]
  const svg = `<image href="${drawn.url}" x="${-width / 2}" y="${box[1]}" width="${width}" height="${height}"/>`
  return [box, svg, FUR_RATIO / 0.8]
}

export const drawPage = async (page) => ({
  defs,
  pieces: {
    realFur: await drawFur(page),
    ...Object.fromEntries(
      Object.entries(furs).map(([name, svg]) => [
        name,
        [[-LONG / 2, -HIGH / 2, LONG, HIGH], svg, 1.3],
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(things).map(([name, [box, svg, own]]) => [
        name,
        [own ?? box, svg, 1.9],
      ]),
    ),
    ...Object.fromEntries(
      Object.entries(names).map(([name, svg]) => [
        name,
        [
          name === "waldoTool" ? [-20, -126, 40, 130] : [-130, -48, 260, 96],
          svg,
          1.9,
        ],
      ]),
    ),
  },
})
