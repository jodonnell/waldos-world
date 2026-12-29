import { defineConfig } from "vitest/config"
import { execSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath, URL } from "node:url"
import type { Plugin } from "vite"
import { keepVoice } from "./src/voice/keep"

/** Keeps every game that is played on this computer in `plays/`, to tune the game by. */
const keepPlays: Plugin = {
  name: "keep-plays",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/plays", (request, response) => {
      let body = ""
      request.on("data", (part) => (body += part))
      request.on("end", () => {
        const recording = JSON.parse(body)
        // It is only the same game again with the same rules.
        const rules = execSync("git describe --always --dirty")
          .toString()
          .trim()
        mkdirSync("plays", { recursive: true })
        writeFileSync(
          `plays/${Number(recording.id)}.json`,
          JSON.stringify({ rules, ...recording }),
        )
        response.end()
      })
    })
  },
}

export default defineConfig({
  base: "./",
  plugins: [keepPlays, keepVoice],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    globals: true,
    // Some play the whole game, which takes longer on the computers of GitHub.
    testTimeout: 20_000,
  },
})
