import "./style.css"
import { createBoxView } from "./src/draw/boxes"
import { play } from "./src/session/play"
import { createSound } from "./src/sound/sound"

play(await createBoxView(), createSound())
document.documentElement.dataset.started = "true"
