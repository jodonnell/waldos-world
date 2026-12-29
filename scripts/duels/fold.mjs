/*
 * What there is in the fight on the folded sheet, besides what is on the sheets of war.mjs
 * and page.mjs: what is yelled, Waldo's stapler, and the desk that is under the paper.
 */
import { DEFS, INK, range, st, word } from "./benji.mjs"

const HURTS = "#e0202b"
const NIGHT = "#1b1f3b"
const PURPLE = "#8a3fc0"

const defs = `${DEFS}<defs>
<linearGradient id="wood" x2="0" y2="1"><stop stop-color="#c4915a"/><stop offset="1" stop-color="#8f5f33"/></linearGradient>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .11" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .24  0 0 0 0 .12  0 0 0 0 .04  2.4 0 0 0 -.92"/><feComposite in2="SourceGraphic" operator="in" result="n"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="n"/></feMerge></filter>
<linearGradient id="steel" x2="0" y2="1"><stop stop-color="#f7fbff"/><stop offset=".45" stop-color="#aab6c4"/><stop offset="1" stop-color="#5f6b7c"/></linearGradient>
<linearGradient id="grip" x2="0" y2="1"><stop stop-color="#b978ea"/><stop offset=".5" stop-color="${PURPLE}"/><stop offset="1" stop-color="#5d2390"/></linearGradient>
</defs>`

const things = {
  beamYell: [
    [-330, -70, 660, 170],
    `<g transform="rotate(-4)">${word("SUPER", 62, "#5fd0ff", NIGHT).replace("<text", '<text x="-190" y="-14"')}${word("EYE BEAM!!!", 84, "#ffe14a", HURTS).replace("<text", '<text x="86" y="18"')}</g>`,
  ],
  tummyYell: [
    [-330, -64, 660, 130],
    word("TUMMY CANNON!!!", 82, "#ff5fa8", NIGHT),
  ],
  kick: [
    [-120, -56, 240, 114],
    `<g transform="rotate(-8)">${word("KICK!", 76, "#5fd0ff", NIGHT)}</g>`,
  ],
  ultra: [
    [-190, -120, 380, 240],
    `<g transform="rotate(-9)"><g transform="translate(0 -52)">${word("ULTRA MEGA", 58, "#5fd0ff", NIGHT)}</g><g transform="translate(6 32)">${word("BEAM!!!!", 96, "#ffe14a", HURTS)}</g></g>`,
  ],
  fwap: [
    [-190, -88, 380, 180],
    `<g transform="rotate(-6)">${word("FWAP!", 130, "#fffdf4", INK)}</g>`,
  ],
  chunk: [
    [-220, -66, 440, 134],
    `<g transform="rotate(-7)">${word("KA-CHUNK!", 82, "#e6c6ff", "#4a1a70")}</g>`,
  ],
  tada: [
    [-190, -80, 380, 160],
    `<g transform="rotate(-8)">${word("TA-DAA!", 98, "#ffe14a", NIGHT)}</g>`,
  ],
  strain: [[-190, -60, 380, 120], word("nnnnNNNG!", 72, "#fffdf4", INK)],
  what: [[-230, -90, 460, 180], word("?!?!?!", 140, "#ffe14a", HURTS)],
  // Its mouth is at 0, and it is open. The handle turns around the other end.
  staplerTop: [
    [-34, -96, 352, 112],
    `<path d="M-16 -4 L-20 -40 C-18 -58 -4 -66 20 -68 L236 -84 C282 -86 306 -62 306 -34 L304 -6 L270 6 Z" fill="url(#grip)" ${st(8)}/><path d="M2 -52 L230 -68" fill="none" stroke="#e9c9ff" stroke-width="9" stroke-linecap="round" opacity=".8"/><path d="M-10 -4 L262 6 L262 -8 L-12 -20Z" fill="url(#steel)" ${st(5)}/>`,
  ],
  // He would never have it the wrong way round.
  staplerName: [
    [-90, -30, 180, 60],
    `<text text-anchor="middle" dominant-baseline="central" font-family="Chalkboard SE, Comic Sans MS" font-weight="bold" font-size="42" fill="#fffdf4">WALDO</text>`,
  ],
  staplerLow: [
    [-34, -14, 352, 54],
    `<path d="M-22 4 L302 -4 L306 24 C306 32 300 34 292 34 L-14 34 C-24 34 -28 24 -22 4Z" fill="url(#grip)" ${st(8)}/><path d="M-10 4 H54 V12 H-10Z" fill="url(#steel)" ${st(4)}/>`,
  ],
  staple: [
    [-12, -26, 24, 52],
    `<path d="M-1 -19 H4 V19 H-1" fill="none" stroke="#3a1420" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="M-1 -19 H4 V19 H-1" fill="none" stroke="#c9d4df" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M3 -15 V14" stroke="#fff" stroke-width="2"/>`,
  ],
  desk: [
    [-320, 0, 640, 600],
    `<rect x="-320" width="640" height="600" fill="url(#wood)" filter="url(#grain)"/>${range(
      4,
    )
      .map(
        (i) =>
          `<path d="M-320 ${150 * i + 2} H320" stroke="#4d2c12" stroke-width="5" opacity=".75"/><path d="M-320 ${150 * i + 6} H320" stroke="#e6b97f" stroke-width="2" opacity=".5"/>`,
      )
      .join("")}`,
    1,
  ],
}

export const fold = {
  defs,
  pieces: Object.fromEntries(
    Object.entries(things).map(([name, [box, svg, ratio = 1.8]]) => [
      name,
      [box, svg, ratio],
    ]),
  ),
}
