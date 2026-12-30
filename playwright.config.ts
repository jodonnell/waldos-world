import { defineConfig } from "@playwright/test"
import { createHash } from "node:crypto"

/**
 * Each copy of the game (each worktree) has a port of its own, so that its
 * tests never reach the server of another, which has other code.
 */
const ownPort = () => {
  const hash = createHash("sha256")
    .update(import.meta.dirname)
    .digest()
  return 5200 + (hash.readUInt16BE(0) % 700)
}
const port = Number(process.env.E2E_PORT ?? ownPort())
const url = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  // Without a graphics card, as at GitHub, the game takes long to load.
  expect: { timeout: 20_000 },
  use: { baseURL: url },
  webServer: {
    // The built game, as that is what players get. It fails if the port is taken.
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  },
})
