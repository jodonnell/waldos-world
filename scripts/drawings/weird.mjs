/* As Benji draws them: eyes, hands, teeth and shoes where there shouldn't be any. */
const SKIN = "#e9a58c"
const DARK = "#b8604f"
const LINE = "#3a1420"
const st = `stroke="${LINE}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`

const eye = (x, y, r, a = 0, c = "#6f8f2a") =>
  `<g transform="translate(${x} ${y})"><circle r="${r * 1.14}" fill="${DARK}"/><circle r="${r}" fill="url(#ball)"/>${[
    0, 1, 2, 3, 4, 5, 6,
  ]
    .map((i) => {
      const t = i * 0.9 + x
      const at = (k, d = 0) =>
        `${r * k * Math.cos(t + d)} ${r * k * Math.sin(t + d)}`
      return `<path d="M${at(0.95)} Q${at(0.7, 0.3)} ${at(0.55)}" stroke="#d23b3b" stroke-width="${r * 0.04}" fill="none"/>`
    })
    .join(
      "",
    )}<g transform="translate(${r * 0.34 * Math.cos(a)} ${r * 0.34 * Math.sin(a)})"><circle r="${r * 0.48}" fill="${c}"/><circle r="${r * 0.48}" fill="none" stroke="#1e2a08" stroke-width="${r * 0.07}"/><circle r="${r * 0.22}" fill="#0a0508"/><circle cx="${-r * 0.15}" cy="${-r * 0.17}" r="${r * 0.1}" fill="#fff"/></g></g>`
const tube = (d, wide, light = SKIN, dark = DARK) =>
  `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="${wide + 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${dark}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${light}" stroke-width="${wide * 0.62}" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -2)"/>`
/** A hand that is open, with its wrist at x, y. */
const hand = (x, y, turn, s = 1, nail = "#d8435e") =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${[
    [-22, -44, -24, 14],
    [-9, -58, -8, 13],
    [6, -59, 6, 13],
    [20, -50, 20, 12],
  ]
    .map(
      ([fx, fy, t, w]) =>
        tube(`M${fx * 0.7} -20 L${fx} ${fy}`, w) +
        `<ellipse cx="${fx}" cy="${fy - 1}" rx="${w * 0.32}" ry="${w * 0.5}" fill="${nail}" transform="rotate(${t} ${fx} ${fy})"/>`,
    )
    .join(
      "",
    )}${tube("M14 -8 L38 -24", 14)}<path d="M-22 -26 C-26 -4 -14 8 0 8 C16 8 26 -4 22 -26 C10 -34 -12 -34 -22 -26Z" fill="${SKIN}" ${st}/><path d="M-12 -16 Q0 -8 12 -18 M-10 -8 Q0 0 10 -8" fill="none" stroke="${DARK}" stroke-width="3"/></g>`
const heel = (x, y, c) =>
  `<path d="M${x - 16} ${y - 34} L${x + 14} ${y - 34} C${x + 14} ${y - 14} ${x + 30} ${y - 10} ${x + 44} ${y - 4} L${x + 44} ${y} L${x + 14} ${y} C${x + 2} ${y - 4} ${x - 6} ${y - 14} ${x - 8} ${y - 14} L${x - 12} ${y} L${x - 18} ${y}Z" fill="${c}" ${st}/>`
const shoe = (x, y, c) =>
  `<path d="M${x - 16} ${y - 28} L${x + 14} ${y - 28} C${x + 26} ${y - 16} ${x + 52} ${y - 18} ${x + 50} ${y - 6} L${x - 16} ${y - 6}Z" fill="${c}" ${st}/><rect x="${x - 18}" y="${y - 7}" width="70" height="7" fill="#1a0c10"/><path d="M${x + 16} ${y - 18} l10 -6 M${x + 24} ${y - 14} l10 -6" stroke="#fff" stroke-width="3"/>`
/** A row of teeth, like a person's. */
const teeth = (x, y, w, h, many, down = true) =>
  Array.from({ length: many }, (_, i) => {
    const wide = w / many
    const long = h * (0.8 + 0.3 * Math.abs(Math.sin(i * 2.3 + x)))
    return `<rect x="${x + i * wide}" y="${down ? y : y - long}" width="${wide - 1}" height="${long}" rx="${wide * 0.3}" fill="${["#fff8e2", "#f2e2b4", "#fffdf2"][i % 3]}" stroke="${LINE}" stroke-width="2"/>`
  }).join("")
const hairs = (list) =>
  `<path d="${list.map(([x, y, a, b]) => `M${x} ${y} q${a / 2 + 3} ${b / 2} ${a} ${b}`).join(" ")}" fill="none" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/>`
const DEFS = `<defs><radialGradient id="ball" cx=".38" cy=".34"><stop stop-color="#fff"/><stop offset=".7" stop-color="#f3e6dc"/><stop offset="1" stop-color="#c99a90"/></radialGradient><radialGradient id="flesh" cx=".4" cy=".3" r=".8"><stop stop-color="#f8c9b2"/><stop offset=".6" stop-color="${SKIN}"/><stop offset="1" stop-color="${DARK}"/></radialGradient><radialGradient id="gum" cx=".4" cy=".3" r=".8"><stop stop-color="#ff9aa2"/><stop offset=".6" stop-color="#e0566c"/><stop offset="1" stop-color="#8f2340"/></radialGradient><linearGradient id="cone" x2="1" y2="1"><stop stop-color="#f0c078"/><stop offset="1" stop-color="#a8642c"/></linearGradient><radialGradient id="green" cx=".4" cy=".3" r=".8"><stop stop-color="#c9e29a"/><stop offset=".6" stop-color="#8fb866"/><stop offset="1" stop-color="#4c7040"/></radialGradient><linearGradient id="gas" x2="0" y2="1"><stop stop-color="#7fe8ff" stop-opacity=".5"/><stop offset=".6" stop-color="#3f8dff"/><stop offset="1" stop-color="#2436b0"/></linearGradient></defs>`

const gut = (x, c) =>
  tube(
    `M${x} 368 C${x - 34} 374 ${x - 20} 390 ${x} 388 C${x + 28} 384 ${x + 26} 402 ${x} 404 C${x - 22} 404 ${x - 18} 414 ${x} 412`,
    11,
    "#f2a0a4",
    "#c4586e",
  ) + heel(x, 440, c)
const hopper = {
  legBack: gut(205, "#d3342b"),
  legFront: gut(275, "#2f7f8a"),
  armBack:
    tube("M160 292 C130 306 112 286 92 280", 15) + hand(92, 282, -78, 0.62),
  armFront:
    tube("M320 292 C350 306 368 286 388 280", 15) +
    hand(388, 282, 78, 0.62, "#3f6bb0"),
  // It is nearly all mouth, and its hair is fingers.
  body: `${[-42, -26, -9, 9, 26, 42].map((t, i) => `<g transform="rotate(${t} 240 300)">${tube(`M240 214 L240 ${150 - (i % 3) * 14}`, 21)}<ellipse cx="240" cy="${148 - (i % 3) * 14}" rx="7" ry="9" fill="#fbe0d4" ${st} stroke-width="2"/><path d="M232 186 h16" stroke="${DARK}" stroke-width="3"/></g>`).join("")}<path d="M240 194 C316 192 346 244 342 300 C338 358 300 388 240 388 C178 388 140 356 138 298 C136 242 168 194 240 194Z" fill="url(#flesh)" ${st}/><path d="M164 296 C166 254 200 246 242 252 C292 244 326 260 324 302 C318 356 284 372 242 372 C196 370 164 350 164 296Z" fill="#5a1226" ${st}/><path d="M190 352 C206 318 230 330 244 324 C268 318 292 330 300 346 C280 372 210 374 190 352Z" fill="url(#gum)"/><path d="M244 330 V364" stroke="#8f2340" stroke-width="3"/>${eye(244, 298, 30, 0.2, "#3f86b0")}${teeth(176, 258, 134, 26, 9)}${teeth(190, 368, 106, 22, 8, false)}${hairs(
    [
      [152, 330, -9, 9],
      [158, 344, -9, 8],
      [328, 336, 9, 8],
      [322, 350, 8, 9],
    ],
  )}${eye(196, 220, 17, 0.6)}${eye(286, 218, 20, 0.3, "#8a4f9c")}`,
}

const thrower = {
  legBack:
    tube("M215 382 C206 400 222 408 214 424", 13) + shoe(212, 440, "#6fa83c"),
  legFront:
    tube("M265 382 C274 400 258 408 266 424", 13) + shoe(264, 440, "#d8a02c"),
  armBack:
    tube(
      "M190 288 C150 290 176 324 146 330 C128 334 124 318 118 310",
      11,
      "#ffe9a8",
      "#d8a84a",
    ) + hand(118, 312, -60, 0.55),
  armFront:
    tube(
      "M290 286 C318 300 316 262 338 266 C356 270 354 252 364 246",
      11,
      "#ffe9a8",
      "#d8a84a",
    ) +
    hand(364, 248, 38, 0.72, "#2f7f8a") +
    eye(371, 238, 10, 0),
  // A thumb, with its nail as a face, under a cone that hears.
  body: `<path d="M172 392 C160 330 168 280 172 236 C176 186 212 166 242 166 C276 166 310 188 312 240 C314 290 322 336 310 392 C270 408 212 408 172 392Z" fill="url(#flesh)" ${st}/><path d="M188 230 C190 188 214 178 244 178 C274 178 296 192 298 232 C298 280 290 312 244 314 C200 312 188 278 188 230Z" fill="#fbe3d8" ${st}/><path d="M196 214 C202 194 220 188 240 188" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M178 338 Q240 354 306 338 M180 354 Q240 370 306 354 M182 374 Q240 388 304 374" fill="none" stroke="${DARK}" stroke-width="4"/>${eye(220, 236, 25, 0.1)}${eye(272, 232, 19, 0.5, "#b0563c")}<path d="M240 250 C232 266 228 274 240 276 C250 278 256 272 252 264" fill="${SKIN}" ${st}/><path d="M212 290 Q246 280 280 288 Q262 308 244 306 Q224 306 212 290Z" fill="#8f2340" ${st}/>${teeth(222, 287, 48, 11, 6)}<path d="M170 192 C200 172 286 170 318 190 L262 46 C258 36 246 36 242 46Z" fill="url(#cone)" ${st}/><path d="M196 184 L262 60 M226 178 L272 78 M258 176 L286 110 M300 184 L238 66 M268 176 L224 96 M232 176 L208 130" stroke="#8a4c1e" stroke-width="3"/><path d="M160 196 C160 176 182 180 190 190 C200 172 226 174 232 186 C244 170 270 172 276 186 C288 174 326 178 324 198 C312 212 300 204 292 200 C284 214 262 212 256 202 C246 214 222 214 216 202 C204 214 162 214 160 196Z" fill="#ffb3cf" ${st}/><path d="M300 128 C330 108 348 132 332 154 C324 166 312 168 304 160" fill="${SKIN}" ${st}/><path d="M310 134 C324 126 332 138 322 148" fill="none" stroke="${DARK}" stroke-width="4"/><path d="M178 206 v20 a5 5 0 0 0 10 0 v-18" fill="#ffb3cf" ${st} stroke-width="3"/>`,
}

const strong = {
  legBack:
    tube("M200 366 C196 386 204 398 200 414", 17) +
    `<path d="M184 412 h30 l16 24 h-44Z" fill="#ffb3cf" ${st}/><path d="M184 416 l30 -26 M214 416 l-30 -26" stroke="#ffb3cf" stroke-width="4"/>`,
  legFront:
    tube("M280 366 C284 386 276 398 280 414", 17) +
    `<path d="M264 412 h30 l16 24 h-44Z" fill="#ffb3cf" ${st}/><path d="M264 416 l30 -26 M294 416 l-30 -26" stroke="#ffb3cf" stroke-width="4"/>`,
  // A lobster's claw, and a ham.
  armBack: `${tube("M140 216 C100 250 74 232 66 180", 38, "#c9e29a", "#6f9a50")}<path d="M44 178 C10 150 4 92 40 48 C46 76 54 90 66 104 C72 76 88 60 112 52 C126 104 114 160 84 184Z" fill="#e2452c" ${st}/><path d="M66 104 C64 124 66 136 70 148 M34 84 l12 6 M32 104 l13 4 M104 78 l-13 8 M106 98 l-14 5" fill="none" ${st}/><path d="M26 124 C24 100 30 82 38 70" fill="none" stroke="#ff9a7a" stroke-width="7" stroke-linecap="round"/>`,
  armFront: `${tube("M340 216 C380 250 406 232 414 180", 38, "#c9e29a", "#6f9a50")}<path d="M414 186 C376 172 366 120 388 86 C412 56 454 66 460 104 C466 146 446 184 414 186Z" fill="url(#gum)" ${st}/><path d="M404 82 L396 48 C384 46 382 30 396 28 C400 16 418 18 418 32 C430 32 432 46 422 50 L428 76Z" fill="#fff8e2" ${st}/><path d="M386 112 C396 98 418 92 434 98" fill="none" stroke="#ffd0d0" stroke-width="8" stroke-linecap="round"/>`,
  // The face is on its belly.
  body: `<path d="M116 200 C158 164 322 164 364 200 C392 262 366 340 334 382 C282 400 198 400 146 382 C112 340 88 262 116 200Z" fill="url(#green)" ${st}/>${eye(186, 242, 38, 0.3, "#b0563c")}${eye(298, 240, 38, 2.6)}<path d="M240 250 C228 268 222 286 240 290 C256 292 262 280 254 270" fill="#8fb866" ${st}/><path d="M156 312 C186 330 296 330 330 308 C330 356 294 376 242 376 C190 376 158 354 156 312Z" fill="#5a1226" ${st}/>${teeth(168, 316, 148, 20, 10)}<path d="M196 360 C212 342 270 340 288 358 C270 374 214 374 196 360Z" fill="url(#gum)"/>${hairs(
    [
      [206, 188, -5, -12],
      [222, 186, -2, -13],
      [240, 184, 3, -13],
      [258, 186, 5, -12],
      [274, 188, 7, -10],
      [130, 280, -10, 5],
      [128, 296, -11, 5],
      [352, 282, 11, 5],
    ],
  )}<path d="M150 206 C176 188 214 194 222 206 M260 206 C274 192 310 190 332 206" fill="none" stroke="${LINE}" stroke-width="10" stroke-linecap="round"/>`,
  // And on top there is only a baby.
  head: `<path d="M222 200 v-24 h36 v24Z" fill="#8fb866" ${st}/><ellipse cx="240" cy="138" rx="50" ry="46" fill="url(#flesh)" ${st}/><path d="M192 140 C180 132 180 152 192 154 M288 140 C300 132 300 152 288 154" fill="${SKIN}" ${st}/><path d="M238 94 C222 72 250 62 252 78 C254 90 240 86 244 78" fill="none" ${st}/><circle cx="224" cy="134" r="5" fill="${LINE}"/><circle cx="258" cy="134" r="5" fill="${LINE}"/><ellipse cx="212" cy="150" rx="9" ry="6" fill="#ff7f7f" opacity=".7"/><ellipse cx="268" cy="150" rx="9" ry="6" fill="#ff7f7f" opacity=".7"/><circle cx="242" cy="160" r="13" fill="#6fc4e8" ${st}/><circle cx="242" cy="160" r="5" fill="#fff" ${st} stroke-width="3"/>`,
}

const flap = (nail) =>
  tube("M228 350 C206 330 176 322 152 314", 24) +
  hand(156, 316, -72, 1.35, nail)
const bird = {
  wingFar: `<g transform="translate(26 -18)">${flap("#6fa83c")}</g>`,
  wingNear: flap("#d8435e"),
  // A sausage in its bun, with a nose for a beak.
  body: `<path d="M232 418 v14 M260 416 v16" stroke="${LINE}" stroke-width="7"/><path d="M214 438 q18 -14 34 0Z M246 438 q18 -14 34 0Z" fill="#ffb12e" ${st}/><path d="M112 352 C90 326 70 330 62 316 C58 344 66 356 80 364 C62 368 56 380 52 392 C76 396 98 386 118 376Z" fill="#6fa83c" ${st}/><path d="M112 372 C108 330 180 304 250 300 C318 298 356 322 354 356 C350 400 290 420 226 418 C164 416 114 408 112 372Z" fill="url(#cone)" ${st}/><path d="M96 352 C100 326 190 300 262 296 C326 294 372 306 368 332 C364 358 306 358 246 366 C178 376 98 388 96 352Z" fill="url(#gum)" ${st}/><path d="M124 350 q14 -20 30 -4 t32 -8 t32 -6 t32 -4 t30 -4" fill="none" stroke="#ffd23b" stroke-width="10" stroke-linecap="round"/><path d="M346 310 C372 296 398 320 424 340 C434 356 418 366 402 360 C388 370 368 362 352 350Z" fill="${SKIN}" ${st}/><path d="M400 352 q8 -8 14 0" fill="#5a1226" ${st} stroke-width="3"/>${hairs(
    [
      [404, 358, -4, 11],
      [412, 359, 2, 11],
    ],
  )}${tube("M282 304 C276 280 284 270 280 254", 9)}${tube("M318 302 C326 280 318 266 328 250", 9)}${eye(280, 246, 23, 0.3)}${eye(330, 240, 27, 0.2, "#3f86b0")}<path d="M282 372 C306 366 330 362 350 352 C350 374 320 390 292 390Z" fill="#5a1226" ${st}/>${teeth(292, 370, 48, 9, 6)}`,
}

const ear = `<path d="M302 226 C250 230 176 214 146 160 C112 96 150 34 216 40 C284 46 326 120 322 206Z" fill="url(#flesh)" ${st}/><path d="M286 206 C232 204 184 184 170 142 C158 94 184 66 222 72 C262 78 288 118 290 160" fill="none" stroke="${DARK}" stroke-width="12" stroke-linecap="round"/><path d="M262 178 C222 176 206 150 212 126 C218 104 244 106 252 126 C258 146 244 158 236 150" fill="none" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/><path d="M262 178 C240 176 226 164 224 150 C240 158 254 150 252 134 C264 150 270 166 262 178Z" fill="#5a1226"/><circle cx="142" cy="172" r="13" fill="none" stroke="#e2b02c" stroke-width="6"/>`
const chicken = (x) =>
  `<path d="M${x - 34} 326 C${x - 30} 372 ${x + 26} 372 ${x + 34} 326Z" fill="#fff4dc" ${st}/><path d="M${x} 366 V414 M${x} 414 L${x - 26} 432 M${x} 414 L${x + 6} 434 M${x} 414 L${x + 34} 430" fill="none" stroke="${LINE}" stroke-width="15" stroke-linecap="round"/><path d="M${x} 366 V414 M${x} 414 L${x - 26} 432 M${x} 414 L${x + 6} 434 M${x} 414 L${x + 34} 430" fill="none" stroke="#ffb12e" stroke-width="8" stroke-linecap="round"/>`
const dragon = {
  wingFar: ear,
  wingNear: ear,
  // It is plugged in.
  tail:
    tube(
      "M168 292 C108 316 92 262 128 244 C160 228 146 188 106 196 C72 202 60 166 74 138",
      15,
      "#6b6b78",
      "#2f2f3a",
    ) +
    `<g transform="translate(74 120) rotate(-14)"><path d="M-18 -8 h36 v24 c0 12 -36 12 -36 0Z" fill="#f2f2ea" ${st}/><path d="M-9 -8 v-24 M9 -8 v-24" stroke="${LINE}" stroke-width="11"/><path d="M-9 -9 v-22 M9 -9 v-22" stroke="#e2b02c" stroke-width="6"/></g>`,
  legBack: chicken(215),
  legFront: chicken(425),
  fire: [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const x = 166 + i * 44
      const top = [120, 72, 104, 58, 98, 126][i]
      return `<path d="M${x - 22} 214 C${x - 30} 180 ${x - 6} 160 ${x} ${top} C${x + 10} 160 ${x + 30} 180 ${x + 22} 214Z" fill="url(#gas)" stroke="#2436b0" stroke-width="4"/><path d="M${x - 9} 214 C${x - 12} 196 ${x - 2} 188 ${x} 168 C${x + 4} 188 ${x + 12} 196 ${x + 9} 214Z" fill="#ff9a3c"/>`
    })
    .join(""),
  // A brain, sort of.
  body: `<path d="M132 280 C116 226 164 186 210 190 C232 160 296 160 316 180 C350 158 410 168 424 194 C480 192 516 230 504 280 C512 330 460 362 416 354 C386 380 322 378 300 362 C262 382 206 374 194 350 C150 352 124 322 132 280Z" fill="url(#gum)" ${st}/><path d="M160 262 C180 236 200 262 218 238 C236 214 214 206 236 198 M178 322 C196 296 226 322 238 290 C250 262 282 288 272 246 C266 220 290 208 300 190 M256 352 C270 320 306 340 314 304 C322 272 294 262 318 238 C338 220 326 200 344 190 M346 356 C344 322 384 330 372 294 C362 266 398 262 388 230 C382 210 400 204 408 196 M420 336 C416 306 452 312 444 278 C440 256 470 252 462 224" fill="none" stroke="#8f2340" stroke-width="8" stroke-linecap="round"/><path d="M176 236 C186 216 204 210 220 212" fill="none" stroke="#ffd0d4" stroke-width="9" stroke-linecap="round"/>${eye(260, 300, 20, 1.2)}${eye(420, 270, 16, -0.6, "#3f86b0")}${eye(188, 290, 13, 2.4, "#8a4f9c")}`,
  // An old boot that has come open at its toe.
  head: `<path d="M456 84 C486 70 540 70 566 84 L570 164 C606 168 668 160 690 196 C694 210 690 220 684 222 L476 224 C458 180 462 130 456 84Z" fill="#8a5a34" ${st}/><path d="M476 236 L690 236 C688 262 676 272 660 274 L494 274 C480 266 474 250 476 236Z" fill="#8a5a34" ${st}/><path d="M476 224 L688 222 L690 238 L476 238Z" fill="#5a1226"/>${teeth(540, 222, 142, 17, 9)}${teeth(548, 250, 130, 13, 9, false)}<path d="M488 274 H662 L660 288 H488Z" fill="#1a0c10"/><path d="M454 84 C490 98 536 98 568 84 L568 102 C536 114 490 114 456 102Z" fill="#c48a54" ${st}/><path d="M530 120 l44 10 M530 138 l46 10 M534 156 l46 8" stroke="#fff4dc" stroke-width="7" stroke-linecap="round"/>${tube("M490 84 C484 68 500 58 492 42", 12)}${tube("M538 84 C550 70 536 58 552 44", 12)}${eye(492, 38, 25, 0.2)}${eye(556, 40, 30, 0.4, "#b0563c")}`,
}

export const tools = {
  eye,
  tube,
  hand,
  heel,
  shoe,
  teeth,
  hairs,
  st,
  SKIN,
  DARK,
  LINE,
}
export const weird = {
  defs: DEFS,
  creatures: { hopper, thrower, strong, bird, dragon },
}
