import { test, expect } from "@playwright/test"

// Theme toggling is a pure client concern. The live EuroLeague API is called
// directly from the browser and intermittently returns CORS/429 failures in CI;
// those network errors are environmental noise, not theme defects, so ignore
// them here (consistent with the CORS filter in standings.spec.ts).
const IGNORE = [
  /React DevTools/i,
  /Download the React/i,
  /\[vite\]/i,
  /tanstack/i,
  /CORS policy/i,
  /Failed to load resource/i,
  /net::ERR_FAILED/i,
  /api-live\.euroleague\.net/i,
]

test.describe("theme toggle", () => {
  test("defaults to dark, switches themes, and persists", async ({ page }) => {
    const errors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error" && !IGNORE.some((re) => re.test(msg.text()))) {
        errors.push(msg.text())
      }
    })
    page.on("pageerror", (err) => errors.push(err.message))

    await page.goto("/", { waitUntil: "networkidle" })

    await expect(page.locator("html")).toHaveClass(/dark/)
    await expect(page.locator("html")).not.toHaveClass(/light/)

    await page.getByRole("button", { name: "Change to light mode" }).click()
    await expect(page.locator("html")).toHaveClass(/light/)
    await expect(page.locator("html")).not.toHaveClass(/dark/)
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem("theme")))
      .toBe("light")

    await page.getByRole("button", { name: "Change to dark mode" }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem("theme")))
      .toBe("dark")

    await page.reload({ waitUntil: "networkidle" })
    await expect(page.locator("html")).toHaveClass(/dark/)

    expect(errors, `console errors during theme toggle:\n${errors.join("\n")}`).toEqual([])
  })
})
