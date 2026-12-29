import "./style.css"
import { createNotebook } from "./src/draw/notebook"
import { play } from "./src/session/play"
import { createSound } from "./src/sound/sound"

play(await createNotebook(), createSound())
document.documentElement.dataset.started = "true"
