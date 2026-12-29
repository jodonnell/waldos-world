import "./style.css"
import { test } from "./src/draw/test"

await test()
document.documentElement.dataset.started = "true"
