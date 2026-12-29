import "./style.css"
import { createLooks } from "./src/draw/looks"
import { play } from "./src/session/play"
import { createSound } from "./src/sound/sound"

play(await createLooks(), createSound())
document.documentElement.dataset.started = "true"
