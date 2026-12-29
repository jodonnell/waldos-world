/* What Benji draws again and again. */
import { flat } from "../tigers/flat.mjs"

export const INK = "#3a1420"
export const SKIN = "#e9a58c"
export const DARK = "#b8604f"
export const st = (wide = 5) =>
  `stroke="${INK}" stroke-width="${wide}" stroke-linejoin="round" stroke-linecap="round"`
export const range = (count) =>
  Array.from({ length: count }, (_, index) => index)

export const DEFS = `<defs>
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

export const eye = (x, y, r, a = 0, c = "#7a4fd0") =>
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
export const hat = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-13" y="-27" width="26" height="25" fill="#241018" ${st(3)}/><rect x="-13" y="-11" width="26" height="7" fill="#c42b2b"/><rect x="-22" y="-4" width="44" height="7" rx="3" fill="#241018" ${st(3)}/></g>`

/** One for each foot, to tell them apart by. */
export const SHOES = [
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
export const shoe = (color, sign) => {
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
export const hairs = (list) =>
  `<path d="${list.map(([x, y, a, b]) => `M${x} ${y} q${a * 0.7} ${b * 0.2} ${a} ${b}`).join(" ")}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`
export const { parts, defs } = flat.weird
export const ofTiger = (part, scale, x, y) =>
  `${defs}<g transform="scale(${scale}) translate(${-x} ${-y})">${parts[part]}</g>`
export const word = (text, size, fill, line) =>
  `<text text-anchor="middle" dominant-baseline="central" font-size="${size}" font-family="Impact, Haettenschweiler" font-style="italic" fill="${fill}" stroke="${line}" stroke-width="${size * 0.14}" stroke-linejoin="round" paint-order="stroke">${text}</text>`
