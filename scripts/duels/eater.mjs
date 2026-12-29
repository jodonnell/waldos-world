/*
 * The pieces of Benji's tiger that is too big for the page, and of the inside of its mouth.
 * Each is drawn around its own 0, 0, by which the game puts it in its place, as large as it is seen.
 */
import { flat } from "../tigers/flat.mjs"

const INK = "#3a1420"
const SKIN = "#e9a58c"
const DARK = "#b8604f"
const st = (wide = 5) =>
  `stroke="${INK}" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round"`
const range = (count) => Array.from({ length: count }, (_, index) => index)

const DEFS = `<defs>
<radialGradient id="eb" cx=".38" cy=".32"><stop stop-color="#fff"/><stop offset=".7" stop-color="#f3e6dc"/><stop offset="1" stop-color="#c99a90"/></radialGradient>
<linearGradient id="leg" x2="1"><stop stop-color="#c77763"/><stop offset=".3" stop-color="#f6c2ac"/><stop offset=".62" stop-color="${SKIN}"/><stop offset="1" stop-color="${DARK}"/></linearGradient>
<linearGradient id="tooth" x2="1" y2="1"><stop stop-color="#fffdf2"/><stop offset=".55" stop-color="#f3e9cd"/><stop offset="1" stop-color="#c9b083"/></linearGradient>
<linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff0a0"/><stop offset=".45" stop-color="#eab52a"/><stop offset="1" stop-color="#a86a10"/></linearGradient>
<linearGradient id="gums" x2="0" y2="1"><stop stop-color="#8f1f3d"/><stop offset=".55" stop-color="#cf3f60"/><stop offset="1" stop-color="#ee7f96"/></linearGradient>
<linearGradient id="tongue" x2="0" y2="1"><stop stop-color="#f58aa3"/><stop offset=".35" stop-color="#e5607e"/><stop offset="1" stop-color="#a42f50"/></linearGradient>
<radialGradient id="lick" cx=".36" cy=".3" r=".8"><stop stop-color="#ffadbf"/><stop offset=".55" stop-color="#ea6483"/><stop offset="1" stop-color="#b03355"/></radialGradient>
<radialGradient id="throat" cx=".5" cy=".56" r=".62"><stop stop-color="#2b0613"/><stop offset=".2" stop-color="#551229"/><stop offset=".48" stop-color="#96304b"/><stop offset=".8" stop-color="#c4536d"/><stop offset="1" stop-color="#d9687f"/></radialGradient>
<linearGradient id="spit" x2="0" y2="1"><stop stop-color="#dff29a" stop-opacity=".9"/><stop offset=".12" stop-color="#b9dc6c" stop-opacity=".86"/><stop offset="1" stop-color="#6f9a35" stop-opacity=".95"/></linearGradient>
<radialGradient id="fish" cx=".35" cy=".3" r=".85"><stop stop-color="#ffd28a"/><stop offset=".5" stop-color="#ff9a38"/><stop offset="1" stop-color="#c2501c"/></radialGradient>
<linearGradient id="shine" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="soft"><feGaussianBlur stdDeviation="9"/></filter>
</defs>`

const eye = (x, y, r, a = 0, c = "#7a4fd0") =>
  `<g transform="translate(${x} ${y})"><circle r="${r}" fill="url(#eb)" ${st(3.5)}/>${range(
    6,
  )
    .map((i) => {
      const t = i * 1.05 + x
      const at = (k, d = 0) =>
        `${r * k * Math.cos(t + d)} ${r * k * Math.sin(t + d)}`
      return `<path d="M${at(0.92)} Q${at(0.75, 0.3)} ${at(0.6)}" stroke="#d23b3b" stroke-width="${r * 0.05}" fill="none"/>`
    })
    .join(
      "",
    )}<g transform="translate(${r * 0.3 * Math.cos(a)} ${r * 0.3 * Math.sin(a)})"><circle r="${r * 0.52}" fill="${c}" stroke="#1a0c20" stroke-width="${r * 0.07}"/><circle r="${r * 0.25}" fill="#0a0508"/><circle cx="${-r * 0.17}" cy="${-r * 0.19}" r="${r * 0.13}" fill="#fff"/></g></g>`
const hat = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-13" y="-27" width="26" height="25" fill="#241018" ${st(3)}/><rect x="-13" y="-11" width="26" height="7" fill="#c42b2b"/><rect x="-22" y="-4" width="44" height="7" rx="3" fill="#241018" ${st(3)}/></g>`

/** One for each foot, to tell them apart by. */
const SHOES = [
  ["#d957a8", "\u2665"],
  ["#e8a81c", "\u25cf"],
  ["#2f9e57", "\u2605"],
  ["#c93030", "\u271a"],
  ["#2d5bcf", "\u25b2"],
  ["#f4f0e4", "\u25a0"],
  ["#8a4fc4", "\u2665"],
  ["#3f3f4b", "\u2605"],
]
/** Its sole is at 0, and its heel to the right. */
const shoe = (color, sign) => {
  const shape =
    "M-65 -14 C-68 -34 -60 -44 -44 -47 C-24 -50 -14 -58 -4 -70 C2 -76 8 -72 16 -70 L56 -70 C62 -62 60 -52 64 -40 L64 -14Z"
  const light = color === "#f4f0e4"
  return `<path d="${shape}" fill="${color}" ${st()}/><path d="M-60 -22 C-60 -36 -54 -40 -40 -43 L-34 -22Z" fill="#fff" ${st(3.5)}/><path d="M-26 -52 C-10 -62 0 -72 8 -70 L56 -70 L58 -58 C30 -62 10 -52 -8 -44Z" fill="url(#shine)"/>${[
    [-24, -53],
    [-14, -59],
    [-5, -66],
  ]
    .map(
      ([x, y]) =>
        `<path d="M${x} ${y} l17 11" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
    )
    .join(
      "",
    )}<path d="M-67 -17 H66 V-4 Q66 0 60 0 H-60 Q-67 0 -67 -6Z" fill="#fff8ea" ${st()}/><path d="M-62 -8 H62" stroke="${light ? "#d23b3b" : color}" stroke-width="4"/><circle cx="33" cy="-38" r="17" fill="${light ? "#d23b3b" : "#fff"}" ${st(3)}/><text x="33" y="-29" font-size="25" text-anchor="middle" font-family="Apple Symbols, Arial" fill="${light ? "#fff" : color}">${sign}</text>`
}
const hairs = (list) =>
  `<path d="${list.map(([x, y, a, b]) => `M${x} ${y} q${a * 0.7} ${b * 0.2} ${a} ${b}`).join(" ")}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`
/** From the knee, at the top, down to the sock at 0. */
const shin = `<path d="M-19 4 C-24 -40 -30 -66 -24 -98 C-22 -124 -26 -138 -20 -150 C-10 -164 14 -164 22 -148 C28 -132 20 -118 23 -96 C28 -60 18 -36 19 4Z" fill="url(#leg)" ${st()}/><path d="M-13 -140 q14 12 28 0 M-9 -128 q10 7 20 0" fill="none" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/>${hairs(
  [
    [-22, -96, -10, 7],
    [-24, -78, -11, 7],
    [-22, -58, -10, 8],
    [21, -90, 10, 7],
    [22, -68, 10, 8],
    [19, -46, 9, 8],
    [-6, -84, -5, 9],
    [6, -66, 5, 9],
    [-3, -48, -4, 9],
  ],
)}<path d="M-22 -34 C-10 -28 12 -28 22 -34 L23 8 H-23Z" fill="#fff" ${st()}/><path d="M-20 -20 C-8 -15 10 -15 20 -20 M-20 -8 C-8 -3 10 -3 20 -8" fill="none" stroke="#d23b3b" stroke-width="6"/>`
/** From the hip, at 0, down to the knee, 200 away. */
const thigh = `<path d="M-32 -10 C-36 60 -26 130 -21 206 C-10 218 12 218 22 206 C28 130 36 60 32 -10Z" fill="url(#leg)" ${st()}/>${hairs(
  [
    [-28, 90, -10, 8],
    [-26, 120, -10, 8],
    [-23, 150, -10, 8],
    [28, 100, 10, 8],
    [25, 130, 10, 8],
    [23, 160, 9, 8],
  ],
)}<ellipse cx="8" cy="60" rx="5" ry="4" fill="#8a4636"/><path d="M4 56 l-4 -10" stroke="${INK}" stroke-width="2"/>`

const tooth = (fill) =>
  `<path d="M-56 -14 H56 C60 40 58 90 50 112 C44 128 22 128 10 122 C0 116 -8 122 -20 126 C-40 130 -50 122 -54 104 C-60 70 -60 30 -56 -14Z" fill="url(#${fill})" ${st()}/><path d="M-42 6 C-46 40 -46 76 -40 98" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".75"/><path d="M-56 -14 H56 L57 6 C30 -4 -30 -4 -58 8Z" fill="#a8324a" opacity=".45"/>`

const palate = range(5)
  .map((i) => {
    const y = 170 + i * 30
    const wide = 560 - i * 62
    return `<path d="M${640 - wide} ${y} Q640 ${y + 74 - i * 6} ${640 + wide} ${y}" fill="none" stroke="#a63d58" stroke-width="${13 - i * 1.6}" opacity=".5"/>`
  })
  .join("")
const backdrop = `<rect x="-80" y="-80" width="1440" height="880" fill="url(#throat)"/>${palate}<g fill="none" stroke="#7a1f3a" stroke-linecap="round" opacity=".55"><path d="M96 180 C150 300 140 420 90 540" stroke-width="10"/><path d="M1184 180 C1130 300 1140 420 1190 540" stroke-width="10"/><path d="M190 240 C230 330 224 430 186 520" stroke-width="7"/><path d="M1090 240 C1050 330 1056 430 1094 520" stroke-width="7"/></g><g fill="none" stroke="#e98a9e" stroke-width="4" opacity=".5"><path d="M150 210 q30 20 20 60 t26 60 M1130 230 q-30 24 -18 60 t-24 64 M320 250 q24 14 18 44 M960 250 q-24 14 -18 44"/></g><path d="M470 560 C500 330 780 330 810 560Z" fill="#1d030c" opacity=".55" filter="url(#soft)"/>${
  // Somebody has made himself at home back there.
  `<g transform="translate(640 470)"><path d="M-54 34 V-26 L0 -62 L54 -26 V34Z" fill="#5b1a30" ${st(4)}/><path d="M-66 -20 L0 -68 L66 -20" fill="none" ${st(9)}/><path d="M-15 34 V-2 A15 15 0 0 1 15 -2 V34Z" fill="#241018" ${st(3)}/><circle cx="9" cy="16" r="2.6" fill="#eab52a"/><rect x="-46" y="-14" width="22" height="20" fill="#ffd970" ${st(3)}/><rect x="24" y="-14" width="22" height="20" fill="#ffd970" ${st(3)}/><path d="M-35 -14 v20 M-46 -4 h22 M35 -14 v20 M24 -4 h22" stroke="${INK}" stroke-width="2.5"/><text x="0" y="-22" font-size="17" text-anchor="middle" font-family="Chalkboard SE, Comic Sans MS" font-weight="bold" fill="#ffd9c4">GARY</text></g>`
}`

/** Its floor is at 0. */
const floor = `<path d="M-80 6 ${range(24)
  .map((i) => `Q${-50 + i * 60} ${i % 2 ? 11 : -3} ${-20 + i * 60} 5`)
  .join(
    " ",
  )} V230 H-80Z" fill="url(#tongue)" ${st(6)}/><path d="M640 14 C634 60 646 120 640 220" stroke="#8f2344" stroke-width="7" fill="none" opacity=".6"/>${range(
  75,
)
  .map((i) => {
    const x = -50 + ((i * 191) % 1380)
    const y = 26 + ((i * 47) % 96)
    return `<ellipse cx="${x}" cy="${y}" rx="${8 + (i % 4) * 2}" ry="${5 + (i % 3)}" fill="#ffa9bb" opacity=".75"/><ellipse cx="${x}" cy="${y + 4}" rx="${8 + (i % 4) * 2}" ry="3" fill="#9b2b4c" opacity=".35"/>`
  })
  .join("")}`
const lower = range(10)
  .map((i) => {
    const x = 4 + i * 142
    const high = [58, 48, 62, 52, 44, 60, 50, 57, 47, 60][i]
    return `<path d="M${x - 60} 60 L${x - 57} ${20 - high * 0.6} Q${x - 50} ${-high * 0.75} ${x - 24} ${-high * 0.7} Q${x} ${-high * 0.55} ${x + 26} ${-high * 0.72} Q${x + 52} ${-high * 0.75} ${x + 57} ${20 - high * 0.6} L${x + 60} 60Z" fill="url(#${i === 3 ? "gold" : "tooth"})" ${st()}/>${i === 6 ? `<path d="M${x - 10} -28 q16 -6 24 8 q-8 14 -24 6Z" fill="#4a2a18"/>` : ""}`
  })
  .join("")
/** The gum of the upper jaw. Its lower edge, with a bow for each tooth, is at 0. */
const jaw = `<path d="M-80 -560 H1360 V0 ${range(23)
  .map((i) => `Q${1328 - i * 64} ${i % 2 ? -22 : 12} ${1296 - i * 64} -4`)
  .join(" ")} L-80 0Z" fill="url(#gums)" ${st(6)}/><path d="${range(11)
  .map((i) => `M${20 + i * 128} -34 q46 -26 88 0`)
  .join(
    " ",
  )}" stroke="#ffc0cc" stroke-width="7" stroke-linecap="round" fill="none" opacity=".65"/><path d="${range(
  9,
)
  .map((i) => `M${60 + i * 150} -90 q-14 -50 10 -96 q18 -40 2 -90`)
  .join(" ")}" stroke="#7d1834" stroke-width="5" fill="none" opacity=".5"/>`

const uvula = (mouth, tint = "url(#lick)") =>
  `<path d="M-17 -170 C-16 -110 -12 -90 -26 -66 C-46 -36 -40 4 0 6 C40 4 46 -36 26 -66 C12 -90 16 -110 17 -170" fill="${tint}" ${st()}/><path d="M-24 -46 C-30 -30 -26 -14 -16 -8" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".7"/>${eye(-13, -44, 12, 1.2, "#2f8f4a")}${eye(13, -44, 12, 1.9, "#2f8f4a")}${mouth}`

const { parts, defs } = flat.weird
const ofTiger = (part, scale, x, y) =>
  `${defs}<g transform="scale(${scale}) translate(${-x} ${-y})">${parts[part]}</g>`
const word = (text, size, fill, line) =>
  `<text text-anchor="middle" dominant-baseline="central" font-size="${size}" font-family="Impact, Haettenschweiler" font-style="italic" fill="${fill}" stroke="${line}" stroke-width="${size * 0.14}" stroke-linejoin="round" paint-order="stroke">${text}</text>`

/** Name: the box that it is in, its picture, and pixels for each that it is seen by. */
export const eater = {
  defs: DEFS,
  pieces: {
    body: [[-490, -300, 980, 640], ofTiger("body", 1.8, 553.8, 408.8), 1.3],
    head: [[-122, -146, 244, 290], ofTiger("head", 0.64, 235, 212), 1.7],
    tail: [[-72, -150, 144, 300], ofTiger("tail", 1.1, 822, 210), 1.5],
    legs: [
      [-76, -72, 152, 156],
      `${defs}<g transform="scale(.72) translate(-455 -510)">${parts.farFront}</g>`,
      1.3,
    ],
    thigh: [[-46, -16, 92, 236], thigh, 1.5],
    shin: [[-42, -168, 84, 182], shin, 1.6],
    ...Object.fromEntries(
      SHOES.map(([color, sign], index) => [
        `shoe${index}`,
        [[-72, -80, 144, 84], shoe(color, sign), 1.7],
      ]),
    ),
    roll: [
      [-46, -46, 92, 92],
      `<circle r="40" fill="url(#lick)" ${st()}/><path d="M34 0 C34 20 18 32 0 32 C-20 32 -30 16 -30 0 C-30 -16 -16 -26 0 -26 C14 -26 22 -14 22 0 C22 12 12 20 0 20 C-10 20 -16 10 -16 0 C-16 -8 -8 -13 0 -13 C6 -13 10 -7 9 0" fill="none" stroke="#a82c4c" stroke-width="5" stroke-linecap="round"/><path d="M-27 -20 A34 34 0 0 1 -4 -34" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`,
      1.7,
    ],
    lips: [
      [-60, -40, 120, 80],
      `<path d="M-46 0 C-40 -26 -16 -32 0 -20 C16 -32 40 -26 46 0 C38 26 16 32 0 28 C-16 32 -38 26 -46 0Z" fill="#d3264a" ${st()}/><ellipse rx="15" ry="9" cy="2" fill="#4a0818" ${st(3)}/><path d="M-30 -8 q8 -10 18 -8" stroke="#ffa0b4" stroke-width="6" stroke-linecap="round" fill="none"/>`,
      1.6,
    ],
    kissed: [
      [-100, -26, 200, 52],
      `<path d="M-90 0 C-70 -20 -30 -22 0 -10 C30 -22 70 -20 90 0 C66 20 30 22 0 14 C-30 22 -66 20 -90 0Z" fill="#d3264a" ${st(4)}/><path d="M-60 0 Q0 10 60 0" stroke="#7a0f28" stroke-width="5" fill="none"/>`,
      1.3,
    ],
    lodger: [
      [-26, -60, 52, 88],
      `${eye(0, 0, 21, 0.4)}${hat(0, -19, 0.9)}`,
      1.9,
    ],
    parasol: [
      [-46, -92, 92, 98],
      `<path d="M0 0 V-62" ${st(5)}/><path d="M-38 -50 C-32 -78 -14 -88 0 -88 C14 -88 32 -78 38 -50 Q28 -58 19 -50 Q10 -58 0 -50 Q-10 -58 -19 -50 Q-28 -58 -38 -50Z" fill="#5bb6d8" ${st(4)}/><path d="M-19 -50 C-16 -70 -8 -82 0 -88 C8 -82 16 -70 19 -50 Q10 -58 0 -50 Q-10 -58 -19 -50Z" fill="#fff" opacity=".55"/>`,
      1.7,
    ],
    backdrop: [[-80, -80, 1440, 880], backdrop, 0.85],
    floor: [[-80, -10, 1440, 240], floor, 1.1],
    lower: [[-80, -50, 1440, 110], lower, 1.1],
    jaw: [[-80, -560, 1440, 590], jaw, 0.9],
    cheek: [
      [-60, -300, 120, 600],
      `<ellipse rx="48" ry="290" fill="url(#gums)" ${st()}/><path d="M22 -190 C36 -100 36 60 24 170" stroke="#ffb9c6" stroke-width="8" fill="none" opacity=".6" stroke-linecap="round"/>`,
      1,
    ],
    tooth: [[-64, -20, 128, 154], tooth("tooth"), 1.6],
    goldTooth: [[-64, -20, 128, 154], tooth("gold"), 1.6],
    crack: [
      [-64, -20, 128, 154],
      `<path d="M-34 10 L-12 34 L-28 58 L-8 80" fill="none" ${st(5)}/>`,
      1.4,
    ],
    cracks: [
      [-64, -20, 128, 154],
      `<path d="M-34 10 L-12 34 L-28 58 L-8 80 M34 6 L14 36 L34 62 L20 96 M-12 34 L14 36" fill="none" ${st(5)}/><path d="M-10 124 L4 100 L18 124Z" fill="#7c2440" ${st(4)}/>`,
      1.4,
    ],
    /** Up into the gum, for whoever stands under it. */
    hole: [
      [-62, -110, 124, 126],
      `<path d="M-55 8 C-56 -50 -52 -92 -30 -98 C-10 -106 14 -106 32 -98 C52 -90 56 -50 55 8 Q0 -8 -55 8Z" fill="#430a1b" ${st()}/><path d="M-36 -20 C-36 -56 -30 -78 -18 -84" stroke="#a03554" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>`,
      1.4,
    ],
    fallen: [
      [-50, -64, 100, 128],
      `<path d="M-40 -40 C-36 -56 -14 -46 0 -48 C16 -50 38 -58 42 -38 C46 -10 38 10 34 34 C30 60 16 58 12 36 C8 22 -6 22 -10 38 C-14 60 -30 58 -32 34 C-36 8 -46 -12 -40 -40Z" fill="url(#tooth)" ${st()}/><path d="M-26 -30 C-30 -10 -28 4 -24 18" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>`,
      1.4,
    ],
    uvula: [
      [-50, -176, 100, 190],
      uvula(`<path d="M-9 -20 Q0 -14 9 -20" fill="none" ${st(4)}/>`),
      1.6,
    ],
    uvulaHurt: [
      [-50, -176, 100, 190],
      uvula(
        `<ellipse cy="-15" rx="9" ry="11" fill="#5a1022" ${st(3.5)}/>`,
        "#ff9db2",
      ),
      1.6,
    ],
    molar: [
      [-76, -8, 152, 270],
      `<path d="M-60 260 L-66 40 C-70 14 -66 2 -50 0 C-30 -2 -22 12 0 12 C22 12 30 -2 50 0 C66 2 70 14 66 40 L60 260Z" fill="url(#tooth)" ${st(6)}/><path d="M-48 24 C-52 60 -50 110 -48 150" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".75"/><path d="M-18 14 q18 10 36 0" stroke="#b69a66" stroke-width="5" fill="none"/>`,
      1.4,
    ],
    /** Its surface is at 0. */
    spit: [
      [-80, -18, 1440, 260],
      `<path d="M-80 0 ${range(12)
        .map(() => `q30 -14 60 0 t60 0`)
        .join(
          " ",
        )} V240 H-80Z" fill="url(#spit)" stroke="#5f8a2a" stroke-width="6"/>${range(
        34,
      )
        .map((i) => {
          const x = -50 + ((i * 211) % 1380)
          const y = 30 + ((i * 53) % 150)
          return `<circle cx="${x}" cy="${y}" r="${5 + (i % 5) * 3}" fill="#eaffb0" opacity=".5" stroke="#6f9a35" stroke-width="2.5"/>`
        })
        .join("")}`,
      0.95,
    ],
    drool: [
      [-14, -10, 28, 210],
      `<path d="M-6 -8 C-9 60 -4 110 -10 170 C-14 196 14 196 10 170 C5 110 9 60 6 -8Z" fill="#c9e87e" stroke="#6f9a35" stroke-width="4" opacity=".92"/><path d="M-3 172 q-2 10 4 14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      1.3,
    ],
    /** It comes up with its mouth first, which is above. */
    fish: [
      [-84, -46, 168, 132],
      `<path d="M0 26 C-10 48 -36 54 -44 78 C-18 74 -8 66 0 58 C8 66 18 74 44 78 C36 54 10 48 0 26Z" fill="#e8742a" ${st()}/><path d="M-70 4 C-88 14 -84 34 -66 32 M70 4 C88 14 84 34 66 32" fill="#e8742a" ${st()}/><ellipse rx="73" ry="37" fill="url(#fish)" ${st()}/><ellipse cy="-13" rx="59" ry="20" fill="#5a1022" ${st()}/>${range(
        6,
      )
        .map(
          (i) =>
            `<path d="M${-50 + i * 18} ${-27 - Math.sin(((i + 0.5) / 6) * Math.PI) * 5} h15 l-7.5 17Z M${-48 + i * 17} ${1 + Math.sin(((i + 0.5) / 6) * Math.PI) * 5} h14 l-7 -13Z" fill="#fff" ${st(2)}/>`,
        )
        .join(
          "",
        )}${eye(-34, 14, 13, 4.4, "#2f8f4a")}${eye(30, 15, 11, 4.9, "#7a4fd0")}${eye(0, 20, 9, 4.7, "#c93030")}`,
      1.5,
    ],
    bubble: [
      [-14, -14, 28, 28],
      `<circle r="11" fill="#e4f5b5" opacity=".85" stroke="#5f8a2a" stroke-width="3"/><path d="M-6 -3 a7 7 0 0 1 5 -4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      1.7,
    ],
    foam: [
      [-14, -14, 28, 28],
      `<circle r="11" fill="#fff" stroke="#8fc4c8" stroke-width="3"/><path d="M-6 -3 a7 7 0 0 1 5 -4" stroke="#cfeff2" stroke-width="3" fill="none"/>`,
      1.5,
    ],
    /** From the hand at 0 down to its bristles. */
    brush: [
      [-30, -12, 70, 92],
      `<path d="M0 0 L10 56" ${st(15)}/><path d="M0 0 L10 56" stroke="#3fa7d6" stroke-width="9" stroke-linecap="round"/><path d="M-20 54 H34 V62 H-20Z" fill="#3fa7d6" ${st(4)}/><path d="M-18 62 H32 L36 78 H-24Z" fill="#fff" ${st(4)}/><path d="M-8 64 l-3 12 M4 64 l-1 12 M16 64 l2 12 M26 64 l4 12" stroke="#7fc0dc" stroke-width="3"/>`,
      1.7,
    ],
    bun: [
      [-26, -26, 52, 52],
      `<circle r="20" fill="#c9b6d8" ${st(4)}/><path d="M-10 -6 a12 12 0 1 1 6 14 M-3 0 a5 5 0 1 1 4 5" stroke="#8d74a4" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M-24 -8 L22 14" stroke="#c42b2b" stroke-width="4" stroke-linecap="round"/>`,
      1.7,
    ],
    door: [
      [-114, -96, 228, 192],
      `<ellipse rx="104" ry="88" fill="#22040d" ${st(7)}/><path d="M-84 -34 A92 76 0 0 1 -20 -74" stroke="#8f2f4c" stroke-width="8" fill="none" stroke-linecap="round" opacity=".7"/>`,
      1,
    ],
    suitcase0: [
      [-34, -54, 68, 58],
      `<path d="M-10 -38 C-10 -52 10 -52 10 -38" fill="none" ${st(6)}/><rect x="-29" y="-38" width="58" height="38" rx="5" fill="#3fa7d6" ${st(4)}/><path d="M-16 -37 V-1 M16 -37 V-1" stroke="#1f5f86" stroke-width="6"/><text y="-13" font-size="13" text-anchor="middle" font-family="Chalkboard SE" font-weight="bold" fill="#fff">GARY</text>`,
      1.8,
    ],
    suitcase1: [
      [-34, -54, 68, 58],
      `<path d="M-10 -38 C-10 -52 10 -52 10 -38" fill="none" ${st(6)}/><rect x="-29" y="-38" width="58" height="38" rx="5" fill="#8a4fc4" ${st(4)}/><path d="M-19 -37 V-1 M19 -37 V-1" stroke="#4d2478" stroke-width="6"/><text y="-13" font-size="13" text-anchor="middle" font-family="Chalkboard SE" font-weight="bold" fill="#fff">MUM</text>`,
      1.8,
    ],
    /** What comes up from its throat. */
    wave: [
      [-230, -170, 460, 340],
      `<path d="${range(14)
        .map((i) => {
          const at = (n, far) => {
            const t = (n / 14) * Math.PI * 2
            return `${(Math.cos(t) * 190 * far).toFixed(1)} ${(Math.sin(t) * 135 * far).toFixed(1)}`
          }
          return `${i ? "" : `M${at(0, 1)} `}Q${at(i + 0.5, i % 2 ? 1.26 : 1.12)} ${at(i + 1, 1)}`
        })
        .join(
          " ",
        )}Z" fill="#b9dc6c" stroke="#5f8a2a" stroke-width="7" stroke-linejoin="round"/>${range(
        16,
      )
        .map((i) => {
          const far = 0.25 + ((i * 37) % 60) / 90
          const x = Math.cos(i * 2.4) * 180 * far
          const y = Math.sin(i * 2.4) * 125 * far
          return `<circle cx="${x}" cy="${y}" r="${6 + (i % 4) * 4}" fill="#eaffb0" opacity=".75" stroke="#6f9a35" stroke-width="2.5"/>`
        })
        .join(
          "",
        )}<path d="M-140 -50 C-110 -92 -60 -108 -10 -110" stroke="#f3ffd0" stroke-width="10" stroke-linecap="round" fill="none" opacity=".8"/>`,
      1.6,
    ],
    puddle: [
      [-130, -28, 260, 56],
      `<path d="M-118 4 C-120 -14 -60 -22 -10 -18 C50 -26 122 -14 118 4 C116 22 40 20 0 20 C-60 24 -118 20 -118 4Z" fill="#b9dc6c" stroke="#5f8a2a" stroke-width="5"/><ellipse cx="-44" cy="-4" rx="24" ry="6" fill="#eaffb0"/>`,
      1.2,
    ],
    lid: [
      [-96, -88, 192, 100],
      `<path d="M-90 4 C-86 -56 -44 -82 0 -82 C44 -82 86 -56 90 4 C50 -10 -50 -10 -90 4Z" fill="#7da23a" ${st(6)}/><path d="M-58 -34 C-40 -54 -20 -62 4 -64" stroke="#b7d977" stroke-width="7" stroke-linecap="round" fill="none"/>`,
      1.4,
    ],
    mwah: [[-90, -36, 180, 72], word("MWAH!", 50, "#ff5f86", INK), 1.5],
    chomp: [[-230, -80, 460, 160], word("CHOMP", 130, "#fff4d8", INK), 1.2],
    gulp: [[-190, -90, 380, 180], word("GULP", 150, "#ea6483", "#fff4d8"), 1.3],
    bleugh: [
      [-330, -90, 660, 180],
      word("BLEUGH!", 150, "#a9d94a", "#2f4a10"),
      1.2,
    ],
    alarm: [[-22, -44, 44, 88], word("!", 74, "#fff", "#d3264a"), 1.6],
    /** These get their colors from the game. */
    disc: [[-64, -64, 128, 128], `<circle r="62" fill="#fff"/>`, 1],
    plain: [[0, 0, 16, 16], `<rect width="16" height="16" fill="#fff"/>`, 1],
  },
}
