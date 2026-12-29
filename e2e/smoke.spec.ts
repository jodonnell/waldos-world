import { expect, test } from "@playwright/test"

test("the game starts without errors", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })

  await page.goto("/")

  // main.ts sets this once everything is loaded and shown.
  await expect(page.locator("html[data-started]")).toBeAttached()
  await expect(page.locator("canvas").first()).toBeVisible()
  expect(errors).toEqual([])
})
