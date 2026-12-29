/* The world as Benji draws it: everything looks back at you. */
import { tools } from "./weird.mjs"

const { eye, tube, hand, heel, shoe, teeth, hairs, st, SKIN, DARK, LINE } =
  tools
const lips = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0 C-24 -24 -10 -20 0 -12 C10 -20 24 -24 40 0 C24 28 -24 28 -40 0Z" fill="#d8435e" ${st}/><path d="M-32 0 C-12 -6 12 -6 32 0 C14 12 -14 12 -32 0Z" fill="#5a1226"/>${teeth(-18, -4, 36, 7, 5)}</g>`
const blob = (d, fill = "url(#flesh)") =>
  `<path d="${d}" fill="${fill}" ${st}/>`
const bark =
  "M262 442 C290 404 290 352 284 312 C264 282 226 270 196 226 L220 214 C246 244 274 256 298 262 L300 190 L342 190 L346 254 C370 246 398 220 412 190 L436 204 C420 252 378 282 356 312 C350 356 356 404 392 442Z"
const wrinkles = `<path d="M306 300 q14 8 30 0 M300 334 q20 10 44 0 M300 344 q20 10 44 0 M298 390 q24 12 52 0" fill="none" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>`
const trunk = blob(bark) + wrinkles

const trees = [
  // It has hands for leaves.
  trunk +
    [
      [200, 230, -52, 1.5],
      [250, 190, -30, 1.9],
      [318, 190, 0, 2.3],
      [390, 194, 28, 1.9],
      [432, 210, 52, 1.5],
      [160, 250, -80, 1.1],
      [474, 240, 80, 1.1],
    ]
      .map(([x, y, t, s], i) =>
        hand(x, y, t, s, ["#d8435e", "#2f7f8a", "#6fa83c", "#d8a02c"][i % 4]),
      )
      .join("") +
    shoe(276, 446, "#d3342b") +
    shoe(352, 446, "#d3342b"),
  // It has seen everything.
  trunk +
    [
      [180, 170, 54],
      [462, 170, 56],
      [320, 96, 72],
      [236, 84, 40],
      [410, 78, 42],
      [260, 200, 36],
      [390, 204, 38],
      [140, 100, 30],
      [500, 92, 30],
      [324, 210, 26],
    ]
      .map(
        ([x, y, r], i) =>
          tube(`M320 250 Q${(x + 320) / 2} ${y + 60} ${x} ${y}`, 10) +
          eye(
            x,
            y,
            r,
            i * 1.7,
            ["#6f8f2a", "#3f86b0", "#b0563c", "#8a4f9c"][i % 4],
          ),
      )
      .join(""),
  // Broccoli, and it is unhappy about it.
  `<path d="${bark}" fill="url(#green)" ${st}/>` +
    [
      [170, 190, 76],
      [470, 188, 78],
      [240, 110, 86],
      [400, 106, 88],
      [320, 70, 66],
      [320, 170, 92],
    ]
      .map(
        ([x, y, r]) =>
          `<path d="${Array.from({ length: 15 }, (_, i) => {
            const at = (k) =>
              `${(x + Math.cos((k / 14) * 6.283) * r).toFixed(1)} ${(y + Math.sin((k / 14) * 6.283) * r * 0.82).toFixed(1)}`
            return i ? `A${r * 0.27} ${r * 0.27} 0 0 1 ${at(i)}` : `M${at(0)}`
          }).join(" ")}Z" fill="#4c8a3c" ${st}/>${hairs(
            Array.from({ length: 12 }, (_, i) => [
              x + Math.cos(i * 2.4) * r * (0.2 + (i % 4) * 0.18),
              y + Math.sin(i * 2.4) * r * (0.2 + (i % 4) * 0.15),
              5,
              -6,
            ]),
          )
            .replace(LINE, "#a9d86f")
            .replace("2.6", "6")}`,
      )
      .join("") +
    eye(278, 152, 34, 1.2) +
    eye(362, 150, 28, 1.9, "#b0563c") +
    blob(
      "M280 220 C300 196 344 196 364 220 C344 210 300 210 280 220Z",
      "#5a1226",
    ) +
    tube("M250 116 L300 126", 7, "#3a1420", "#3a1420") +
    tube("M390 112 L342 126", 7, "#3a1420", "#3a1420"),
]

export const weirdWorld = {
  // Moustaches migrate, too.
  birds: `<path d="M100 92 C84 58 50 62 38 82 C30 96 14 96 8 82 C8 122 74 134 100 104 C126 134 192 122 194 82 C188 96 170 96 164 82 C150 62 116 58 100 92Z" fill="#5a3220" ${st}/>${eye(84, 62, 17, 0.4)}${eye(120, 60, 14, 0.8, "#3f86b0")}<g transform="translate(110 130) scale(.5)"><path d="M100 92 C84 58 50 62 38 82 C30 96 14 96 8 82 C8 122 74 134 100 104 C126 134 192 122 194 82 C188 96 170 96 164 82 C150 62 116 58 100 92Z" fill="#d8a02c" ${st}/>${eye(100, 58, 24, 0.6)}</g>`,
  spiral: `<circle cx="120" cy="120" r="102" fill="url(#flesh)" ${st}/>${tube("M120 120 C130 100 152 116 144 138 C130 164 90 154 86 120 C84 78 136 62 166 90 C200 130 172 186 120 188 C62 186 38 130 62 82", 17, "#ff9aa2", "#e0566c")}${eye(120, 122, 21, 0.4)}`,
  star: `<path d="M120 18 C132 18 140 70 150 82 C166 90 218 82 222 96 C224 110 178 130 172 146 C170 164 194 206 182 216 C168 224 136 190 120 188 C104 190 72 224 58 216 C46 206 70 164 68 146 C62 130 16 110 18 96 C22 82 74 90 90 82 C100 70 108 18 120 18Z" fill="#f08a2c" ${st}/>${[
    [120, 46],
    [120, 66],
    [48, 100],
    [192, 100],
    [74, 196],
    [166, 196],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="5" fill="#ffd23b" ${st} stroke-width="2"/>`,
    )
    .join(
      "",
    )}${eye(98, 110, 21, 0.4)}${eye(144, 108, 17, 2, "#b0563c")}${lips(120, 150, 0.62)}`,
  // A carrot in a hurry.
  rocket: `${[-30, -10, 10, 30].map((t) => `<path d="M120 58 q${t} -34 ${t * 1.5} -52" stroke="#4c8a3c" stroke-width="10" fill="none" stroke-linecap="round" transform="rotate(180 120 130)"/>`).join("")}<path d="M78 196 C70 120 96 40 120 8 C144 40 170 120 162 196 C140 214 100 214 78 196Z" fill="#f08a2c" ${st}/><path d="M86 160 q14 6 24 2 M154 140 q-14 6 -22 2 M96 76 q10 5 16 2 M84 184 q20 8 30 4" fill="none" stroke="#b0561c" stroke-width="5" stroke-linecap="round"/>${eye(120, 108, 27, 1.4)}${lips(122, 160, 0.6)}${hand(76, 150, -96, 0.6)}${hand(164, 150, 96, 0.6)}`,
  // It has legs, and a haircut.
  fish: `${tube("M96 160 C90 184 106 196 98 212", 12)}${tube("M132 160 C140 184 124 196 134 212", 12)}${heel(94, 228, "#d3342b")}${heel(132, 228, "#d3342b")}<path d="M176 116 L230 66 C222 100 222 134 232 166Z" fill="#6f9fb0" ${st}/><path d="M12 112 C36 54 130 44 190 114 C136 178 40 172 12 112Z" fill="#8fc0c8" ${st}/><path d="M52 66 C60 26 130 24 148 66 C128 52 116 66 100 54 C86 68 70 52 52 66Z" fill="#d8a02c" ${st}/>${eye(62, 102, 21, 2.6)}${lips(26, 132, 0.62)}<path d="M112 90 q12 8 0 18 M134 90 q12 8 0 18 M120 118 q12 8 0 18 M146 112 q12 8 0 18" fill="none" stroke="#4a7a88" stroke-width="4"/>`,
  // A slice of toast with a view.
  box: `<path d="M26 66 C10 20 90 12 120 22 C160 10 236 24 212 70 L210 214 H30Z" fill="#a8642c" ${st}/><path d="M42 74 C30 36 90 30 120 38 C156 28 212 38 196 76 L194 200 H46Z" fill="#f6dca4" ${st}/>${eye(88, 96, 25, 0.3)}${eye(152, 94, 21, 0.8, "#3f86b0")}<path d="M70 146 C100 134 142 134 172 146 C166 184 76 184 70 146Z" fill="#5a1226" ${st}/>${teeth(82, 143, 78, 15, 7)}<rect x="132" y="42" width="40" height="28" fill="#ffe57a" ${st} transform="rotate(12 150 56)"/>`,
  // A leg, all bent, and very quick.
  bolt: `${tube("M156 14 L84 106 L152 118 L94 196", 27)}${tube("M132 100 L150 110", 6, "#fbe3d8", "#fbe3d8")}${hairs(
    [
      [120, 50, -12, -3],
      [104, 72, -12, -2],
      [132, 42, 12, 5],
      [112, 130, 12, 8],
      [128, 152, 13, 6],
      [104, 160, -12, -2],
    ],
  )}${shoe(90, 226, "#ffd23b")}${eye(156, 20, 14, 0.5)}`,
  skull: `<path d="M120 20 C188 20 216 68 206 122 C200 146 186 152 176 160 L172 212 H70 L66 160 C52 152 40 146 34 122 C24 68 54 20 120 20Z" fill="#fff8e2" ${st}/>${eye(82, 106, 29, 0.9)}${eye(158, 106, 29, 2.2, "#b0563c")}<path d="M120 128 C108 142 106 156 120 158 C134 156 132 142 120 128Z" fill="${LINE}"/>${teeth(74, 176, 94, 22, 6)}${teeth(74, 216, 94, 18, 6, false)}<path d="M66 34 C70 6 100 10 104 22 C116 2 146 6 146 24 C166 8 186 26 176 44 C140 26 100 26 66 34Z" fill="#ff9aa2" ${st}/><path d="M78 30 q8 -10 18 0 M116 22 q10 -10 20 2 M152 30 q8 -8 16 2" fill="none" stroke="#8f2340" stroke-width="4"/>`,
  // Fried egg from outer space.
  saucer: `<path d="M8 112 C12 82 58 92 82 76 C120 60 164 66 180 84 C212 84 240 104 230 122 C220 146 180 134 158 148 C120 158 92 150 70 144 C40 146 4 136 8 112Z" fill="#fffdf2" ${st}/><path d="M72 100 C72 48 168 48 168 100 C164 124 76 124 72 100Z" fill="#ffb12e" ${st}/><path d="M90 82 q8 -16 24 -18" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>${eye(122, 98, 20, 1.4)}${[56, 100, 144, 188].map((x, i) => tube(`M${x} ${[136, 146, 146, 134][i]} q${i % 2 ? 12 : -12} 26 0 50`, 10) + `<ellipse cx="${x - 5}" cy="${[188, 198, 198, 186][i]}" rx="15" ry="7" fill="${SKIN}" ${st}/>`).join("")}`,
  // Somebody lives in a head.
  house: `<path d="M40 226 C28 160 34 116 54 100 H186 C208 116 212 160 200 226Z" fill="url(#flesh)" ${st}/><path d="M14 112 C60 88 92 52 120 14 C148 52 180 88 226 112 C190 124 50 124 14 112Z" fill="#6b4a2c" ${st}/>${hairs(Array.from({ length: 13 }, (_, i) => [34 + i * 14, 108 - Math.abs(6 - i) * -1, 5, -22 - (i % 3) * 8]))}${eye(84, 142, 22, 0.8)}${eye(156, 142, 22, 2.2)}<path d="M82 226 C82 172 158 172 158 226Z" fill="#5a1226" ${st}/>${teeth(92, 186, 56, 13, 6)}<path d="M96 226 C100 206 140 206 144 226Z" fill="url(#gum)"/><path d="M34 150 C14 144 14 176 36 174 M206 150 C226 144 226 176 204 174" fill="${SKIN}" ${st}/><path d="M168 46 h22 v40 h-22Z" fill="${SKIN}" ${st}/><path d="M172 34 q-8 -14 4 -22 q10 -10 2 -12" fill="none" stroke="#77778a" stroke-width="6" stroke-linecap="round"/>`,
  // It smells you.
  flower: `${tube("M120 224 C132 190 108 170 120 128", 10, "#9fd06a", "#4c8a3c")}${hand(124, 196, 66, 0.62, "#ffd23b")}${[0, 1, 2, 3, 4, 5].map((i) => `<g transform="rotate(${i * 60} 120 80)"><path d="M108 48 C100 8 140 8 132 48 C132 60 108 60 108 48Z" fill="#e0566c" ${st}/><path d="M120 20 V46" stroke="#8f2340" stroke-width="3"/></g>`).join("")}<circle cx="120" cy="80" r="31" fill="url(#flesh)" ${st}/><path d="M118 58 C112 78 100 92 112 98 C118 102 124 102 130 98 C142 92 126 78 124 58" fill="${SKIN}" ${st}/><circle cx="113" cy="94" r="4" fill="${LINE}"/><circle cx="127" cy="94" r="4" fill="${LINE}"/>`,
  // Two knees, in snow.
  mountains: `<path d="M104 226 C126 176 150 108 176 104 C204 108 218 176 238 226Z" fill="url(#flesh)" ${st}/><path d="M2 226 C28 150 58 40 88 36 C120 40 146 150 172 226Z" fill="url(#flesh)" ${st}/><path d="M62 82 C70 50 78 38 88 36 C100 38 110 54 116 82 C106 74 100 92 90 80 C80 94 72 74 62 82Z M152 132 C160 112 168 104 176 104 C186 106 194 118 198 132 C188 128 182 140 174 130 C166 140 160 128 152 132Z" fill="#fff" ${st}/>${eye(66, 136, 19, 0.4)}${eye(108, 134, 19, 2.6)}${lips(88, 180, 0.75)}${eye(178, 164, 14, 1.2, "#3f86b0")}${hairs(
    [
      [36, 190, -10, 6],
      [140, 200, 10, 6],
      [150, 184, 10, 6],
      [206, 200, 10, 6],
      [28, 206, -10, 6],
    ],
  )}`,
  // Mostly a foot.
  somebody: `<path d="M84 226 C60 226 40 222 44 206 C58 192 86 196 92 170 L98 92 H150 L152 200 C152 222 140 226 126 226Z" fill="url(#flesh)" ${st}/>${[52, 66, 80].map((x, i) => `<ellipse cx="${x}" cy="${208 - i * 5}" rx="6" ry="5" fill="#d8435e" ${st} stroke-width="2"/>`).join("")}<path d="M94 84 h60 v20 h-60Z" fill="#fff" ${st}/><path d="M94 90 h60 M94 98 h60" stroke="#2f7f8a" stroke-width="3"/>${eye(108, 72, 23, 0.5)}${eye(146, 68, 25, 1, "#3f86b0")}${tube("M150 136 C178 130 176 104 186 92", 12)}${hand(186, 92, 20, 0.72)}<path d="M76 40 h74 l-8 -34 h-52Z M60 42 h106" fill="#1a0c10" stroke="#1a0c10" stroke-width="7"/><path d="M110 134 q14 10 28 0" fill="none" ${st}/>`,
  // A pickle, and it is flexing.
  cactus: `${tube("M84 168 C40 170 34 130 44 104", 24, "#9fd06a", "#4c8a3c")}${tube("M156 146 C204 150 206 112 196 84", 24, "#9fd06a", "#4c8a3c")}${hand(44, 104, -8, 0.7)}${hand(196, 84, 8, 0.7)}<path d="M80 226 C66 160 68 70 86 40 C104 14 142 14 156 42 C174 78 172 160 162 226Z" fill="url(#green)" ${st}/>${[
    [96, 60],
    [144, 56],
    [90, 150],
    [150, 170],
    [104, 196],
    [138, 204],
    [120, 44],
  ]
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="6" fill="#c9e29a" ${st} stroke-width="3"/>`,
    )
    .join(
      "",
    )}${eye(104, 92, 19, 0.2)}${eye(142, 92, 16, 2.4, "#b0563c")}${lips(122, 134, 0.7)}`,
  // It lives in a doughnut.
  snail: `<path d="M12 226 C-2 180 26 150 54 156 C78 164 70 196 92 200 H214 C232 206 232 222 224 226Z" fill="url(#flesh)" ${st}/>${tube("M28 160 C24 138 18 130 20 112", 8)}${tube("M52 158 C56 136 66 128 64 108", 8)}${eye(20, 104, 16, 2.8)}${eye(66, 98, 19, 0.4, "#3f86b0")}<circle cx="154" cy="132" r="72" fill="url(#cone)" ${st}/><path d="M154 66 C196 66 222 96 218 132 C214 146 202 140 200 156 C196 184 180 172 170 190 C150 200 140 184 124 186 C98 180 88 160 88 132 C88 92 116 66 154 66Z" fill="#ff8fc0" ${st}/><circle cx="154" cy="132" r="23" fill="#fbf9f1" ${st}/>${[
    [118, 100, 20],
    [182, 92, 70],
    [196, 126, 10],
    [112, 146, 100],
    [146, 88, 130],
    [170, 172, 40],
  ]
    .map(
      ([x, y, t], i) =>
        `<path d="M${x - 7} ${y} h14" stroke="${["#ffd23b", "#4bc8ff", "#fff", "#6fa83c"][i % 4]}" stroke-width="7" stroke-linecap="round" transform="rotate(${t} ${x} ${y})"/>`,
    )
    .join("")}${lips(36, 200, 0.5)}`,
  // Fingers grow in patches.
  grass: [
    [30, 120, -18],
    [68, 60, -8],
    [108, 84, 4],
    [150, 50, 6],
    [194, 110, 18],
  ]
    .map(
      ([x, y, t], i) =>
        tube(`M${x} 226 Q${x} ${(y + 226) / 2} ${x + t} ${y}`, 28) +
        `<ellipse cx="${x + t}" cy="${y - 2}" rx="9" ry="12" fill="${["#d8435e", "#2f7f8a", "#6fa83c", "#d8a02c", "#8a4f9c"][i]}" ${st} stroke-width="3" transform="rotate(${t} ${x + t} ${y})"/><path d="M${x - 9 + t / 2} ${(y + 226) / 2} h18" stroke="${DARK}" stroke-width="4"/>`,
    )
    .join(""),
  // Mashed potato with a mouth.
  cloud: `<path d="M56 192 C10 188 10 136 50 126 C40 78 96 62 118 84 C134 24 224 22 240 76 C288 58 324 92 304 128 C350 136 344 190 300 192Z" fill="#f6ecd2" ${st}/><path d="M84 160 q20 12 40 0 M240 160 q20 14 44 0 M96 112 q16 -14 32 0 M246 110 q14 -12 30 0" fill="none" stroke="#d8c08a" stroke-width="7" stroke-linecap="round"/>${eye(148, 104, 27, 1.3)}${eye(212, 100, 32, 1.7, "#3f86b0")}${lips(182, 156, 0.95)}<path d="M286 192 c-4 14 12 14 8 0 M72 190 c-4 18 14 18 9 0" fill="#ffe57a" ${st}/>`,
  // The biggest eye of all.
  sun: `${Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 180 180)">${i % 2 ? hand(180, 78, 0, 0.78, "#d8a02c") : tube("M180 90 L180 34", 17) + `<ellipse cx="180" cy="30" rx="6" ry="8" fill="#ffd23b" ${st} stroke-width="2"/>`}</g>`).join("")}<circle cx="180" cy="180" r="106" fill="#ffb12e" ${st}/>${eye(180, 170, 72, 1.1, "#d8842c")}<path d="M128 244 q52 30 104 0" fill="none" ${st} stroke-width="7"/>`,
  // Somebody's jaw.
  rock: `<path d="M4 20 C40 6 320 6 356 22 C350 76 300 70 262 82 C230 114 150 112 118 82 C60 76 10 70 4 20Z" fill="url(#gum)" ${st}/>${teeth(14, 6, 330, 30, 13)}${eye(134, 66, 15, 0.8)}${eye(230, 64, 13, 2.2, "#b0563c")}`,
  // Meatball!
  ball: `<path d="M8 90 q40 -14 70 6 M4 128 q40 10 70 0 M14 170 q40 -10 66 -8" fill="none" stroke="#f6dca4" stroke-width="12" stroke-linecap="round"/><circle cx="150" cy="124" r="76" fill="#8a4c2c" ${st}/><path d="M104 74 C140 40 210 60 222 112 C200 100 196 130 176 116 C160 134 146 100 128 112 C112 116 100 96 104 74Z" fill="#d3342b" ${st}/>${eye(128, 132, 20, 0.2)}${eye(182, 130, 24, 0.4)}<path d="M120 168 q30 -18 60 0 q-30 26 -60 0Z" fill="#5a1226" ${st}/>${teeth(132, 160, 36, 10, 4)}`,
  spiky: `${Array.from({ length: 14 }, (_, i) => `<g transform="rotate(${(i * 360) / 14} 120 120)"><path d="M106 60 L104 20 C108 4 132 4 136 20 L134 60Z" fill="#fff8e2" ${st}/><path d="M112 58 q8 -12 16 0" fill="none" stroke="#d8c08a" stroke-width="4"/></g>`).join("")}<circle cx="120" cy="120" r="66" fill="url(#gum)" ${st}/>${eye(120, 118, 38, 0.6)}`,
  // Hot sauce, spilled.
  fire: `<path d="M26 226 C0 180 44 150 40 104 C74 122 70 144 82 156 C78 100 116 70 110 12 C160 54 160 110 154 142 C176 128 178 106 180 88 C220 130 232 180 208 226Z" fill="#e2452c" ${st}/>${eye(92, 172, 20, 0.6)}${eye(146, 166, 24, 0.4, "#d8a02c")}<path d="M70 200 C100 190 140 190 176 200 C166 228 84 228 70 200Z" fill="#5a1226" ${st}/>${teeth(86, 197, 76, 11, 7)}${tube("M116 212 C120 232 140 228 136 210", 9, "#ff9aa2", "#e0566c")}`,
  tree0: trees[0],
  tree1: trees[1],
  tree2: trees[2],
}
