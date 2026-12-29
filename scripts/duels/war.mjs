/*
 * What there is in the fight over one tiger, besides the tiger: what each of the four kids
 * draws with, their crowns, and what they throw. Each is drawn around its own 0, 0, as large
 * as it is seen. What hurts gets a red edge, whoever has drawn it.
 */
import { DEFS, eye, INK, range, st, word } from "./benji.mjs"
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

const HURTS = "#e0202b"
const NIGHT = "#1b1f3b"
const line = (wide = 4, color = NIGHT) =>
  `stroke="${color}" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round"`

const defs = `${DEFS}${paperDefs}<defs>
<linearGradient id="pen" x2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#fff"/><stop offset=".56" stop-color="#cfd9ee"/><stop offset="1" stop-color="#b9c6e4"/></linearGradient>
<linearGradient id="cap" x2="1"><stop stop-color="#5fd0ff"/><stop offset=".55" stop-color="#19a7ec"/><stop offset=".56" stop-color="#0d7fc4"/><stop offset="1" stop-color="#0a6cab"/></linearGradient>
<linearGradient id="wood" x2="1"><stop stop-color="#5a2c10"/><stop offset=".18" stop-color="#a8642c"/><stop offset=".34" stop-color="#e0a064"/><stop offset=".42" stop-color="#b87434"/><stop offset=".72" stop-color="#7c4218"/><stop offset="1" stop-color="#3c1b08"/></linearGradient>
<linearGradient id="shaved" x2="1"><stop stop-color="#a57a48"/><stop offset=".35" stop-color="#f7dfb4"/><stop offset="1" stop-color="#8f6234"/></linearGradient>
<linearGradient id="tin" x2="1"><stop stop-color="#5b5f66"/><stop offset=".3" stop-color="#f4f6f8"/><stop offset=".45" stop-color="#9aa0a8"/><stop offset=".8" stop-color="#6c727b"/><stop offset="1" stop-color="#3b3f45"/></linearGradient>
<linearGradient id="rubber" x2="1"><stop stop-color="#a95f6c"/><stop offset=".35" stop-color="#f6b5bd"/><stop offset="1" stop-color="#8c4552"/></linearGradient>
<linearGradient id="bronze" x2="1" y2="1"><stop stop-color="#5d3413"/><stop offset=".22" stop-color="#e7b878"/><stop offset=".36" stop-color="#a56a2f"/><stop offset=".62" stop-color="#f3d3a0"/><stop offset=".78" stop-color="#8d5320"/><stop offset="1" stop-color="#3d1f09"/></linearGradient>
<radialGradient id="ruby" cx=".35" cy=".3"><stop stop-color="#ffc4c4"/><stop offset=".25" stop-color="#d02030"/><stop offset="1" stop-color="#38040a"/></radialGradient>
<linearGradient id="crayon" x2="1"><stop stop-color="#94dc5a"/><stop offset=".45" stop-color="#5fb52f"/><stop offset="1" stop-color="#3a7a1a"/></linearGradient>
<linearGradient id="comet" x2="0" y2="1"><stop stop-color="#19a7ec" stop-opacity="0"/><stop offset=".6" stop-color="#5fd0ff" stop-opacity=".75"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="bone" x2="1"><stop stop-color="#fffdf0"/><stop offset=".5" stop-color="#e2cfa4"/><stop offset="1" stop-color="#6b4c26"/></linearGradient>
<linearGradient id="sleeve" x2="1"><stop stop-color="#5f8cf0"/><stop offset=".12" stop-color="#3b6fd1"/><stop offset=".8" stop-color="#3563bf"/><stop offset="1" stop-color="#234a98"/></linearGradient>
<linearGradient id="gum" x2="1"><stop stop-color="#ffc2cf"/><stop offset=".15" stop-color="#f79aae"/><stop offset=".82" stop-color="#ee859c"/><stop offset="1" stop-color="#c95f78"/></linearGradient>
<linearGradient id="earth" x2="0" y2="1"><stop stop-color="#c9a56c"/><stop offset="1" stop-color="#8f6b3c"/></linearGradient>
<linearGradient id="mist" x2="0" y2="1"><stop stop-color="#5d7078"/><stop offset=".45" stop-color="#93a7ab"/><stop offset=".8" stop-color="#c3cbbf"/><stop offset="1" stop-color="#8d9778"/></linearGradient>
<linearGradient id="grass" x2="0" y2="1"><stop stop-color="#a6ab73"/><stop offset=".5" stop-color="#5f6d42"/><stop offset="1" stop-color="#27301f"/></linearGradient>
<filter id="far" x="-20%" width="140%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="near"><feGaussianBlur stdDeviation="1.2"/></filter>
<filter id="fiber"><feTurbulence type="fractalNoise" baseFrequency=".5 .03" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .15  0 0 0 0 .07  0 0 0 0 .02  .9 0 0 0 -.32"/><feComposite in2="SourceAlpha" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
</defs>`

const starOf = (points, far, near, turn = 0) =>
  range(points * 2)
    .map((i) => {
      const at = turn + (i * Math.PI) / points - Math.PI / 2
      const r = i % 2 ? near : far
      return `${(Math.cos(at) * r).toFixed(1)},${(Math.sin(at) * r).toFixed(1)}`
    })
    .join(" ")

/** The tip of each is at 0, 0. */
const tools = {
  // Dash's felt pen, with a sticker on it.
  animeTool: `<path d="M-5 -18 L0 0 L5 -18Z" fill="#0d7fc4" ${line(3)}/><path d="M-13 -112 V-32 Q-12 -20 -6 -17 H6 Q12 -20 13 -32 V-112Z" fill="url(#pen)" ${line()}/><path d="M-13 -116 V-74 H13 V-116 Q0 -122 -13 -116Z" fill="url(#cap)" ${line()}/><path d="M10 -112 q8 2 8 12 v24" fill="none" ${line()}/><path d="M-7 -110 v30" ${line(4, "#c8f0ff")}/><polygon points="${starOf(5, 10, 4.4)}" transform="translate(0 -52)" fill="#ffd93b" ${line(2.5)}/>`,
  // Morgan's brush. The paint on it is still wet.
  abstractTool: cutOut(
    `<path d="M-17 -40 C-20 -22 -10 -10 0 0 C10 -10 20 -22 17 -40Z" fill="${BLACK}"/><polygon points="-15,-58 15,-58 17,-38 -17,-38" fill="#c9c4b4"/><polygon points="-6,-140 7,-140 12,-58 -11,-58" fill="${YELLOW}"/><polygon points="-6,-140 7,-140 8,-122 -7,-122" fill="${RED}"/>`,
  ),
  // Juno's pencil could be picked up.
  realTool: `<g filter="url(#fiber)"><path d="M-10 -126 H10 V-30 Q6 -24 3 -30 Q0 -24 -3 -30 Q-6 -24 -10 -30Z" fill="url(#wood)"/><path d="M-10 -31 Q-6 -24 -3 -30 Q0 -24 3 -30 Q6 -24 10 -31 L2.6 -7 H-2.6Z" fill="url(#shaved)"/></g><path d="M-3 -9 L0 0 L3 -9 Q0 -7 -3 -9Z" fill="#26262a"/><path d="M-1 -8 L0 -2" stroke="#8a8a92" stroke-width="1"/><rect x="-10.5" y="-140" width="21" height="15" fill="url(#tin)"/><path d="M-10.5 -136 h21 M-10.5 -130 h21" stroke="#2c2f34" stroke-width="1" opacity=".6"/><path d="M-9.5 -140 V-150 Q-8 -156 0 -156 Q8 -156 9.5 -150 V-140Z" fill="url(#rubber)"/>`,
  // Benji's crayon, which he has bitten, and which looks at him.
  weirdTool: `<path d="M-10 -22 Q-7 -2 0 0 Q8 -1 10 -22Z" fill="url(#crayon)" ${st(4)}/><path d="M-17 -84 q5 -9 10 -2 q5 -11 12 -3 q6 -8 12 4 V-22 H-17Z" fill="url(#crayon)" ${st(4)}/><path d="M-17 -72 L17 -76 V-32 L-17 -28Z" fill="#f4efdf" ${st(3.5)}/>${eye(1, -52, 13, 1.2, "#5fb52f")}<path d="M-17 -40 q-12 2 -14 12 M17 -44 q12 0 15 -10" fill="none" ${st(5)}/>`,
}

/** The middle of the lower edge of each is at 0, 0. */
const crowns = {
  animeCrown: `<path d="M-44 2 L-54 -46 L-26 -24 L0 -64 L26 -24 L54 -46 L44 2 Q0 12 -44 2Z" fill="#19a7ec" ${line(5)}/><path d="M8 5 L16 -34 L26 -24 L54 -46 L44 2 Q26 6 8 5Z" fill="#0d7fc4"/><path d="M-44 2 L-54 -46 L-26 -24 L0 -64 L26 -24 L54 -46 L44 2 Q0 12 -44 2Z" fill="none" ${line(5)}/><path d="M-42 -10 Q0 0 42 -10" fill="none" ${line(4)}/><path d="M-44 -30 l5 18 M-6 -44 l-10 18" ${line(6, "#c8f0ff")}/><polygon points="${starOf(4, 20, 5)}" transform="translate(-54 -50)" fill="#fff" ${line(2.5)}/><polygon points="${starOf(4, 14, 4)}" transform="translate(54 -50)" fill="#fff" ${line(2.5)}/><circle cy="-66" r="8" fill="#ff5fa2" ${line(3.5)}/>`,
  abstractCrown: cutOut(
    `<polygon points="-46,4 -56,-40 -28,-20 -8,-62 14,-22 50,-52 44,4" fill="${BLACK}"/><polygon points="-40,-2 -28,-20 -16,-2" fill="${RED}"/><circle cx="0" cy="-18" r="9" fill="${YELLOW}"/><polygon points="18,-2 32,-26 40,-2" fill="${TEAL}"/><circle cx="-8" cy="-62" r="8" fill="${CREAM}"/>`,
  ),
  realCrown: `<g><path d="M-44 0 L-52 -42 Q-40 -26 -26 -24 Q-10 -30 0 -62 Q10 -30 26 -24 Q40 -26 52 -42 L44 0 Q0 10 -44 0Z" fill="url(#bronze)" stroke="#2c1606" stroke-width="1.6"/><path d="M-42 -11 Q0 -1 42 -11" fill="none" stroke="#f8e2ba" stroke-width="1.6"/><path d="M-43 -14 Q0 -4 43 -14" fill="none" stroke="#3b1c07" stroke-width="1.4"/>${[
    [-52, -44, 5],
    [0, -64, 6],
    [52, -44, 5],
  ]
    .map(
      ([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ruby)"/>`,
    )
    .join(
      "",
    )}<ellipse cy="-22" rx="9" ry="11" fill="url(#ruby)" stroke="#3b1c07" stroke-width="1.5"/>${[-30, 30].map((x) => `<circle cx="${x}" cy="-5" r="4.5" fill="url(#ruby)"/>`).join("")}<path d="M-46 -24 L-41 -4" stroke="#fff" stroke-width="2" opacity=".55" filter="url(#near)"/></g>`,
  // It is a hand.
  weirdCrown: `<path d="M-44 4 C-50 -10 -58 -26 -57 -40 C-56 -50 -45 -50 -43 -40 L-36 -22 L-34 -50 C-33 -62 -20 -62 -20 -50 L-17 -26 L-7 -60 C-5 -72 9 -72 9 -59 L11 -26 L20 -51 C24 -62 37 -58 34 -46 L32 -22 L42 -38 C49 -47 60 -40 55 -30 C50 -16 46 -8 44 4 Q0 14 -44 4Z" fill="url(#crayon)" ${st(5)}/>${[
    [-50, -42],
    [-27, -52],
    [1, -61],
    [28, -50],
    [50, -36],
  ]
    .map(
      ([x, y]) =>
        `<path d="M${x - 5} ${y} q5 -7 10 0" stroke="#e33d5b" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    )
    .join(
      "",
    )}${eye(0, -10, 14, 0.8, "#c93030")}<path d="M-32 -8 q5 5 10 1 M22 -8 q5 4 10 -1" fill="none" ${st(3)}/>`,
}

const things = {
  star: [
    [-36, -36, 72, 72],
    `<polygon points="${starOf(4, 32, 11)}" fill="#8fe3ff" ${line(8, HURTS)}/><polygon points="${starOf(4, 32, 11)}" fill="#8fe3ff" ${line(2.5)}/><path d="M0 -30 L0 0 L30 0 L9 9 L0 30 L-9 9Z" fill="#3cb9ee" opacity=".7"/><circle r="7" fill="${NIGHT}"/><path d="M-16 -9 L-9 -16" ${line(4, "#fff")}/>`,
  ],
  block: [
    [-34, -34, 70, 72],
    cutOut(
      `<polygon points="-27,-25 25,-28 28,25 -25,28" fill="${HURTS}"/><polygon points="-21,-20 20,-22 22,20 -20,22" fill="${BLUE}"/><polygon points="-21,-20 20,-22 -20,22" fill="#2f69a8"/><circle r="10" fill="${YELLOW}"/><circle cx="2" cy="1" r="4" fill="${BLACK}"/>`,
    ),
  ],
  ball: [
    [-30, -30, 60, 60],
    `<circle r="25" fill="none" ${st(9).replace(INK, HURTS)}/>${eye(0, 0, 22, 0, "#5fb52f")}`,
  ],
  bobRound: [
    [-52, -52, 106, 108],
    cutOut(
      `<circle r="45" fill="${HURTS}"/><circle r="38" fill="${YELLOW}"/><path d="M0 -38 A38 38 0 0 1 0 38Z" fill="#e08a1e"/><circle r="12" fill="${CREAM}"/><circle r="5" fill="${BLACK}"/>`,
    ),
  ],
  bobSquare: [
    [-54, -54, 110, 112],
    cutOut(
      `<polygon points="-46,-43 43,-46 46,43 -43,46" fill="${HURTS}"/><polygon points="-39,-37 37,-39 39,37 -37,39" fill="${BLUE}"/><polygon points="-39,-37 0,-38 0,38 -37,39" fill="#2f69a8"/><circle r="12" fill="${CREAM}"/><circle r="5" fill="${BLACK}"/>`,
    ),
  ],
  bobThree: [
    [-62, -66, 126, 118],
    cutOut(
      `<polygon points="0,-58 54,42 -54,42" fill="${HURTS}"/><polygon points="0,-44 42,35 -42,35" fill="${TEAL}"/><polygon points="0,-44 0,35 -42,35" fill="#46b8aa"/><circle cy="6" r="12" fill="${CREAM}"/><circle cy="6" r="5" fill="${BLACK}"/>`,
    ),
  ],
  // One claw has gone through the page.
  slash: [
    [-26, -72, 52, 144],
    `<path d="M17 -66 C13 -30 6 4 -17 66 C-10 20 -4 -20 17 -66Z" fill="#fdf8ea" stroke="#b9ad92" stroke-width="6"/><path d="M17 -66 C13 -30 6 4 -17 66 C-10 20 -4 -20 17 -66Z" fill="#0c0808" stroke="${HURTS}" stroke-width="3"/>`,
  ],
  // As real as the paw that they are on, from which they point to the left.
  claws: [
    [-44, -42, 60, 84],
    [-24, 0, 24]
      .map(
        (y) =>
          `<path d="M12 ${y - 9} C-8 ${y - 13} -26 ${y - 8} -38 ${y + 8} C-24 ${y + 2} -8 ${y + 5} 12 ${y + 9}Z" fill="url(#bone)" stroke="#3b2812" stroke-width="1.2"/><path d="M8 ${y - 5} C-6 ${y - 8} -18 ${y - 6} -27 ${y}" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`,
      )
      .join(""),
  ],
  toothTop: [
    [-38, -40, 76, 56],
    `<path d="M-31 0 C-36 -20 -24 -30 0 -30 C24 -30 36 -20 31 0Z" fill="none" ${st(9).replace(INK, HURTS)}/><path d="M-31 0 C-36 -20 -24 -30 0 -30 C24 -30 36 -20 31 0Z" fill="url(#lick)" ${st(3.5)}/>${range(
      5,
    )
      .map(
        (i) =>
          `<path d="M${-29 + i * 11.8} -5 h11 l-1 14 q-4.500 4 -9 0Z" fill="url(#${i === 3 ? "gold" : "tooth"})" ${st(2.4)}/>`,
      )
      .join(
        "",
      )}<path d="M-20 -21 q10 -5 18 -4" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`,
  ],
  toothLow: [
    [-38, -16, 76, 50],
    `<path d="M-30 0 C-34 17 -24 25 0 25 C24 25 34 17 30 0Z" fill="none" ${st(9).replace(INK, HURTS)}/><path d="M-30 0 C-34 17 -24 25 0 25 C24 25 34 17 30 0Z" fill="url(#lick)" ${st(3.5)}/>${range(
      5,
    )
      .map(
        (i) =>
          `<path d="M${-28 + i * 11.4} 5 h10.600 l-1 -13 q-4.300 -4 -8.600 0Z" fill="url(#tooth)" ${st(2.4)}/>`,
      )
      .join("")}`,
  ],
  boot: [
    [-18, -16, 40, 24],
    `<path d="M-11 -11 H1 Q3 -4 13 -3 Q18 0 15 5 H-12Z" fill="#c93030" ${st(3)}/><path d="M-12 5 H15" stroke="#fff" stroke-width="3"/>`,
  ],
  meteor: [
    [-58, -56, 116, 116],
    `<polygon points="${starOf(5, 50, 27)}" fill="#ffe14a" ${line(10, HURTS)}/><polygon points="${starOf(5, 50, 27)}" fill="#ffe14a" ${line(3.5)}/><path d="M12 -20 L48 -14 L23 8 L30 41 L0 25Z" fill="#ffae22"/><path d="M-19 -10 L-5 -3 M19 -10 L5 -3" ${line(6)}/><ellipse cx="-11" cy="4" rx="5" ry="8" fill="${NIGHT}"/><ellipse cx="11" cy="4" rx="5" ry="8" fill="${NIGHT}"/><circle cx="-9" cy="1" r="2.500" fill="#fff"/><circle cx="13" cy="1" r="2.500" fill="#fff"/><path d="M-8 17 Q0 11 8 17 Q0 25 -8 17Z" fill="#7d1436" ${line(3)}/>`,
  ],
  comet: [
    [-40, -250, 80, 256],
    `<path d="M-32 0 C-26 -90 -10 -170 0 -245 C10 -170 26 -90 32 0Z" fill="url(#comet)"/><path d="M-14 0 C-10 -60 -4 -110 0 -160 C4 -110 10 -60 14 0Z" fill="#fff" opacity=".8"/>`,
  ],
  shock: [
    [-52, -66, 88, 72],
    `<path d="M-46 2 C-26 -4 -16 -20 -14 -58 C2 -48 6 -40 8 -26 C14 -32 20 -34 28 -34 C22 -22 26 -8 32 2Z" fill="#fff" ${line(9, HURTS)}/><path d="M-46 2 C-26 -4 -16 -20 -14 -58 C2 -48 6 -40 8 -26 C14 -32 20 -34 28 -34 C22 -22 26 -8 32 2Z" fill="#fff" ${line(3)}/><path d="M-22 -4 C-8 -14 -6 -26 -6 -38 M4 -4 C8 -12 12 -18 18 -22" fill="none" ${line(5, "#8fe3ff")}/>`,
  ],
  hole: [
    [-200, -40, 400, 60],
    `<path d="M-190 14 C-176 -4 -150 0 -132 -16 C-112 -34 -92 -14 -70 -24 C-50 -34 -26 -10 0 -20 C28 -34 50 -12 74 -26 C96 -36 112 -10 134 -14 C156 -14 176 0 190 14Z" fill="url(#earth)" ${st(4)}/><path d="M-120 -4 l14 6 M-60 -10 l10 8 M50 -8 l-12 7 M112 -4 l-14 7" ${st(3)}/>`,
  ],
  clod: [
    [-16, -14, 32, 28],
    `<path d="M-11 -3 L-4 -10 L7 -8 L12 1 L5 9 L-8 8Z" fill="#b8935c" ${st(3)}/>`,
  ],
  // Its lower edge is at 0. It has been used a lot.
  eraser: [
    [-86, -290, 172, 296],
    `<path d="M-72 -96 L-70 -14 Q-68 -2 -52 0 C-20 4 30 -2 54 0 Q70 -4 70 -20 L72 -96Z" fill="url(#gum)" ${st(6)}/><path d="M-66 -22 C-40 -6 -10 -16 20 -8 C40 -4 56 -12 66 -24 L66 -16 Q64 -4 52 -3 C20 -4 -20 2 -50 -4 Q-64 -6 -66 -22Z" fill="#8d6470" opacity=".55"/><path d="M-73 -276 Q0 -290 73 -276 V-92 Q0 -82 -73 -92Z" fill="url(#sleeve)" ${st(6)}/><path d="M-72 -258 Q0 -272 72 -258 M-72 -108 Q0 -98 72 -108" stroke="#fff" stroke-width="8" fill="none"/><path d="M-73 -276 Q0 -290 73 -276 V-92 Q0 -82 -73 -92Z" fill="none" ${st(6)}/><g transform="translate(0 -180) rotate(-4)" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M-60 -20 L-52 18 L-44 -8 L-36 18 L-28 -20"/><path d="M-22 18 L-10 -20 L2 18 M-18 5 H-3"/><path d="M8 -20 V18 H22"/><path d="M28 -19 V17 C46 18 46 -18 28 -19Z"/><ellipse cx="55" cy="0" rx="9" ry="18"/></g>`,
  ],
  crumb: [
    [-15, -10, 30, 20],
    `<path d="M-10 2 C-8 -7 2 -5 10 -4 C13 1 4 6 -4 6 C-9 7 -11 5 -10 2Z" fill="#f3a5b4" stroke="#a5566a" stroke-width="2.500"/>`,
  ],
  scrap: [
    [-16, -14, 32, 28],
    `<path d="M-12 -8 L-3 -10 L12 -6 L9 2 L11 9 L-1 7 L-10 10 L-8 1Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`,
  ],
  spark: [
    [-24, -24, 48, 48],
    `<polygon points="${starOf(4, 21, 6)}" fill="#ffc21a" ${st(3)}/>`,
  ],
  yell: [
    [-240, -60, 480, 190],
    `<g transform="rotate(-4)"><g transform="translate(0 0)">${word("SAD PAST", 68, "#5fd0ff", NIGHT)}</g><g transform="translate(20 66)">${word("METEOR!!", 80, "#ffe14a", HURTS)}</g></g>`,
  ],
  rip: [
    [-300, -110, 600, 190],
    `<g transform="rotate(-6)">${word("RRRIP!", 150, "#fffdf4", INK)}</g>`,
  ],
  dot: [[-34, -34, 68, 68], `<circle r="32" fill="#fff"/>`],
}

/** Some number from 0 to 1 that is always the same for `n`. */
const lot = (n) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453
  return x - Math.floor(x)
}
const blades = (count, seed, low, high, wide) =>
  range(count)
    .map((i) => {
      const x = lot(i + seed) * 420 - 10
      const tall = low + lot(i * 3 + seed) * (high - low)
      const lean = (lot(i * 7 + seed) - 0.35) * tall * 0.55
      const w = wide * (0.6 + lot(i * 5 + seed) * 0.8)
      return `<path d="M${x - w} 0 Q${x + lean * 0.2} ${-tall * 0.6} ${x + lean} ${-tall} Q${x + lean * 0.35 + w} ${-tall * 0.55} ${x + w} 0Z" fill="url(#grass)"/>`
    })
    .join("")

/** What each kid's page is made of. */
const pages = {
  mist: [
    [0, 0, 1000, 600],
    `<rect width="1000" height="600" fill="url(#mist)"/><g filter="url(#far)"><path d="M-40 400 L70 310 L150 370 L262 250 L340 330 L395 300 L520 410 L640 330 L700 356 L820 215 L905 340 L960 310 L1040 400 V500 H-40Z" fill="#6d8085" opacity=".7"/><path d="M-40 470 L120 392 L240 440 L430 350 L560 440 L730 400 L880 450 L1040 380 V520 H-40Z" fill="#74857f" opacity=".7"/><path d="M-40 490 Q160 420 340 465 T700 455 T1040 470 V600 H-40Z" fill="#7d8a6c"/><path d="M180 490 V350 M180 392 q-34 -10 -44 -46 M180 380 q30 -10 38 -44 M610 490 V395 M610 420 q-22 -8 -28 -32 M690 490 V320 M690 372 q-44 -14 -52 -60 M690 356 q36 -14 44 -56 M690 400 q30 -6 46 -34" stroke="#4c5a55" stroke-width="11" fill="none"/></g>`,
    0.6,
  ],
  grassFar: [
    [-10, -190, 420, 192],
    `<g opacity=".8" filter="url(#near)">${blades(70, 11, 60, 165, 3)}</g>`,
    1,
  ],
  grassNear: [[-10, -150, 420, 152], blades(46, 400, 45, 135, 4.5), 1.4],
  peeper: [[-46, -46, 92, 92], eye(0, 0, 36, 0, "#5fb52f"), 1.6],
  lid: [
    [-46, -46, 92, 92],
    `<circle r="37" fill="#9fcf74" ${st(4)}/><path d="M-34 4 Q0 24 34 4 M-22 14 l-5 10 M0 18 v12 M22 14 l5 10" fill="none" ${st(4)}/>`,
    1.6,
  ],
  dots: [
    [0, 0, 400, 300],
    range(20)
      .flatMap((x) =>
        range(15).map((y) => {
          const r = 9 * ((14 - y) / 14)
          return `<circle cx="${x * 20 + (y % 2) * 10}" cy="${y * 20 + 10}" r="${r.toFixed(1)}" fill="#ff8fc0"/>`
        }),
      )
      .join(""),
    1.2,
  ],
}

const withRatio = (pieces, box, ratio) =>
  Object.fromEntries(
    Object.entries(pieces).map(([name, svg]) => [name, [box, svg, ratio]]),
  )

export const war = {
  defs,
  pieces: {
    ...withRatio(tools, [-34, -162, 72, 166], 2),
    ...withRatio(crowns, [-78, -76, 156, 92], 2.6),
    ...Object.fromEntries(
      Object.entries(things).map(([name, [box, svg]]) => [
        name,
        [box, svg, name === "eraser" || name === "hole" ? 1.7 : 1.9],
      ]),
    ),
    ...pages,
  },
}
