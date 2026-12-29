/* What Benji has you shoot with. It is alive, and it isn't happy about it. */
import { tools } from "./weird.mjs"

const { eye, tube, hand, teeth, hairs, st, DARK, LINE } = tools

export const weirdGuns = {
  // A fish that spits eyes. Its tail is a hand.
  gun: `<g transform="translate(48 78)">${hand(0, 0, -96, 0.72)}</g>${tube("M112 112 C112 138 100 150 98 166", 26)}<path d="M132 14 C150 -4 214 0 230 36 L140 42Z" fill="url(#gum)" ${st}/><path d="M36 78 C80 28 180 16 262 34 L352 14 C340 40 326 62 300 76 C326 92 342 116 350 142 L256 126 C170 140 80 126 36 78Z" fill="url(#green)" ${st}/><path d="M352 14 C340 40 326 62 300 76 C326 92 342 116 350 142 C318 126 280 112 262 80 C284 48 318 32 352 14Z" fill="#5a1226" ${st}/><g transform="rotate(-24 310 40)">${teeth(272, 36, 74, 19, 6)}</g><g transform="rotate(24 310 116)">${teeth(272, 118, 74, 18, 6, false)}</g>${eye(206, 62, 29, 0.2, "#d8a02c")}<path d="M172 34 L232 24" stroke="${LINE}" stroke-width="11" stroke-linecap="round"/><path d="M96 66 q12 12 0 26 M120 60 q14 16 0 40 M146 58 q14 20 0 46" fill="none" stroke="#4c7040" stroke-width="5" stroke-linecap="round"/>`,
  // It has a cold.
  soaker: `${tube("M112 108 C112 138 100 150 98 166", 26)}<path d="M28 60 C60 20 150 10 220 22 C290 26 350 40 350 84 C348 122 306 136 284 118 C262 140 226 132 214 112 C150 122 60 126 28 60Z" fill="url(#flesh)" ${st}/><ellipse cx="320" cy="98" rx="20" ry="15" fill="#5a1226" ${st}/><ellipse cx="256" cy="110" rx="17" ry="12" fill="#5a1226" ${st}/>${hairs(
    [
      [312, 104, -4, 18],
      [322, 106, 2, 20],
      [330, 102, 8, 16],
      [252, 114, -4, 16],
      [262, 114, 4, 18],
    ],
  )}<path d="M330 104 C346 122 336 146 344 162" fill="none" stroke="#7fe8ff" stroke-width="13" stroke-linecap="round"/><circle cx="196" cy="42" r="10" fill="#d8435e"/><circle cx="194" cy="39" r="4" fill="#fff8e2"/><path d="M286 118 C292 104 288 92 276 88" fill="none" stroke="${DARK}" stroke-width="5" stroke-linecap="round"/>${eye(90, 58, 22, 0.3, "#3f86b0")}`,
  bullet: `${tube("M10 74 C50 34 74 96 116 62 C150 34 176 84 240 60", 15, "#ff9aa2", "#c4586e")}<path d="M60 62 q-6 -28 -30 -34 M140 58 q-4 -30 -24 -42 M168 64 q-10 24 -34 34" fill="none" stroke="#d23b3b" stroke-width="7" stroke-linecap="round"/>${eye(292, 60, 50, 0, "#3f86b0")}<path d="M238 40 C262 -8 330 -6 344 32" fill="none" stroke="${LINE}" stroke-width="9" stroke-linecap="round"/>`,
  drop: `<path d="M8 60 C90 40 180 44 236 18 C300 -8 352 24 350 62 C348 102 296 122 240 100 C180 78 90 76 8 60Z" fill="url(#gas)" stroke="#2436b0" stroke-width="6"/><path d="M8 60 C90 40 180 44 236 18 C300 -8 352 24 350 62 C348 102 296 122 240 100 C180 78 90 76 8 60Z" fill="#7fe8ff" opacity=".5"/>${eye(272, 50, 19, 0.2)}${eye(318, 56, 16, 0.5, "#d8a02c")}<path d="M274 88 q18 -12 36 -2" fill="none" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>`,
  boom: `<path d="${Array.from({ length: 14 }, (_, i) => {
    const at = (a, r) =>
      `${(120 + Math.cos(a) * r).toFixed(1)} ${(120 + Math.sin(a) * r).toFixed(1)}`
    const a = (i / 14) * Math.PI * 2
    const far = [112, 84, 104, 92][i % 4]
    return `${i ? "L" : "M"}${at(a, 60)} Q${at(a + 0.1, far)} ${at(a + 0.2, far)} Q${at(a + 0.34, far)} ${at(a + 0.34, 60)}`
  }).join(
    " ",
  )}Z" fill="#e2452c" ${st}/><circle cx="120" cy="120" r="54" fill="#5a1226" ${st}/>${Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 120 120)">${teeth(110, 66, 20, 22, 2)}</g>`).join("")}${eye(36, 60, 15, 1)}${eye(206, 70, 18, 2, "#3f86b0")}${eye(180, 206, 14, 4, "#d8a02c")}`,
  // A piece of the dragon's fire. It is as scared as you are.
  puff: `<path d="M120 8 C140 40 150 20 176 22 C172 52 190 58 222 74 C196 96 214 118 228 142 C196 146 190 160 196 198 C162 184 150 200 126 232 C108 204 92 186 56 206 C62 170 48 156 12 152 C34 128 34 106 14 80 C46 78 58 66 52 30 C80 44 100 40 120 8Z" fill="#e2452c" ${st}/><path d="M120 52 C136 74 152 60 168 66 C164 88 176 98 192 108 C174 124 180 138 182 152 C160 152 152 166 146 182 C130 172 118 180 106 194 C98 176 84 170 66 170 C72 152 60 142 48 132 C62 118 60 104 54 90 C74 90 84 80 86 62 C100 70 112 66 120 52Z" fill="#f6a02c"/>${eye(94, 100, 21, 0.4)}${eye(146, 100, 18, 2.4, "#3f86b0")}<path d="M88 138 C96 124 144 124 152 138 C156 170 134 178 120 178 C104 178 84 170 88 138Z" fill="#5a1226" ${st}/>${teeth(98, 133, 44, 11, 5)}`,
}
