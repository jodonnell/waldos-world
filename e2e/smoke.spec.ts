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

test("the menu pauses the game, and quits to the title", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("html[data-started]")).toBeAttached()
  await page.keyboard.press("Enter")
  await page.getByText("Quit").click()
  await expect(page.getByText("Keep going")).toBeHidden()
  await page.getByText("Play").click()
  await expect(page.getByText("Play")).toBeHidden()
})
