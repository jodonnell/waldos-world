/*
 * The pieces of Benji's tiger as large as a house, and of those who live in its mouth: Molly,
 * Blink and Nigel. Each is drawn around its own 0, 0, as large as it is seen.
 */
import {
  DARK,
  DEFS,
  eye,
  hairs,
  hat,
  INK,
  ofTiger,
  range,
  shoe,
  SHOES,
  SKIN,
  st,
  word,
} from "./benji.mjs"

/** Both parts of a leg are 100 long here, and are made as long as they have to be. */
const LONG = 100
const thigh = `<path d="M-17 -6 C-20 30 -16 70 -14 ${LONG + 6} C-8 ${LONG + 13} 8 ${LONG + 13} 14 ${LONG + 6} C17 70 20 30 17 -6 C10 -15 -10 -15 -17 -6Z" fill="url(#leg)" ${st(4.5)}/>${hairs(
  [
    [-17, 34, -8, 5],
    [-16, 56, -8, 5],
    [-15, 78, -7, 5],
    [17, 44, 8, 5],
    [15, 68, 8, 5],
  ],
)}<ellipse cx="5" cy="26" rx="3.4" ry="2.6" fill="#8a4636"/>`
const shin = `<path d="M-15 0 C-17 -11 -8 -17 0 -17 C8 -17 17 -11 15 0 C19 24 15 60 13 ${LONG + 4} H-13 C-15 60 -20 26 -15 0Z" fill="url(#leg)" ${st(4.5)}/><path d="M-9 -1 q9 8 18 0 M-6 7 q6 5 12 0" fill="none" stroke="${DARK}" stroke-width="3" stroke-linecap="round"/>${hairs(
  [
    [-17, 22, -8, 5],
    [-17, 36, -8, 5],
    [-15, 50, -7, 5],
    [16, 28, 8, 5],
    [15, 44, 8, 5],
    [-3, 26, -4, 6],
    [4, 40, 4, 6],
  ],
)}<path d="M-15 66 C-6 70 6 70 15 66 L15 ${LONG + 8} H-15Z" fill="#fff" ${st(4.5)}/><path d="M-13 78 C-5 81 5 81 13 78 M-13 90 C-5 93 5 93 13 90" fill="none" stroke="#d23b3b" stroke-width="5"/>`

const maw = (inside, isSick) => {
  const lip = isSick ? "#a9c04a" : "#ea6483"
  const top = [-90, -60, -30, 0, 30, 60, 90]
    .map((x, i) => {
      const y = -62 + (x * x) / 330
      const long = [26, 33, 30, 36, 28, 34, 25][i]
      return `<path d="M${x - 14} ${y} h28 q2 ${long * 0.8} -5 ${long} q-9 6 -18 0 q-7 -${long * 0.2} -5 -${long}Z" fill="url(#${i === 4 ? "gold" : "tooth"})" ${st(3)}/>`
    })
    .join("")
  const low = [-70, -42, -14, 14, 42, 70]
    .map((x, i) => {
      const y = 61 - (x * x) / 330
      const long = [18, 24, 20, 26, 19, 21][i]
      return `<path d="M${x - 13} ${y} h26 q1 -${long * 0.8} -4 -${long} q-9 -5 -18 0 q-6 ${long * 0.2} -4 ${long}Z" fill="url(#tooth)" ${st(3)}/>`
    })
    .join("")
  return `<ellipse rx="140" ry="72" fill="${inside}" ${st(5)}/><ellipse cy="14" rx="86" ry="38" fill="#1d030c" opacity=".6" filter="url(#soft)"/>${top}${low}<ellipse rx="134" ry="66" fill="none" stroke="${lip}" stroke-width="12"/><path d="M-118 -34 C-90 -60 -40 -68 0 -68" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>`
}

const gums = (way) =>
  `<path d="M-32 0 C-36 ${-16 * way} -26 ${-25 * way} 0 ${-25 * way} C26 ${-25 * way} 36 ${-16 * way} 32 0Z" fill="url(#lick)" ${st(4)}/>${[-23, -11.5, 0, 11.5, 23].map((x, i) => `<path d="M${x - 6} ${-5 * way} h12 l-1 ${13 * way} q-5 ${4 * way} -10 0Z" fill="url(#${i === 3 ? "gold" : "tooth"})" ${st(2.5)}/>`).join("")}`
const TAGS = [
  ["#3fa7d6", "#1f5f86", "MOLLY"],
  ["#8a4fc4", "#4d2478", "BLINK"],
  ["#2f9e57", "#17592e", "NIGEL"],
]

export const toppler = {
  defs: DEFS,
  pieces: {
    body: [[-262, -164, 524, 346], ofTiger("body", 0.944, 553.8, 408.8), 1.6],
    head: [[-114, -136, 228, 270], ofTiger("head", 0.592, 235, 212), 1.7],
    tail: [[-54, -106, 108, 212], ofTiger("tail", 0.76, 822, 210), 1.6],
    thigh: [[-28, -18, 56, 134], thigh, 1.8],
    shin: [[-28, -22, 56, 134], shin, 1.8],
    stump: [
      [-22, -30, 44, 62],
      `<path d="M-15 -26 V12 C-15 24 15 24 15 12 V-26" fill="url(#leg)" ${st(4.5)}/><ellipse cy="13" rx="14" ry="10" fill="#f7e6d8" ${st(3.5)}/><path d="M-5 13 a5 4 0 1 1 5 4" fill="none" stroke="#c98a78" stroke-width="2.5" stroke-linecap="round"/>`,
      1.7,
    ],
    ...Object.fromEntries(
      SHOES.slice(0, 6).map(([color, sign], index) => [
        `shoe${index}`,
        [
          [-46, -52, 92, 56],
          `<g transform="scale(.62)">${shoe(color, sign)}</g>`,
          1.8,
        ],
      ]),
    ),
    ...Object.fromEntries(
      ["#7a4fd0", "#2f8f4a", "#3a6fb0", "#c9832a", "#c93030", "#1f8f8f"].map(
        (color, index) => [
          `eye${index}`,
          [[-22, -22, 44, 44], eye(0, 0, 18, 0.5, color), 1.9],
        ],
      ),
    ),
    /** A leg that something fell on. */
    flat: [
      [-72, -26, 144, 34],
      `<path d="M-64 -8 C-60 -18 -20 -18 4 -15 L4 0 C-20 2 -60 2 -64 -8Z" fill="url(#leg)" ${st(4)}/><path d="M4 -16 H18 V0 H4Z" fill="#fff" ${st(3.5)}/><path d="M11 -15 V-1" stroke="#d23b3b" stroke-width="4"/><path d="M18 -17 C40 -21 62 -14 66 -6 C68 0 60 2 18 1Z" fill="#c93030" ${st(4)}/><path d="M-64 -8 m-3 -8 l-3 -7 m12 5 l1 -8" ${st(3)}/>`,
      1.7,
    ],
    /** Its eye as it is afraid to fall: seen over its own. */
    afraid: [
      [-62, -62, 124, 124],
      `<circle r="56" fill="url(#eb)"/><path d="M-50 -8 Q-34 -14 -28 -6 M48 4 Q34 -4 26 4 M-14 -50 Q-10 -36 -18 -28" stroke="#d23b3b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      1.6,
    ],
    pupil: [
      [-28, -28, 56, 56],
      `<circle r="23" fill="#6f9a2c" stroke="#2f4a12" stroke-width="5"/><path d="M0 -20 V-8 M0 20 V8 M-20 0 H-8 M20 0 H8" stroke="#93bd48" stroke-width="3"/><circle r="7" fill="#0a0508"/><circle cx="-8" cy="-9" r="5" fill="#fff"/>`,
      1.7,
    ],
    sweat: [
      [-12, -18, 24, 32],
      `<path d="M0 -14 C8 -2 9 2 8 5 C6 13 -6 13 -8 5 C-9 2 -8 -2 0 -14Z" fill="#8fd0ee" ${st(3)}/><path d="M-3 2 q0 5 4 6" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
      1.8,
    ],
    maw: [[-152, -86, 304, 172], maw("#4d0b20", false), 1.6],
    mawSick: [[-152, -86, 304, 172], maw("#6d8628", true), 1.6],
    tip: [
      [-62, -32, 124, 64],
      `<path d="M-54 4 C-54 -20 -26 -26 0 -25 C28 -26 54 -18 54 4 C54 22 26 26 0 26 C-26 26 -54 24 -54 4Z" fill="url(#tongue)" ${st()}/><path d="M-36 1 Q0 -5 36 1" stroke="#a82c4c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-38 -9 C-28 -17 -14 -18 -4 -18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".65"/>`,
      1.6,
    ],
    // Molly, who is only teeth.
    mollyLow: [[-40, -12, 80, 42], gums(-1), 1.9],
    mollyTop: [
      [-40, -56, 80, 68],
      `${gums(1)}${eye(-13, -35, 12, 0.6, "#2f8f4a")}${eye(13, -35, 12, 0.6, "#2f8f4a")}<path d="M-26 -49 l16 3 M26 -49 l-16 3" ${st(4)}/>`,
      1.9,
    ],
    // Blink, an eye that flies with two hands.
    wing: [
      [-10, -36, 66, 62],
      `<path d="M0 -8 C10 -12 16 -14 22 -14 C28 -26 34 -34 40 -30 C43 -27 37 -20 34 -14 C44 -18 52 -18 52 -12 C52 -7 42 -5 36 -4 C46 -2 50 4 46 8 C42 11 34 5 30 4 C36 11 36 17 31 18 C25 18 22 9 16 8 C10 8 4 8 0 8Z" fill="${SKIN}" ${st(3.5)}/><path d="M38 -31 q5 -1 4 4 M50 -17 q5 3 2 8 M47 5 q1 5 -4 5" stroke="#e33d5b" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      1.9,
    ],
    blink: [
      [-32, -52, 64, 82],
      `${eye(0, 0, 25, 0.1)}${hat(0, -22, 0.9)}`,
      1.9,
    ],
    // Nigel, a nose with a cold.
    nigel: [
      [-38, -80, 76, 102],
      `<path d="M-13 -58 C-14 -40 -32 -26 -31 -10 C-30 6 -14 6 -8 0 C-3 4 3 4 8 0 C14 6 30 6 31 -10 C32 -26 14 -40 13 -58 C8 -66 -8 -66 -13 -58Z" fill="url(#leg)" ${st(4.5)}/><ellipse cx="-15" cy="-5" rx="7" ry="5.5" fill="#4a1220"/><ellipse cx="15" cy="-5" rx="7" ry="5.5" fill="#4a1220"/><path d="M-15 -3 C-16 4 -14 8 -15 12" stroke="#5f8a2a" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M-15 -3 C-16 4 -14 8 -15 12" stroke="#b9dc6c" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M-4 -46 C-7 -36 -12 -30 -16 -24" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/>${eye(-10, -62, 10, 0.6, "#3a6fb0")}${eye(11, -62, 8, 0.6, "#3a6fb0")}${hairs(
        [
          [-17, -2, -3, 8],
          [18, -2, 3, 8],
        ],
      )}`,
      2.4,
    ],
    snot: [
      [-30, -28, 60, 56],
      `<path d="M-22 6 C-28 -14 -10 -24 4 -21 C22 -20 26 0 19 12 C12 24 -16 24 -22 6Z" fill="#b9dc6c" stroke="#5f8a2a" stroke-width="4.5"/><path d="M-12 -6 q4 -8 12 -8" stroke="#f3ffd0" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="8" cy="6" r="4" fill="#eaffb0"/>`,
      1.8,
    ],
    drop: [
      [-30, -36, 60, 72],
      `<path d="M-21 -14 C-22 -30 -8 -30 0 -26 C8 -30 22 -30 21 -14 C22 4 18 18 13 29 C9 31 7 14 0 12 C-7 14 -9 31 -13 29 C-18 18 -22 4 -21 -14Z" fill="url(#tooth)" ${st(4)}/>${eye(0, -8, 11, 1.57, "#c93030")}`,
      1.8,
    ],
    ...Object.fromEntries(
      TAGS.map(([color, dark, name], index) => [
        `suitcase${index}`,
        [
          [-38, -54, 76, 58],
          `<path d="M-10 -38 C-10 -52 10 -52 10 -38" fill="none" ${st(6)}/><rect x="-33" y="-38" width="66" height="38" rx="5" fill="${color}" ${st(4)}/><path d="M-25 -37 V-1 M25 -37 V-1" stroke="${dark}" stroke-width="5"/><text y="-13" font-size="13" text-anchor="middle" font-family="Chalkboard SE" font-weight="bold" fill="#fff">${name}</text>`,
          1.8,
        ],
      ]),
    ),
    kissed: [
      [-80, -22, 160, 44],
      `<path d="M-72 0 C-56 -16 -24 -18 0 -8 C24 -18 56 -16 72 0 C52 16 24 18 0 11 C-24 18 -52 16 -72 0Z" fill="#d3264a" ${st(4)}/><path d="M-48 0 Q0 8 48 0" stroke="#7a0f28" stroke-width="4" fill="none"/>`,
      1.5,
    ],
    mwah: [[-90, -36, 180, 72], word("MWAH!", 50, "#ff5f86", INK), 1.5],
    timber: [[-250, -80, 500, 160], word("TIMBER!", 112, "#ffb14a", INK), 1.2],
    puff: [
      [-34, -34, 68, 68],
      `<path d="${range(8)
        .map((i) => {
          const at = (n, far) =>
            `${(Math.cos((n / 8) * 6.283) * far).toFixed(1)} ${(Math.sin((n / 8) * 6.283) * far).toFixed(1)}`
          return `${i ? "" : `M${at(0, 23)} `}Q${at(i + 0.5, 34)} ${at(i + 1, 23)}`
        })
        .join(
          " ",
        )}Z" fill="#efe0bd" ${st(4)}/><path d="M-12 -10 q6 -8 14 -7" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      1.7,
    ],
    /** This gets its color from the game. */
    disc: [[-64, -64, 128, 128], `<circle r="62" fill="#fff"/>`, 1],
  },
}
