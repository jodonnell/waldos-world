/* What Dash has you shoot with: a cannon full of light. */
import { tools } from "./anime.mjs"

const { cel, glint, st, INK } = tools
const spark = (x, y, s, c = "#fff") =>
  `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" fill="${c}"/>`
const spikes = (many, far, near, turn = 0) =>
  `M${Array.from({ length: many * 2 }, (_, i) => {
    const r = i % 2 ? near : far * (i % 4 ? 0.78 : 1)
    const a = (i / many) * Math.PI + turn
    return `${(120 + Math.cos(a) * r).toFixed(1)} ${(120 + Math.sin(a) * r).toFixed(1)}`
  }).join("L")}Z`
const handle = (light, dark) =>
  cel("M88 100 L138 100 L124 170 L74 164Z", light, dark, [6, -6]) +
  `<path d="M138 112 C168 112 164 142 134 138" fill="none" ${st} stroke-width="9"/>`

export const animeGuns = {
  gun: `<path d="M70 62 L20 22 L112 40Z" fill="url(#hot)" ${st}/>${handle("#ff5c8a", "#a3246c")}${cel("M34 60 L196 42 L236 58 L236 108 L150 118 L34 104Z", "#fff", "#a99bdc", [-4, -16])}${cel("M226 48 L300 52 L338 30 L352 36 L352 126 L338 132 L300 110 L226 114Z", "#3f6bff", "#23309c", [-4, -18])}<path d="M340 36 V126" stroke="url(#gold)" stroke-width="13"/><rect x="82" y="64" width="124" height="28" rx="14" fill="#53e0ff" ${st}/><path d="M98 78 H190" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-dasharray="20 15"/><path d="M196 40 L222 6 L262 14 L240 50Z" fill="url(#gold)" ${st}/><path d="M246 64 H306" stroke="#53e0ff" stroke-width="9" stroke-linecap="round"/>${glint("M50 72 L70 69")}`,
  soaker: `${handle("#ffd23b", "#d9791b")}${cel("M70 48 C70 4 212 0 214 46Z", "#aef3ff", "#4bc8ff", [-6, -8], '<path d="M60 34 q20 -12 40 0 t40 0 t40 0 t40 0 V60 H60Z" fill="#2a8fff"/>')}${cel("M34 58 L232 48 L248 62 L248 104 L150 116 L34 104Z", "#4bc8ff", "#3b4fe0", [-4, -16])}${cel("M242 62 L320 66 L346 52 L346 114 L320 100 L242 102Z", "#ff5c8a", "#a3246c", [-4, -12])}<path d="M66 78 H206" stroke="#fff" stroke-width="10" stroke-linecap="round"/>${glint("M92 34 q8 -14 24 -18")}`,
  bullet: `<path d="M6 60 L150 34 L120 50 L250 14 C330 0 354 36 354 60 C354 84 330 120 250 106 L120 72 L150 88Z" fill="#53e0ff" opacity=".45"/><path d="M50 60 L190 42 L170 52 L262 28 C320 18 340 42 340 60 C340 78 320 102 262 92 L170 70 L190 80Z" fill="#3f8dff" stroke="#23309c" stroke-width="6" stroke-linejoin="round"/><path d="M130 60 L262 42 C306 36 322 48 322 60 C322 72 306 84 262 78Z" fill="#b8f6ff"/><ellipse cx="286" cy="60" rx="26" ry="13" fill="#fff"/><ellipse cx="236" cy="60" rx="12" ry="50" fill="none" stroke="#fff27a" stroke-width="8"/>${spark(70, 24, 16)}${spark(140, 104, 14, "#fff27a")}`,
  drop: `<path d="M8 66 C80 30 120 74 180 40 C230 8 320 4 346 56 C340 112 250 122 190 92 C130 68 80 100 8 66Z" fill="#4bc8ff" stroke="#23309c" stroke-width="6" stroke-linejoin="round"/><path d="M90 62 C140 78 160 60 196 50 C240 28 300 24 326 54 C290 44 250 50 214 66 C170 84 130 78 90 62Z" fill="#d8fbff"/><circle cx="300" cy="62" r="12" fill="#fff"/><circle cx="104" cy="28" r="11" fill="#aef3ff" ${st}/><circle cx="60" cy="98" r="8" fill="#aef3ff" ${st}/>`,
  boom: `<path d="${spikes(12, 116, 62)}" fill="#ff3b5c" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${spikes(11, 88, 48, 0.4)}" fill="#ffc02e"/><path d="${spikes(9, 60, 32, 0.2)}" fill="#fff"/>${spark(38, 40, 26)}${spark(204, 50, 20, "#53e0ff")}${spark(190, 206, 24, "#fff27a")}`,
  // A piece of the dragon's fire.
  puff: `<path d="M120 10 C142 34 160 34 188 24 C184 54 196 70 226 84 C204 104 206 126 224 152 C192 152 180 168 178 200 C152 190 136 200 118 230 C104 200 88 192 58 202 C60 172 46 156 16 150 C36 126 36 108 18 82 C48 76 60 60 58 28 C84 40 102 36 120 10Z" fill="#ff3b3a" stroke="#a3123c" stroke-width="8" stroke-linejoin="round"/><path d="M122 46 C142 66 156 64 172 62 C170 84 178 94 194 102 C178 118 180 130 186 146 C164 148 154 160 150 180 C134 174 124 180 114 196 C104 178 92 172 74 174 C74 156 64 146 48 140 C60 122 60 110 52 94 C72 90 80 80 82 60 C98 66 112 62 122 46Z" fill="#ff9a1f"/><path d="M120 78 C134 94 146 94 158 96 C152 112 158 124 158 136 C140 136 132 146 122 160 C112 144 98 142 84 142 C90 126 86 114 82 100 C98 100 110 94 120 78Z" fill="#fff27a"/><circle cx="118" cy="118" r="17" fill="#fff"/>`,
}
