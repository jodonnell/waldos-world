/* As Dash draws them: huge shiny eyes, spiky hair, hard shadows. */
const INK = "#1a0f2b"
const st = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`

/** A shape with a hard shadow, that is lit from one side, and a line around it. */
let count = 0
const cel = (d, base, shade, [x, y] = [10, -12], inside = "") => {
  const id = `c${(count += 1)}`
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${shade}"/><g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${x} ${y})"/>${inside}</g><path d="${d}" fill="none" ${st}/>`
}
const eye = (x, y, s, flip = 1, mad = 14) => {
  const id = `e${(count += 1)}`
  const shape =
    "M-40 -8 C-34 -44 26 -50 40 -16 C44 14 30 44 0 46 C-26 44 -40 20 -40 -8Z"
  return `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="#fff"/><g clip-path="url(#${id})"><rect x="-50" y="-55" width="100" height="28" fill="#c9c6ee"/><ellipse cx="4" cy="2" rx="28" ry="40" fill="url(#iris)"/><ellipse cx="4" cy="0" rx="12" ry="20" fill="#120a2a"/><path d="M-22 24 Q4 46 26 22 Q4 34 -22 24" fill="#fff6a8"/></g><ellipse cx="-9" cy="-14" rx="11" ry="14" fill="#fff"/><circle cx="15" cy="18" r="6" fill="#fff"/><path d="M-50 0 C-44 -50 24 -62 50 -20 C40 -34 14 -42 -8 -38 C-28 -34 -38 -20 -38 0Z" fill="${INK}"/><path d="M-44 ${-58 - mad / 2} L44 ${-58 + mad}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/></g>`
}
const blush = (x, y) =>
  `<ellipse cx="${x}" cy="${y}" rx="17" ry="8" fill="#ff6f91" opacity=".75"/><path d="M${x - 9} ${y + 4} l6 -9 M${x + 1} ${y + 5} l6 -9" stroke="#e0436e" stroke-width="3"/>`
const shout = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-38 -14 Q0 4 40 -18 C42 22 20 40 0 40 C-22 40 -38 18 -38 -14Z" fill="#7d1436" ${st}/><path d="M-22 24 Q2 6 26 20 Q14 38 0 38 Q-14 38 -22 24Z" fill="#ff7a94"/><path d="M-32 -11 l7 20 l11 -15Z M35 -15 l-7 21 l-11 -14Z" fill="#fff"/></g>`
const DEFS = `<defs><linearGradient id="iris" x2="0" y2="1"><stop stop-color="#5a0f8f"/><stop offset=".5" stop-color="#ff4f7b"/><stop offset="1" stop-color="#ffe27a"/></linearGradient><linearGradient id="hair" x2=".2" y2="1"><stop stop-color="#fff27a"/><stop offset=".45" stop-color="#ff9a1f"/><stop offset="1" stop-color="#ff3b3a"/></linearGradient><linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff3a0"/><stop offset=".5" stop-color="#ffc02e"/><stop offset="1" stop-color="#d9791b"/></linearGradient><linearGradient id="mane" x2=".2" y2="1"><stop stop-color="#d8fbff"/><stop offset=".5" stop-color="#4bc8ff"/><stop offset="1" stop-color="#3b4fe0"/></linearGradient><linearGradient id="hot" x2="0" y2="1"><stop stop-color="#ff3b5c"/><stop offset=".5" stop-color="#ff9a1f"/><stop offset="1" stop-color="#fff27a"/></linearGradient></defs>`
const glint = (d) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>`
const sneaker = (x, y, c) =>
  cel(
    `M${x - 22} ${y - 24} L${x + 12} ${y - 24} C${x + 20} ${y - 14} ${x + 44} ${y - 14} ${x + 42} ${y} L${x - 24} ${y}Z`,
    c,
    "#8f1f45",
    [4, -5],
  ) +
  `<path d="M${x - 25} ${y} H${x + 44}" stroke="#fff" stroke-width="7"/><path d="M${x - 27} ${y + 4} H${x + 46}" ${st} stroke-width="4"/>`

const springLeg = (x) =>
  `<path d="M${x} 368 l-16 8 l32 9 l-32 9 l32 9 l-20 9" fill="none" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/><path d="M${x} 368 l-16 8 l32 9 l-32 9 l32 9 l-20 9" fill="none" stroke="url(#gold)" stroke-width="8" stroke-linejoin="round"/>${sneaker(x, 440, "#ff5c8a")}`
const BALL =
  "M240 190 C312 190 345 240 342 296 C338 352 300 384 240 384 C180 384 142 352 138 296 C135 240 168 190 240 190Z"
const hopper = {
  legBack: springLeg(205),
  legFront: springLeg(275),
  armBack:
    cel(
      "M160 276 C130 262 112 262 96 250 C74 240 60 262 74 278 C84 292 108 290 122 296 C138 304 152 310 162 304Z",
      "#ff5a4a",
      "#b51f4c",
      [4, -7],
    ) +
    `<path d="M78 250 C58 244 50 268 66 282 C78 292 96 284 98 268Z" fill="#fff" ${st}/>`,
  armFront:
    cel(
      "M320 276 C350 262 368 262 384 250 C406 240 420 262 406 278 C396 292 372 290 358 296 C342 304 328 310 318 304Z",
      "#ff5a4a",
      "#b51f4c",
      [4, -7],
    ) +
    `<path d="M402 250 C422 244 430 268 414 282 C402 292 384 284 382 268Z" fill="#fff" ${st}/>`,
  body: `<path d="M150 262 L112 220 L156 222 L122 164 L172 186 L160 112 L212 160 L236 78 L262 156 L318 100 L312 176 L366 152 L330 218 L372 222 L330 264Z" fill="url(#hair)" ${st}/>${cel(BALL, "#ff5a4a", "#b51f4c", [12, -18], '<path d="M170 372 C190 330 300 330 322 372 L322 400 L170 400Z" fill="#ffd9b8"/>')}<path d="M164 240 L190 206 L206 236 L232 196 L252 234 L284 200 L294 238 L324 226 L318 252 C280 232 210 232 164 256Z" fill="url(#hair)" ${st}/>${eye(212, 286, 0.86, 1)}${eye(298, 286, 0.8, -1)}${blush(166, 326)}${blush(326, 326)}${shout(258, 346, 0.72)}${glint("M160 250 Q170 224 190 214")}`,
}

const cloth = "#7a4ff0"
const thrower = {
  legBack:
    cel("M204 380 L228 380 L228 430 L204 430Z", "#fff", "#b9b4e6") +
    sneaker(212, 440, "#ffd23b"),
  legFront:
    cel("M254 380 L278 380 L278 430 L254 430Z", "#fff", "#b9b4e6") +
    sneaker(262, 440, "#ffd23b"),
  armBack:
    cel(
      "M192 268 C166 270 146 290 126 312 L150 334 C168 318 186 308 198 304Z",
      cloth,
      "#43259c",
      [3, -7],
    ) + `<circle cx="134" cy="328" r="16" fill="#ffe0cf" ${st}/>`,
  armFront:
    `<circle cx="378" cy="262" r="34" fill="#62e0ff" opacity=".35"/>` +
    cel(
      "M290 266 C320 262 338 250 352 236 L374 262 C352 288 322 302 296 306Z",
      cloth,
      "#43259c",
      [3, -7],
    ) +
    `<path d="M360 240 C372 226 392 232 394 246 C404 250 402 266 392 268 C388 280 370 280 366 268Z" fill="#ffe0cf" ${st}/><path d="M400 216 l5 14 l14 5 l-14 5 l-5 14 l-5 -14 l-14 -5 l14 -5Z" fill="#fff"/>`,
  body: `${cel("M196 268 C176 320 160 360 154 398 C200 412 282 412 328 398 C320 356 304 316 286 268Z", cloth, "#43259c", [10, -8], '<path d="M150 380 C200 396 284 396 332 380 L332 414 L150 414Z" fill="#ffc02e"/>')}<path d="M228 284 L240 302 L256 284 L250 326 L240 338 L230 326Z" fill="#ffc02e" ${st}/><path d="M176 190 L152 250 L172 244 L160 290 L190 270 L200 292 L284 292 L296 268 L322 288 L312 244 L334 246 L306 186Z" fill="#ff7ad1" ${st}/>${cel("M182 200 C182 160 300 160 302 204 C304 250 280 286 244 288 C206 286 182 250 182 200Z", "#ffe6d6", "#f0a79c", [8, -10])}${eye(218, 230, 0.68, 1, 18)}${eye(276, 230, 0.64, -1, 18)}${blush(196, 260)}${blush(292, 260)}<path d="M232 268 Q250 280 270 262" fill="none" ${st}/><path d="M264 266 l4 10 l5 -12Z" fill="#fff"/><path d="M172 206 L194 172 L206 206 L226 170 L240 206 L262 170 L274 206 L294 172 L314 210 C270 186 214 186 172 212Z" fill="#ff7ad1" ${st}/>${cel("M136 194 C180 166 306 162 350 188 C330 204 300 196 290 180 C284 120 312 92 352 74 C300 40 224 64 200 178 C184 200 156 206 136 194Z", "#3f6bff", "#23309c", [10, -8])}<path d="M196 172 C226 158 262 156 290 166 L290 184 C262 172 226 174 194 190Z" fill="#ffc02e" ${st}/><path d="M350 52 l7 16 l17 2 l-13 11 l4 17 l-15 -9 l-15 9 l4 -17 l-13 -11 l17 -2Z" fill="#fff27a" ${st}/><path d="M232 104 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4Z" fill="#fff"/>`,
}

const G = "#3fd98b"
const GD = "#14866b"
const bigArm = (f) => {
  const x = (v) => 240 + (v - 240) * f
  const p = (d) =>
    d.replace(
      /(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,
      (_, a, b) => `${x(+a)} ${b}`,
    )
  return (
    cel(
      p(
        "M340 176 C388 160 440 184 446 232 C448 262 420 280 388 270 C360 264 336 250 330 226Z",
      ),
      G,
      GD,
      [6, -12],
    ) +
    cel(
      p("M398 238 C390 200 388 170 394 140 L446 140 C456 176 456 216 444 246Z"),
      G,
      GD,
      [6, -8],
    ) +
    cel(
      p(
        "M382 96 C390 72 446 70 456 96 C464 124 456 150 420 152 C386 152 376 124 382 96Z",
      ),
      "#fff",
      "#b9b4e6",
      [6, -6],
    ) +
    `<path d="${p("M398 82 L398 108 M418 80 L418 108 M438 82 L438 108")}" ${st}/><path d="${p("M360 200 C380 186 408 190 420 206")}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`
  )
}
const bigLeg = (x) =>
  cel(
    `M${x - 28} 360 L${x + 28} 360 L${x + 24} 420 L${x - 24} 420Z`,
    "#5b4be0",
    "#2f238f",
    [6, -4],
  ) + sneaker(x - 2, 440, "#ff5c8a")
const strong = {
  legBack: bigLeg(200),
  legFront: bigLeg(280),
  armBack: bigArm(-1),
  armFront: bigArm(1),
  body: `${cel("M118 190 C160 160 320 160 362 190 C384 240 352 320 330 384 C280 396 200 396 150 384 C128 320 96 240 118 190Z", G, GD, [12, -14])}<path d="M152 232 C176 268 226 268 240 240 C254 268 304 268 330 232 M240 236 V372 M196 288 Q240 300 286 288 M190 322 Q240 334 290 322 M188 354 Q240 364 292 354" fill="none" ${st}/><path d="M150 218 Q166 194 204 198 M272 198 Q300 192 320 206" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/><path d="M146 356 C200 372 280 372 334 356 L330 390 C280 402 200 402 150 390Z" fill="#ff5c8a" ${st}/><path d="M222 362 h40 v32 h-40Z" fill="url(#gold)" ${st}/>`,
  head: `<path d="M150 118 L128 60 L178 82 L196 22 L230 66 L262 10 L286 68 L336 34 L324 90 L364 88 L330 134Z" fill="url(#mane)" ${st}/>${cel("M160 124 C158 74 322 74 322 126 C324 178 292 214 242 214 C190 214 162 176 160 124Z", G, GD, [10, -12])}<path d="M154 108 C200 90 284 90 328 108 L326 130 C284 112 200 112 156 132Z" fill="#ff3b5c" ${st}/><path d="M156 118 L108 104 L122 128 L92 144 L156 134Z" fill="#ff3b5c" ${st}/>${eye(206, 150, 0.62, 1, 22)}${eye(282, 150, 0.58, -1, 22)}${shout(246, 186, 0.62)}<path d="M172 172 l22 10 M176 184 l16 6" stroke="#ff3b5c" stroke-width="5"/>`,
}

const wing = (light, dark) =>
  cel(
    "M232 336 C200 300 150 262 84 250 C96 276 104 286 118 296 C96 298 82 296 70 292 C86 322 106 334 128 338 C112 346 102 348 92 348 C126 376 190 384 238 366Z",
    light,
    dark,
    [8, -12],
  ) +
  `<path d="M128 300 C160 306 190 320 210 336 M136 338 C164 338 186 342 206 350" fill="none" ${st}/>`
const bird = {
  wingFar: `<g transform="translate(20 -14)">${wing("#3f7fe8", "#26409c")}</g>`,
  wingNear: wing("#6fd0ff", "#3f6bff"),
  body: `<path d="M166 372 L74 338 L98 372 L62 392 L104 396 L84 424 L176 402Z" fill="url(#mane)" ${st}/><path d="M226 416 v20 h-16 M226 436 h16 M262 416 v20 h-16 M262 436 h16" fill="none" stroke="#ff9a1f" stroke-width="8" stroke-linecap="round"/>${cel("M148 372 C152 320 212 270 280 276 C332 282 356 318 350 356 C342 402 288 426 232 424 C184 422 146 406 148 372Z", "#4aa8ff", "#2f4fd0", [10, -14], '<path d="M180 410 C210 366 320 360 356 370 L340 440 L180 440Z" fill="#fff4e4"/>')}<path d="M262 288 L232 232 L268 252 L276 206 L300 248 L330 218 L326 282 C306 272 282 274 262 288Z" fill="url(#mane)" ${st}/>${cel("M340 322 L416 342 L344 354Z", "#ffc02e", "#d9791b", [2, -8])}${cel("M340 352 L396 360 L336 374Z", "#ff9a1f", "#c4501b", [2, -5])}${eye(268, 326, 0.68, 1, 20)}${eye(324, 322, 0.5, -1, 22)}${blush(248, 362)}`,
}

const D = "#23c9b4"
const DD = "#146a8f"
const dragonWing = (a, b) =>
  cel(
    "M296 214 C300 150 280 84 226 30 C218 70 196 92 160 104 C176 120 178 138 170 156 C142 146 120 152 92 172 C130 180 148 200 154 226 C200 200 252 204 306 232Z",
    a,
    b,
    [10, -12],
  ) +
  `<path d="M300 220 C284 140 262 80 228 36 M296 222 C252 164 210 122 164 106 M296 226 C240 188 160 166 96 172" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`
const claw = (x) =>
  cel(
    `M${x - 34} 328 C${x + 6} 316 ${x + 40} 336 ${x + 32} 372 C${x + 26} 392 ${x + 18} 398 ${x + 20} 412 L${x + 44} 424 L${x + 40} 434 L${x - 14} 434 C${x - 18} 400 ${x - 44} 372 ${x - 34} 328Z`,
    D,
    DD,
    [6, -10],
  ) +
  `<path d="M${x + 14} 432 l10 -12 l6 13Z M${x + 30} 432 l10 -10 l8 13Z M${x - 4} 432 l8 -12 l8 13Z" fill="#fff" ${st} stroke-width="4"/>`
const dragon = {
  wingFar: dragonWing("#ff9a5c", "#b03a78"),
  wingNear: dragonWing("#ffd06b", "#ff6f6f"),
  tail:
    cel(
      "M168 250 C110 262 76 236 70 190 C66 160 84 142 96 128 C84 122 62 126 46 140 C46 104 72 76 112 74 C140 96 140 132 118 156 C104 176 116 206 170 216 L190 320 C172 322 150 312 150 300Z",
      D,
      DD,
      [8, -10],
    ) +
    `<path d="M112 74 C84 60 44 66 30 104 L46 140 C62 126 84 122 96 128 L118 118Z" fill="url(#hair)" ${st}/>`,
  legBack: claw(215),
  legFront: claw(425),
  fire: `<path d="M150 214 C140 170 166 150 160 106 C194 128 198 150 204 172 C212 130 236 104 232 50 C274 88 276 128 278 162 C296 126 322 110 324 66 C360 104 360 140 352 172 C372 156 384 140 390 116 C414 150 410 190 402 218Z" fill="url(#hot)" stroke="#c4203f" stroke-width="6" stroke-linejoin="round"/><path d="M186 214 C182 190 196 176 198 160 C214 176 218 186 222 200 C230 170 246 150 250 122 C272 152 272 180 274 202 C290 176 304 160 310 136 C330 162 332 186 328 204 C344 196 354 186 360 172 C370 190 366 206 362 216Z" fill="#fff6b0"/>`,
  body: `${cel("M130 262 C150 180 250 156 340 170 C440 182 500 214 506 274 C506 338 440 368 330 370 C210 372 118 346 130 262Z", D, DD, [12, -18], '<path d="M150 330 C240 296 420 300 500 322 L500 390 L150 390Z" fill="#fff0c4"/><path d="M196 324 l-8 60 M250 314 l-6 70 M306 310 l-2 74 M362 310 l4 74 M418 312 l10 70" stroke="#e2a65c" stroke-width="6"/>')}<path d="M190 224 q12 14 26 0 M232 240 q12 14 26 0 M276 226 q12 14 26 0 M320 242 q12 14 26 0 M364 228 q12 14 26 0 M406 246 q12 14 26 0" fill="none" ${st} opacity=".6"/><path d="M168 226 Q196 192 260 188" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7"/>`,
  head: `<path d="M500 130 C470 92 474 48 500 14 C508 54 530 84 556 100Z M560 104 C556 62 580 28 620 12 C610 52 612 84 612 112Z" fill="url(#gold)" ${st}/><path d="M476 232 L430 236 L456 204 L410 190 L456 172 L424 136 L476 144 L472 96 L514 128 L534 78 L560 128 L520 250Z" fill="url(#mane)" ${st}/>${cel("M462 180 C466 112 560 92 612 124 C640 140 652 166 684 176 C700 190 696 222 672 232 C640 262 566 280 516 262 C478 250 460 220 462 180Z", D, DD, [10, -14], '<path d="M540 236 C600 226 660 214 700 200 L700 290 L520 290Z" fill="#fff0c4"/>')}${eye(540, 172, 0.98, 1, 20)}${eye(620, 168, 0.66, -1, 22)}<path d="M668 188 q8 -6 12 2" fill="none" ${st}/>${shout(620, 232, 0.86)}${blush(520, 226)}`,
}

export const tools = { cel, eye, blush, shout, glint, st, INK }
export const anime = {
  defs: DEFS,
  creatures: { hopper, thrower, strong, bird, dragon },
}
