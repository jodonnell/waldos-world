/* The world as Dash draws it: like the sky and the trees behind a hero. */
import { tools } from "./anime.mjs"

const { cel, eye, blush, shout, glint, st, INK } = tools
const twinkle = (x, y, s, c = "#fff") =>
  `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" fill="${c}"/>`
/** Bumps all along the edge of an ellipse. */
const puffy = (x, y, rx, ry, many, bump, turn = 0) => {
  const at = (i) => {
    const t = (i / many) * Math.PI * 2 + turn
    return `${(x + Math.cos(t) * rx).toFixed(1)} ${(y + Math.sin(t) * ry).toFixed(1)}`
  }
  return `M${at(0)} ${Array.from({ length: many }, (_, i) => `A${bump} ${bump} 0 0 1 ${at(i + 1)}`).join(" ")}Z`
}
const STAR =
  "M120 24 L146 88 L214 94 L162 138 L178 206 L120 168 L62 206 L78 138 L26 94 L94 88Z"

const tree = (light, base, shade, turn) => {
  const crowns = [
    [210, 190, 130, 88],
    [430, 196, 128, 86],
    [320, 122, 160, 100],
  ]
  const trunk =
    "M268 442 C292 410 296 360 290 312 C276 286 246 268 226 236 L250 226 C270 250 288 262 302 268 L306 200 L338 200 L342 262 C362 252 380 236 394 214 L418 226 C400 262 370 284 354 312 C350 360 354 410 386 442 C360 436 346 434 332 446 C316 434 296 434 268 442Z"
  return (
    cel(trunk, "#b9683f", "#6e2f4a", [-12, 0]) +
    crowns
      .map(([x, y, rx, ry], i) => {
        const inside = Array.from({ length: 9 }, (_, k) => {
          const a = k * 2.4 + turn + i
          const r = 0.28 + (k % 3) * 0.2
          return `<path d="${puffy(x - 20 + Math.cos(a) * rx * r, y - 22 + Math.sin(a) * ry * r, 26, 15, 6, 12, a)}" fill="${light}" opacity=".9"/>`
        }).join("")
        return cel(
          puffy(x, y, rx, ry, 13, 38, turn + i),
          base,
          shade,
          [-16, -26],
          inside,
        )
      })
      .join("") +
    [
      [150, 130],
      [470, 120],
      [300, 60],
    ]
      .map(([x, y]) => twinkle(x, y, 20))
      .join("") +
    Array.from(
      { length: 9 },
      (_, i) =>
        `<path d="M${120 + i * 50} ${270 + ((i * 53) % 130)} q12 -14 22 0 q-10 12 -22 0Z" fill="${i % 2 ? light : base}" stroke="${INK}" stroke-width="3"/>`,
    ).join("")
  )
}
const bird = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${cel("M-70 -26 C-40 -40 -16 -20 0 0 C16 -24 40 -44 74 -34 C50 -20 38 0 22 14 C8 26 -10 24 -20 12 C-34 0 -48 -14 -70 -26Z", "#fff", "#9db4ff", [3, -7])}<path d="M18 12 L42 14 L22 22Z" fill="#ff9a1f" ${st}/></g>`

export const animeWorld = {
  birds: bird(96, 96, 1) + bird(172, 168, 0.62),
  spiral: `<circle cx="120" cy="120" r="96" fill="#5b2bd6" ${st}/>${Array.from({ length: 8 }, (_, i) => `<path d="M120 120 C${170} 90 200 120 206 160 C176 140 150 140 120 120Z" fill="${i % 2 ? "#ff5cc8" : "#53e0ff"}" transform="rotate(${i * 45} 120 120)"/>`).join("")}<circle cx="120" cy="120" r="17" fill="#fff"/>${twinkle(60, 62, 24)}${twinkle(190, 74, 16)}`,
  star: `${cel(STAR, "#ffe14f", "#ff9a1f", [-7, -10])}${eye(98, 122, 0.42, 1, -4)}${eye(144, 122, 0.42, -1, -4)}${blush(74, 146)}${blush(168, 146)}<path d="M108 148 q13 18 26 0Z" fill="#7d1436" ${st}/>${twinkle(200, 44, 22)}`,
  rocket: `<path d="M96 178 C84 206 108 214 120 236 C132 214 156 206 144 178Z" fill="url(#hot)" transform="rotate(180 120 206)"/><path d="M76 130 L42 184 L80 176Z M164 130 L198 184 L160 176Z" fill="#ff3b5c" ${st}/>${cel("M120 8 C166 44 176 116 156 182 L84 182 C64 116 74 44 120 8Z", "#fff", "#a9b4ff", [-10, -4])}<path d="M120 8 C142 26 154 48 160 70 L80 70 C86 48 98 26 120 8Z" fill="#ff3b5c" ${st}/><circle cx="120" cy="108" r="25" fill="url(#mane)" ${st}/>${glint("M106 102 q5 -9 13 -11")}<path d="M82 158 h76" ${st}/>`,
  fish: `${cel("M178 120 C196 92 212 82 232 74 C222 104 222 136 232 168 C210 158 194 148 178 124Z", "#ff9a1f", "#d9445c", [-5, -6])}<path d="M92 72 L120 32 L150 76Z" fill="#ff5c8a" ${st}/>${cel("M12 122 C40 66 130 50 188 118 C134 186 44 180 12 122Z", "#ffb23a", "#e8506a", [-6, -14])}<path d="M112 92 q14 26 0 56 M136 92 q14 26 0 52" fill="none" ${st}/>${eye(66, 112, 0.6, -1, 4)}${blush(76, 146)}<circle cx="16" cy="70" r="9" fill="#d8fbff" ${st}/><circle cx="34" cy="42" r="6" fill="#d8fbff" ${st}/>`,
  box: `${cel("M28 92 L128 116 L128 222 L28 190Z", "#ffb84d", "#d9791b", [0, -14])}${cel("M128 116 L214 84 L214 186 L128 222Z", "#c4603a", "#8f2f4a", [0, -14])}<path d="M28 92 L112 62 L214 84 L128 116Z" fill="#3a1550" ${st}/><path d="M60 88 L10 20 M94 76 L78 4 M134 74 L150 2 M170 86 L228 22" stroke="#fff27a" stroke-width="12" opacity=".8"/>${twinkle(116, 50, 30)}${twinkle(170, 40, 14, "#ff7ad1")}<path d="M28 92 L6 62 L92 38 L112 62Z M214 84 L236 56 L150 38 L112 62Z" fill="#ffd28a" ${st}/><path d="M58 142 l34 9 M58 160 l34 9" ${st}/>`,
  bolt: `<path d="M150 6 L44 130 L102 134 L74 236 L198 94 L136 92Z" fill="#53e0ff" opacity=".45" stroke="#53e0ff" stroke-width="20" stroke-linejoin="round"/>${cel("M150 6 L44 130 L102 134 L74 236 L198 94 L136 92Z", "#fff27a", "#ffb02e", [-7, -5])}${twinkle(46, 60, 22)}${twinkle(200, 172, 18)}`,
  skull: `${cel("M120 22 C186 22 218 70 206 122 C202 144 188 154 176 160 L174 204 C140 220 98 220 66 204 L64 160 C50 154 38 144 34 122 C22 70 54 22 120 22Z", "#fff", "#a99bdc", [-8, -12])}<path d="M52 100 C62 78 96 84 104 108 C102 142 64 142 54 128Z M188 100 C178 78 144 84 136 108 C138 142 176 142 186 128Z" fill="${INK}"/><circle cx="82" cy="112" r="10" fill="#ff3b5c"/><circle cx="158" cy="112" r="10" fill="#ff3b5c"/><path d="M120 132 l-10 20 h20Z" fill="${INK}"/><path d="M92 176 v30 M112 180 v32 M130 180 v32 M150 176 v30 M70 174 Q120 186 170 174" fill="none" ${st}/><path d="M150 26 l-10 20 l14 10 l-10 18" fill="none" ${st}/>${twinkle(202, 34, 20)}`,
  saucer: `<path d="M84 140 L40 236 H200 L156 140Z" fill="#fff27a" opacity=".55"/>${cel("M72 98 C72 24 168 24 168 98Z", "#aef3ff", "#4bc8ff", [-6, -6])}${glint("M90 78 q4 -20 20 -26")}${cel("M8 116 C40 78 200 78 232 116 C200 158 40 158 8 116Z", "#ff7ad1", "#8a35c9", [0, -14])}${[44, 82, 120, 158, 196].map((x, i) => `<circle cx="${x}" cy="${118 + [0, 9, 12, 9, 0][i]}" r="9" fill="#fff27a" ${st} stroke-width="4"/>`).join("")}`,
  house: `${cel("M44 108 H196 V226 H44Z", "#fff4e4", "#d8b4d8", [-14, 0])}<path d="M154 40 h24 v44 h-24Z" fill="#ff5c8a" ${st}/>${cel("M12 116 C54 90 90 58 120 18 C150 58 186 90 228 116 C196 130 44 130 12 116Z", "#ff5c8a", "#a3246c", [-6, -14])}<path d="M98 226 V176 C98 150 142 150 142 176 V226Z" fill="#7a4ff0" ${st}/><circle cx="132" cy="196" r="4" fill="#ffd23b"/><path d="M56 140 h30 v32 h-30Z M154 140 h30 v32 h-30Z" fill="#fff27a" ${st}/><path d="M71 140 v32 M56 156 h30 M169 140 v32 M154 156 h30" ${st} stroke-width="4"/><path d="M36 226 q8 -26 20 0 q8 -20 18 0Z M168 226 q8 -20 18 0 q10 -26 20 0Z" fill="#3fd98b" ${st}/>`,
  flower: `<path d="M120 226 C126 190 112 170 120 130" fill="none" stroke="${INK}" stroke-width="16"/><path d="M120 226 C126 190 112 170 120 130" fill="none" stroke="#2fc07a" stroke-width="8"/>${cel("M122 204 C150 160 186 166 202 170 C190 202 160 220 122 208Z", "#3fd98b", "#14866b", [-3, -7])}${[0, 1, 2, 3, 4].map((i) => `<g transform="rotate(${i * 72} 120 82)">${cel("M120 78 C92 62 90 22 110 14 L120 22 L130 14 C150 22 148 62 120 78Z", "#ffb3dc", "#ff5c9c", [0, -10])}</g>`).join("")}<circle cx="120" cy="82" r="17" fill="#ffe14f" ${st}/><path d="M34 60 q10 -14 22 0 q-10 12 -22 0Z M196 118 q10 -14 22 0 q-10 12 -22 0Z M52 156 q10 -14 22 0 q-10 12 -22 0Z" fill="#ffb3dc" ${st} stroke-width="3"/>`,
  mountains: `<circle cx="184" cy="72" r="34" fill="#ff7a5c"/>${cel("M112 226 L176 100 L236 226Z", "#7f8cff", "#4a3fb8", [-22, 6])}${cel("M4 226 L88 34 L172 226Z", "#8fb0ff", "#4a3fb8", [-32, 6])}<path d="M88 34 L56 108 L74 98 L86 118 L100 96 L120 108Z" fill="#fff" ${st}/><path d="M176 100 L156 140 L170 134 L180 146 L196 140Z" fill="#fff" ${st}/><path d="M4 226 C40 196 70 214 96 208 C140 196 170 216 236 212 V226Z" fill="#ffd9ec" opacity=".85"/>`,
  somebody: `<path d="M100 176 L92 226 M140 176 L150 226" stroke="${INK}" stroke-width="20" stroke-linecap="round"/><path d="M150 128 C176 116 184 92 190 70" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M150 128 C176 116 184 92 190 70" fill="none" stroke="#ffe6d6" stroke-width="12" stroke-linecap="round"/>${cel("M86 118 H154 L166 186 H74Z", "#3f6bff", "#23309c", [-7, -4])}<path d="M92 120 L120 146 L148 120Z" fill="#fff" ${st}/><path d="M112 140 h16 l-8 26Z" fill="#ff3b5c" ${st}/>${cel("M66 70 C66 24 174 24 174 72 C174 116 148 130 120 130 C92 130 66 116 66 70Z", "#ffe6d6", "#f0a79c", [-5, -7])}${eye(98, 88, 0.46, 1, -2)}${eye(142, 88, 0.46, -1, -2)}<path d="M110 114 q10 9 20 0" fill="none" ${st}/><path d="M58 82 L52 40 L72 44 L74 12 L98 28 L118 2 L132 26 L160 10 L162 38 L188 42 L180 84 L164 52 L148 70 L132 48 L112 70 L98 50 L78 72 L70 56Z" fill="#3b2a80" ${st}/>`,
  cactus: `${cel("M68 170 C36 168 30 142 34 110 C36 96 56 96 56 112 C56 136 62 142 80 142Z", "#3fd98b", "#14866b", [-5, -5])}${cel("M168 146 C198 146 204 118 202 88 C200 74 180 74 180 90 C180 112 176 118 158 120Z", "#3fd98b", "#14866b", [-5, -5])}${cel("M76 226 V76 C76 14 164 14 164 76 V226Z", "#3fd98b", "#14866b", [-16, -6])}${eye(102, 98, 0.42, 1, 6)}${eye(140, 98, 0.42, -1, 6)}${blush(92, 126)}${blush(152, 126)}<path d="M112 126 q8 8 16 0 M94 164 l8 8 M138 158 l8 8 M112 192 l8 8 M146 200 l6 6" fill="none" ${st}/><path d="M120 34 C96 30 96 4 112 8 C116 -4 130 0 130 8 C148 6 142 32 120 34Z" fill="#ff5c9c" ${st}/>`,
  snail: `${cel("M14 214 C4 170 30 140 58 150 C78 158 72 186 92 192 H214 C230 200 234 218 226 226 H26Z", "#ffe08a", "#e2965c", [-4, -7])}<path d="M28 150 L16 112 M52 148 L60 108" ${st}/><circle cx="15" cy="108" r="8" fill="#ff5c8a" ${st}/><circle cx="61" cy="104" r="8" fill="#ff5c8a" ${st}/>${cel("M150 60 C212 60 226 116 214 158 C202 206 104 212 86 158 C72 108 96 60 150 60Z", "#b48aff", "#5b2bd6", [-9, -12])}<path d="M150 136 C138 122 166 108 178 130 C188 162 144 180 122 156 C100 122 136 84 176 92" fill="none" ${st} stroke-width="9"/>${eye(42, 176, 0.36, -1, -4)}<path d="M26 200 q10 6 18 -1" fill="none" ${st}/>${blush(60, 196)}`,
  grass: `<path d="M30 228 C40 170 22 130 6 106 C44 126 58 160 64 196 C64 130 58 80 78 24 C96 80 90 140 96 190 C102 150 116 96 158 66 C136 110 134 150 134 190 C146 160 172 132 226 124 C192 150 178 190 178 228Z" fill="#14866b" ${st}/><path d="M36 226 C46 180 36 150 24 128 C52 154 62 190 68 226 C74 160 70 100 78 60 C86 120 82 170 92 226 C104 170 116 120 136 94 C122 140 118 190 126 226 C140 190 160 156 196 142 C170 170 158 200 154 226Z" fill="#5ff0a0"/>${twinkle(150, 40, 14)}`,
  cloud: `${cel("M60 190 C14 190 8 138 48 126 C34 84 88 58 116 82 C130 22 222 16 240 74 C284 52 324 92 306 126 C350 134 346 190 302 190Z", "#fff", "#a9c4ff", [-10, -20], '<path d="M100 128 q22 -26 50 -8 M196 104 q26 -22 48 4 M214 150 q26 -14 44 4" fill="none" stroke="#cfe0ff" stroke-width="9" stroke-linecap="round"/>')}${twinkle(300, 50, 20)}`,
  sun: `${Array.from({ length: 12 }, (_, i) => `<path d="M164 90 L180 ${i % 2 ? 34 : 8} L196 90Z" fill="${i % 2 ? "#ff5c8a" : "#ff9a1f"}" ${st} transform="rotate(${i * 30} 180 180)"/>`).join("")}${cel("M180 80 A100 100 0 1 1 179.9 80Z", "#ffe14f", "#ff9a1f", [-10, -14])}${eye(144, 172, 0.72, 1, 16)}${eye(216, 172, 0.72, -1, 16)}${blush(110, 212)}${blush(250, 212)}${shout(180, 222, 0.7)}${glint("M100 146 q12 -30 36 -42")}`,
  rock: `${cel("M4 20 L40 8 H322 L356 22 L332 70 L262 78 L220 112 L150 84 L62 76Z", "#9d94e0", "#4d3f8f", [-8, -26])}<path d="M4 20 L40 8 H322 L356 22 L300 32 L240 24 L170 36 L96 26 L44 34Z" fill="#e4deff" ${st}/><path d="M120 50 l18 16 l-8 14 M250 46 l-14 18" fill="none" ${st}/>`,
  ball: `<path d="M232 60 C196 74 176 58 142 54 C96 48 44 72 30 122 C24 176 74 214 126 200 C166 190 182 164 226 178 C206 156 206 148 218 134 C200 138 192 130 196 118 C204 96 218 84 232 60Z" fill="url(#hot)" transform="matrix(-1 0 0 1 240 0)" stroke="#c4203f" stroke-width="7" stroke-linejoin="round"/><circle cx="136" cy="128" r="46" fill="#fff6b0"/>${eye(124, 122, 0.42, 1, 20)}${eye(162, 122, 0.4, -1, 20)}`,
  spiky: `<path d="${Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 66 : 114
    const t = (i / 24) * Math.PI * 2
    return `${i ? "L" : "M"}${(120 + Math.cos(t) * r).toFixed(1)} ${(120 + Math.sin(t) * r).toFixed(1)}`
  }).join(
    " ",
  )}Z" fill="#8a35c9" ${st}/>${cel("M120 56 A64 64 0 1 1 119.9 56Z", "#b48aff", "#5b2bd6", [-8, -10])}${eye(98, 118, 0.46, 1, 20)}${eye(144, 118, 0.46, -1, 20)}<path d="M100 152 l10 -8 l10 8 l10 -8 l10 8" fill="none" ${st}/>`,
  fire: `<path d="M32 228 C6 180 40 150 40 100 C64 120 72 138 78 158 C80 100 112 66 112 14 C156 56 158 104 156 142 C172 128 178 108 178 90 C216 130 230 180 204 228Z" fill="url(#hot)" stroke="#c4203f" stroke-width="7" stroke-linejoin="round"/><path d="M70 228 C50 196 78 180 86 160 C94 176 98 184 102 192 C104 156 122 140 124 112 C150 142 146 172 148 188 C158 180 162 172 164 164 C184 192 182 212 172 228Z" fill="#fff6b0"/>${eye(102, 200, 0.4, 1, 20)}${eye(144, 200, 0.4, -1, 20)}`,
  tree0: tree("#a5f5a0", "#48cf86", "#167a78", 0.2),
  tree1: tree("#ffe3f2", "#ff9fce", "#c4488f", 0.9),
  tree2: tree("#fff3a0", "#ffb84d", "#d9504a", 1.7),
}
