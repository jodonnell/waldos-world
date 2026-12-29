/*
 * The World's Best Obstacle Course. Juno has drawn the stadium that it begins in, Dash the
 * road at night, and Benji the finish line, which has legs. Each piece is drawn around its
 * own 0, 0, as large as it is seen. What is seen behind it all goes on on its other side.
 */
import { DEFS, eye, INK, range, shoe, st, word } from "./benji.mjs"

const HURTS = "#e0202b"
const NIGHT = "#1b1f3b"
const line = (wide = 4, color = NIGHT) =>
  `stroke="${color}" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round"`
/** Numbers that look random, and are the same each time. */
const any = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const WIDE = 1280

const defs = `${DEFS}<defs>
<linearGradient id="day" x2="0" y2="1"><stop stop-color="#3f78ab"/><stop offset=".55" stop-color="#8fb9d6"/><stop offset="1" stop-color="#e9ead9"/></linearGradient>
<linearGradient id="stand" x2="0" y2="1"><stop stop-color="#5a6470"/><stop offset="1" stop-color="#2d333b"/></linearGradient>
<linearGradient id="roof" x2="0" y2="1"><stop stop-color="#f4f5f2"/><stop offset="1" stop-color="#8f9a9f"/></linearGradient>
<linearGradient id="field" x2="0" y2="1"><stop stop-color="#5f8a45"/><stop offset="1" stop-color="#35602b"/></linearGradient>
<linearGradient id="tartan" x2="0" y2="1"><stop stop-color="#c25a3d"/><stop offset=".3" stop-color="#a5432b"/><stop offset="1" stop-color="#5e2216"/></linearGradient>
<linearGradient id="oak" x2="0" y2="1"><stop stop-color="#f0cf96"/><stop offset=".5" stop-color="#d3a362"/><stop offset="1" stop-color="#93622c"/></linearGradient>
<linearGradient id="rail" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#dfe3e6"/><stop offset="1" stop-color="#8d979e"/></linearGradient>
<linearGradient id="steel" x2="1"><stop stop-color="#5b636b"/><stop offset=".35" stop-color="#eef2f4"/><stop offset="1" stop-color="#4b525a"/></linearGradient>
<linearGradient id="long" x2="0" y2="1"><stop stop-color="#7d4318"/><stop offset=".25" stop-color="#ffd24a"/><stop offset=".6" stop-color="#eea81c"/><stop offset="1" stop-color="#8f5a08"/></linearGradient>
<linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#1c1450"/><stop offset=".5" stop-color="#6b2a9c"/><stop offset=".85" stop-color="#ff5fa2"/><stop offset="1" stop-color="#ffc56b"/></linearGradient>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff3a0"/><stop offset="1" stop-color="#ff7a4a"/></linearGradient>
<linearGradient id="red" x2="0" y2="1"><stop stop-color="#ff7480"/><stop offset=".45" stop-color="#ee2438"/><stop offset="1" stop-color="#9c0f28"/></linearGradient>
<linearGradient id="flame" x1="1" x2="0"><stop stop-color="#fff7b0"/><stop offset=".4" stop-color="#ffb52a"/><stop offset="1" stop-color="#ff3d2e" stop-opacity="0"/></linearGradient>
<linearGradient id="trail" x1="1" x2="0"><stop stop-color="#7a4fd0" stop-opacity=".85"/><stop offset="1" stop-color="#7a4fd0" stop-opacity="0"/></linearGradient>
<linearGradient id="slime" x2="0" y2="1"><stop stop-color="#bfe58a"/><stop offset="1" stop-color="#5f9a3f"/></linearGradient>
<linearGradient id="hot" x2="0" y2="1"><stop stop-color="#fff2a0"/><stop offset=".12" stop-color="#ffb12e"/><stop offset=".45" stop-color="#f2521d"/><stop offset="1" stop-color="#a11414"/></linearGradient>
<filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="blur5" x="-30%" width="160%" y="-30%" height="160%"><feGaussianBlur stdDeviation="9 2.4"/></filter>
<filter id="grit" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="5"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .04  0 0 0 0 .02  0 .9 0 0 -.36"/><feComposite in2="SourceAlpha" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02 .4" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .15  0 0 0 0 .03  .9 0 0 0 -.34"/><feComposite in2="SourceAlpha" operator="in" result="g"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge></filter>
</defs>`

// ---- Juno: a stadium on a clear day

const SHIRTS = [
  "#c9483a",
  "#e9e4d6",
  "#3d6ea5",
  "#d9a441",
  "#4c5a4a",
  "#8a4a62",
]
const crowd = range(9)
  .map((row) =>
    range(72)
      .map((i) => {
        const x = i * (WIDE / 72) + (row % 2) * 9 + any(i, row) * 5
        const y = 206 + row * 21 + any(i, row + 9) * 5
        const skin = ["#e2b48f", "#b87f58", "#7c4e32", "#efcbab"][
          Math.floor(any(i, row + 20) * 4)
        ]
        const shirt = SHIRTS[Math.floor(any(i, row + 40) * SHIRTS.length)]
        return `<ellipse cx="${x}" cy="${y + 12}" rx="7.5" ry="9" fill="${shirt}"/><circle cx="${x}" cy="${y}" r="4.6" fill="${skin}"/>`
      })
      .join(""),
  )
  .join("")
const stadium = `<rect width="${WIDE}" height="640" fill="url(#day)"/>
<g filter="url(#blur5)" fill="#fff" opacity=".85"><ellipse cx="250" cy="70" rx="130" ry="16"/><ellipse cx="310" cy="54" rx="70" ry="18"/><ellipse cx="900" cy="104" rx="170" ry="14"/><ellipse cx="850" cy="88" rx="70" ry="17"/></g>
<rect y="180" width="${WIDE}" height="230" fill="url(#stand)"/><g filter="url(#blur2)">${crowd}</g>
<path d="M0 150 H${WIDE} V176 H0Z" fill="url(#roof)"/><rect y="176" width="${WIDE}" height="22" fill="#10151b" opacity=".5" filter="url(#blur2)"/>
${range(4)
  .map(
    (i) =>
      `<rect x="${i * 320 + 150}" y="60" width="9" height="350" fill="url(#steel)"/><rect x="${i * 320 + 112}" y="42" width="85" height="34" rx="3" fill="#30363d"/>${range(
        8,
      )
        .map(
          (k) =>
            `<circle cx="${i * 320 + 123 + (k % 4) * 21}" cy="${51 + Math.floor(k / 4) * 16}" r="6.4" fill="#fffbe0"/>`,
        )
        .join("")}`,
  )
  .join("")}
<rect y="396" width="${WIDE}" height="42" fill="#e8e9e4"/>${[
  "JUNO'S SHOES",
  "PENCILS",
  "REAL WATER",
  "CHAIRS",
]
  .map(
    (text, i) =>
      `<rect x="${i * 320}" y="398" width="316" height="38" fill="${["#214a78", "#c8a02c", "#3f8f8a", "#a03a30"][i]}"/><text x="${i * 320 + 158}" y="426" font-size="25" font-weight="bold" font-family="Helvetica" text-anchor="middle" fill="#fff">${text}</text>`,
  )
  .join("")}
<rect y="438" width="${WIDE}" height="202" fill="url(#field)" filter="url(#grit)"/>${range(
  8,
)
  .map(
    (i) =>
      `<rect x="${i * 160}" y="438" width="80" height="202" fill="#fff" opacity=".07"/>`,
  )
  .join("")}`
const track = `<rect width="640" height="300" fill="url(#tartan)" filter="url(#grit)"/><rect width="640" height="7" fill="#f4efe6"/><path d="M0 62 H640 M0 142 H640" stroke="#f4efe6" stroke-width="5" opacity=".75"/>`

const hurdle = `<path d="M-20 0 H20" stroke="url(#steel)" stroke-width="7"/><rect x="-17" y="-58" width="6" height="58" fill="url(#steel)"/><rect x="11" y="-58" width="6" height="58" fill="url(#steel)"/><rect x="-24" y="-66" width="48" height="24" rx="2" fill="url(#rail)" stroke="#3b4248" stroke-width="1.5"/><path d="M-24 -66 h12 v24 h-12Z M0 -66 h12 v24 H0Z" fill="${HURTS}"/><path d="M-24 -65 H24" stroke="#fff" stroke-width="2" opacity=".8"/>`
const block = `<g filter="url(#grain)"><rect x="-70" y="-92" width="140" height="92" rx="7" fill="url(#oak)"/></g><rect x="-60" y="-82" width="120" height="72" rx="5" fill="none" stroke="#b3271e" stroke-width="7"/><rect x="-70" y="-92" width="140" height="92" rx="7" fill="none" stroke="#5a3512" stroke-width="2.5"/><text y="-22" font-size="66" font-weight="bold" font-family="Georgia" text-anchor="middle" fill="#2a5a9a">W</text><path d="M-64 -88 H64" stroke="#fff2d4" stroke-width="3" opacity=".8"/>`
const wall = `<rect x="-23" y="-214" width="46" height="214" fill="#c9bfae"/>${range(
  15,
)
  .map((row) => {
    const y = -212 + row * 14.2
    const shift = row % 2 ? 0 : 12
    return range(3)
      .map((i) => {
        const left = Math.max(-23, -35 + i * 24 + shift)
        const right = Math.min(23, left + 22)
        return right - left < 3
          ? ""
          : `<rect x="${left}" y="${y}" width="${right - left}" height="12" fill="${["#9c4430", "#b0553c", "#863826", "#a84d38"][(row * 3 + i) % 4]}"/>`
      })
      .join("")
  })
  .join(
    "",
  )}<path d="M23 -214 V0 H14 V-214Z" fill="#1b0a05" opacity=".3"/><rect x="-28" y="-222" width="56" height="12" rx="2" fill="#ded8ca" stroke="#6f685a" stroke-width="1.5"/><path d="M-23 -210 V0" stroke="${HURTS}" stroke-width="5"/>`
const pencil = `<g filter="url(#grain)"><rect x="-34" y="-9" width="92" height="18" fill="url(#long)"/><path d="M-34 -9 L-66 -1.6 V1.6 L-34 9Z" fill="#f0d3a0"/></g><path d="M-58 -3.6 L-76 0 L-58 3.6Z" fill="#26262a"/><rect x="58" y="-9.5" width="14" height="19" fill="url(#steel)"/><rect x="72" y="-9" width="15" height="18" rx="6" fill="#e8959f"/><path d="M-34 -10 L-74 0 L-34 10" fill="none" stroke="${HURTS}" stroke-width="3"/>`

// ---- Dash: a road at night

const skyline = range(26)
  .map((i) => {
    const wide = 38 + any(i) * 46
    const high = 70 + any(i, 2) * 210
    const x = (i * WIDE) / 26
    const windows = range(Math.floor(high / 24))
      .map((k) =>
        any(i, k + 5) > 0.45
          ? `<rect x="${x + 8 + (k % 2) * 15}" y="${480 - high + 10 + k * 22}" width="10" height="9" fill="${any(i, k + 30) > 0.5 ? "#ffe27a" : "#7fe9ff"}"/>`
          : "",
      )
      .join("")
    return `<rect x="${x}" y="${480 - high}" width="${Math.min(wide, WIDE - x)}" height="${high + 160}" fill="${i % 2 ? "#2a1a63" : "#35207a"}" ${line(3)}/>${windows}`
  })
  .join("")
const city = `<rect width="${WIDE}" height="640" fill="url(#dusk)"/><circle cx="880" cy="330" r="150" fill="url(#sun)"/>${range(
  5,
)
  .map(
    (i) =>
      `<rect x="720" y="${340 + i * 26}" width="320" height="${4 + i * 3}" fill="#b8408f"/>`,
  )
  .join("")}${range(46)
  .map(
    (i) =>
      `<path d="M${any(i, 3) * WIDE} ${any(i, 4) * 250 - 4} v8 m-4 -4 h8" stroke="#fff" stroke-width="${1.5 + any(i, 6) * 2}"/>`,
  )
  .join(
    "",
  )}${skyline}<path d="M0 520 H${WIDE}" ${line(9)}/><rect y="516" width="${WIDE}" height="8" fill="#ff5fa2"/>${range(
  16,
)
  .map(
    (i) =>
      `<rect x="${i * 80 + 34}" y="520" width="12" height="120" fill="#4d2f9e" ${line(3)}/>`,
  )
  .join("")}`
const road = `<rect width="640" height="300" fill="#3a2f6e"/><rect y="0" width="640" height="16" fill="#7fe9ff"/><rect y="16" width="640" height="6" fill="${NIGHT}"/><path d="M0 0 H640" ${line(8)}/>${range(
  4,
)
  .map(
    (i) =>
      `<path d="M${i * 160 + 30} 62 h84 l-14 18 h-84Z" fill="#ffe27a" ${line(3)}/>`,
  )
  .join("")}<path d="M0 130 H640 V300 H0Z" fill="#2a2158"/>`
const barrier = `<path d="M-14 0 V-50 M14 0 V-50" ${line(11)}/><path d="M-14 -2 V-50 M14 -2 V-50" ${line(5, "#cfd9ee")}/><rect x="-24" y="-64" width="48" height="27" rx="4" fill="#fff" ${line(5, HURTS)}/><path d="M-22 -40 L-8 -62 H4 L-10 -40Z M4 -40 L18 -62 H22 V-50 L16 -40Z" fill="#ff8a1f"/><circle cx="0" cy="-71" r="8" fill="#ffd93b" ${line(3.5)}/><circle cx="-3" cy="-73" r="2.6" fill="#fff"/>`
const tire = `<circle r="34" fill="#2b2b45" ${line(6, HURTS)}/><circle r="34" fill="none" ${line(2.5)}/>${range(
  12,
)
  .map(
    (i) =>
      `<path d="M0 -34 v8" transform="rotate(${i * 30})" ${line(5, "#565680")}/>`,
  )
  .join("")}<circle r="18" fill="#cfd9ee" ${line(4)}/>${range(5)
  .map(
    (i) =>
      `<path d="M0 -3 L-4 -16 H4Z" transform="rotate(${i * 72})" fill="#5fd0ff" ${line(2.5)}/>`,
  )
  .join(
    "",
  )}<circle r="4" fill="${NIGHT}"/><path d="M-24 -14 A28 28 0 0 1 -8 -27" fill="none" ${line(5, "#9a9ad0")}/>`
const plank = `<rect x="-120" y="0" width="240" height="22" rx="4" fill="#ffb52a" ${line(5)}/><path d="M-116 4 H116" ${line(4, "#fff3b0")}/>${range(
  6,
)
  .map(
    (i) =>
      `<path d="M${-104 + i * 40} 19 l14 -14 h14 l-14 14Z" fill="${NIGHT}"/>`,
  )
  .join(
    "",
  )}<path d="M-96 22 L-70 60 L-44 22 M44 22 L70 60 L96 22" fill="none" ${line(6)}/><path d="M-70 60 H70" ${line(6)}/>`
/** Nobody is seen on it, as he is too fast. */
const motorcycle = `<path d="M-60 6 C-130 -16 -150 14 -210 2 C-160 30 -120 24 -60 26Z" fill="url(#flame)"/>
${[-52, 54]
  .map(
    (x) =>
      `<circle cx="${x}" cy="22" r="28" fill="#23233c" ${line(5)}/><circle cx="${x}" cy="22" r="15" fill="#cfd9ee" ${line(3.5)}/><path d="M${x - 24} 14 A26 26 0 0 1 ${x - 6} -2" fill="none" ${line(4, "#9a9ad0")}/>`,
  )
  .join(
    "",
  )}<path d="M-56 20 L-20 -8 L22 -8 L54 22" fill="none" ${line(12)}/><path d="M-56 20 L-20 -8 L22 -8 L54 22" fill="none" ${line(5, "#cfd9ee")}/>
<path d="M-66 -14 C-54 -30 -28 -28 -14 -22 C2 -40 32 -40 46 -24 L34 0 H-24 C-34 -8 -50 -8 -66 -14Z" fill="url(#red)" ${line(5)}/><path d="M-4 -26 C8 -34 26 -34 36 -26" fill="none" ${line(4, "#ffd0d4")}/><path d="M-62 -16 C-48 -26 -32 -26 -18 -22 L-22 -14 C-36 -18 -46 -14 -62 -16Z" fill="#2b2b45" ${line(3)}/><path d="M40 -26 L34 -50 L20 -54" fill="none" ${line(8)}/><circle cx="54" cy="-24" r="9" fill="#fff3a0" ${line(4)}/><path d="M-22 12 H-74" ${line(11)}/><path d="M-24 12 H-72" ${line(5, "#ffd93b")}/>`
/** All that there is to see of him on foot. */
const blur = `<path d="M40 -34 C-60 -52 -120 -24 -230 -34 C-150 -6 -190 6 -240 14 C-150 18 -110 40 -200 44 C-90 52 -20 46 40 34Z" fill="url(#trail)" filter="url(#blur5)"/><g fill="none" stroke="#5b34b8" stroke-linecap="round"><path d="M44 -30 C4 -52 -30 -4 10 6 C48 16 58 -22 20 -26 C-16 -28 -24 32 16 36 C50 38 60 6 34 0" stroke-width="7"/><path d="M50 -16 C14 -40 -14 10 24 20 C54 26 52 -6 28 -8" stroke-width="5" stroke="#a884f0"/><path d="M-30 -22 H-130 M-44 4 H-180 M-30 28 H-120" stroke-width="6" opacity=".7"/></g><g transform="translate(18 2) rotate(-8)"><rect x="-24" y="-20" width="48" height="40" fill="#fffef4" stroke="#2b2b33" stroke-width="3"/><text y="14" text-anchor="middle" font-size="36" font-family="Gloria Hallelujah, Chalkboard" fill="#e0202b">#1</text></g>`

// ---- Benji: a finish line with legs

const field = `<rect width="${WIDE}" height="640" fill="#dcf2c4"/><g opacity=".38">${range(
  9,
)
  .map((i) => {
    const x = (i * WIDE) / 9 + 70
    const high = 80 + any(i) * 120
    return `<path d="M${x - 46} 640 C${x - 52} ${600 - high} ${x + 52} ${600 - high} ${x + 46} 640Z" fill="${["#9fcf77", "#f3a6b8", "#c7a4ea"][i % 3]}" ${st(5)}/>${eye(x - 15, 610 - high * 0.72, 15, 2.2, "#7a4fd0")}${eye(x + 17, 606 - high * 0.72, 12, 2.6, "#c93030")}<path d="M${x - 14} ${640 - high * 0.42} q14 ${i % 2 ? 16 : -12} 28 0" fill="none" ${st(4)}/>`
  })
  .join("")}</g>${range(14)
  .map((i) => {
    const [x, y] = [30 + i * 90, 50 + any(i, 7) * 280]
    return `<g transform="translate(${x} ${y}) rotate(${any(i, 8) * 60 - 30})" opacity=".55"><path d="M-22 0 C-18 -18 18 -18 22 0 C18 12 -18 12 -22 0Z" fill="#fff" ${st(3.5)}/><circle r="6" fill="${INK}"/></g>`
  })
  .join("")}`
const gums = `<rect width="640" height="300" fill="#e77c95"/><path d="M0 0 H640 V26 ${range(
  16,
)
  .map(() => `q-20 22 -40 0`)
  .join(" ")}Z" fill="#7fc25a"/><path d="M0 2 H640" ${st(7)}/>${range(16)
  .map(
    (i) =>
      `<path d="M${i * 40 + 12} 2 q4 -16 -4 -22 M${i * 40 + 20} 2 q-1 -14 6 -19" fill="none" ${st(4)}/>`,
  )
  .join("")}${range(12)
  .map(
    (i) =>
      `<ellipse cx="${any(i, 2) * 600 + 20}" cy="${70 + any(i, 3) * 190}" rx="${8 + any(i) * 12}" ry="6" fill="#c9556f" opacity=".6"/>`,
  )
  .join("")}`
const checks = (left, top, columns, rows, size) =>
  range(columns * rows)
    .map((i) => {
      const [x, y] = [i % columns, Math.floor(i / columns)]
      return (x + y) % 2
        ? ""
        : `<rect x="${left + x * size}" y="${top + y * size}" width="${size}" height="${size}" fill="${INK}"/>`
    })
    .join("")
const banner = (isHurt) =>
  `<path d="M-146 -52 Q0 -66 146 -52 L142 48 Q0 60 -142 48Z" fill="${isHurt ? "#ffd1d1" : "#fffdf0"}" ${st(6)}/>${checks(-140, -48, 14, 1, 20)}${checks(-140, 24, 14, 1, 20)}<g transform="translate(0 0)">${word("FINISH", 46, "#e33d5b", INK)}</g>${isHurt ? `<path d="M-116 -86 l26 22 m0 -22 l-26 22 M90 -86 l26 22 m0 -22 l-26 22" ${st(8)}/>` : `${eye(-104, -72, 25, 1.2, "#5fb52f")}${eye(104, -72, 21, 1.9, "#7a4fd0")}`}<path d="M-46 62 Q0 ${isHurt ? 40 : 88} 46 62" fill="#8f1f3d" ${st(5)}/><path d="M-26 66 l6 12 l8 -9 M8 70 l8 10 l6 -12" fill="#fff" ${st(3)}/>`
const flag = `<path d="M0 0 L-7 -22 H7Z" fill="#cfd3d8" ${st(4)}/><path d="M0 -20 V-112" ${st(9)}/><path d="M0 -22 V-110" stroke="#e8a81c" stroke-width="4"/><path d="M3 -110 Q30 -122 54 -108 V-64 Q30 -76 3 -64Z" fill="#fffdf0" ${st(4)}/><path d="M4 -109 h16 v15 h-16Z M20 -94 h17 v15 h-17Z M37 -112 h16 v16 h-16Z M4 -79 h16 v13 h-16Z M37 -79 h16 v13 h-16Z" fill="${INK}"/><path d="M-13 0 L0 8 L13 0" fill="none" stroke="${HURTS}" stroke-width="5"/>`
const snail = `<path d="M-26 0 C-34 -20 -20 -28 -10 -24 L20 -10 L26 0Z" fill="#f3a6b8" ${st(4)}/><circle cx="4" cy="-28" r="25" fill="#c7a4ea" ${st(5).replace(INK, HURTS)}/><path d="M4 -28 m0 -4 a5 5 0 1 1 -6 8 a12 12 0 1 1 18 -10 a18 18 0 1 1 -30 12" fill="none" ${st(3.5)}/><path d="M-22 -20 V-42 M-30 -18 L-36 -38" ${st(4)}/>${eye(-22, -46, 7, 2.6, "#c93030")}${eye(-37, -42, 7, 2.6, "#5fb52f")}`

/** Waldo draws this one himself, so it is not very good. */
const crayon = `<g fill="none" stroke="#b06fe0" stroke-linecap="round" stroke-linejoin="round"><path d="M-92 0 L-88 -230 M90 2 L94 -226" stroke-width="11"/><path d="M-104 -230 L104 -236 L100 -168 L-100 -164Z" stroke-width="9" fill="#fffef8"/></g><text x="0" y="-182" text-anchor="middle" font-size="42" font-family="Gloria Hallelujah, Chalkboard" fill="#e0202b" transform="rotate(-2)">FINNISH</text>`

const sign = `<path d="M0 0 V-62" ${line(7, "#b06fe0")}/><path d="M-62 -66 L-58 -116 L60 -120 L64 -62Z" fill="#fffef8" ${line(5, "#b06fe0")}/><g font-family="Gloria Hallelujah, Chalkboard" text-anchor="middle" fill="#3a2f6e"><text y="-94" font-size="15">WALDO'S LANE</text><text y="-72" font-size="14" fill="#e0202b">KEEP OUT</text></g>`

export const race = {
  defs,
  pieces: {
    stadium: [[0, 0, WIDE, 640], stadium, 1],
    city: [[0, 0, WIDE, 640], city, 1],
    field: [[0, 0, WIDE, 640], field, 1],
    track: [[0, 0, 640, 300], track, 1],
    road: [[0, -8, 640, 308], road, 1],
    gums: [[0, -26, 640, 326], gums, 1],
    lava: [
      [0, 0, 160, 300],
      `<rect width="160" height="300" fill="url(#hot)"/>`,
      1,
    ],
    hurdle0: [[-34, -78, 68, 84], hurdle, 2],
    hurdle1: [[-34, -84, 68, 90], barrier, 2],
    hurdle2: [[-52, -62, 88, 68], snail, 2],
    block: [[-74, -96, 148, 100], block, 2],
    wall: [[-32, -226, 64, 230], wall, 1.6],
    pencil: [[-82, -16, 176, 32], pencil, 2],
    tire: [[-40, -40, 80, 80], tire, 2],
    plank: [[-126, -6, 252, 72], plank, 1.6],
    motorcycle: [[-216, -64, 308, 122], motorcycle, 1.8],
    blur: [[-260, -64, 330, 128], blur, 1.6],
    banner: [[-156, -106, 312, 194], banner(false), 1.7],
    bannerHurt: [[-156, -106, 312, 194], banner(true), 1.7],
    gateShoe: [
      [-54, -58, 108, 64],
      `<g transform="scale(.72)">${shoe("#e8a81c", "\u2605")}</g>`,
      1.8,
    ],
    flag: [[-18, -124, 78, 136], flag, 1.7],
    /** Not on it, so that it can still be read when it turns around. */
    bikeName: [
      [-32, -14, 64, 28],
      `<g transform="scale(.62)">${word("WALDO", 24, "#fff", NIGHT)}</g>`,
      2,
    ],
    dazed: [
      [-40, -40, 80, 80],
      `<path d="M0 0 m0 -4 a6 6 0 1 1 -7 9 a14 14 0 1 1 21 -12 a22 22 0 1 1 -36 15 a30 30 0 0 0 40 16" fill="none" ${line(11, "#fff")}/><path d="M0 0 m0 -4 a6 6 0 1 1 -7 9 a14 14 0 1 1 21 -12 a22 22 0 1 1 -36 15 a30 30 0 0 0 40 16" fill="none" ${line(5)}/>`,
      1.6,
    ],
    sign: [[-72, -128, 144, 134], sign, 1.7],
    finnish: [[-114, -248, 228, 262], crayon, 1.5],
  },
}
