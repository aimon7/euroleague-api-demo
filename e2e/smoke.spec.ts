import { test, expect  } from "@playwright/test"
import type {Page} from "@playwright/test";
import { mkdirSync } from "node:fs"

import {
  FIXTURE_CLUB_CODE,
  FIXTURE_CLUB_NAME,
  FIXTURE_PLAYER,
  FIXTURE_SHOT_COUNT_LABEL,
  mockEuroleagueApi,
} from "./fixtures/euroleague-api"

// Routes verified on every run. As routes ship, add them here. Every route runs
// against stubbed API responses: the live EuroLeague API rate-limits (429) under
// CI concurrency, and a third-party throttle must not fail our render check.
// `pnpm test:e2e:live` covers the real API separately.
const ROUTES: Array<{ path: string; name: string; ready: (page: Page) => Promise<unknown> }> = [
  {
    path: "/",
    name: "landing",
    ready: (page) => page.locator('a[href*="/team/"]').first().waitFor(),
  },
  {
    path: `/team/${FIXTURE_CLUB_CODE}`,
    name: "team",
    ready: async (page) => {
      await page.getByRole("heading", { name: FIXTURE_CLUB_NAME }).waitFor()
      await page.locator('a[href*="/player/"]').first().waitFor()
    },
  },
  {
    path: "/docs",
    name: "docs",
    ready: (page) => page.getByRole("heading", { name: /SDK docs/i }).waitFor(),
  },
  {
    path: `/player/${FIXTURE_PLAYER.code}`,
    name: "player",
    ready: async (page) => {
      await page.getByRole("heading", { name: FIXTURE_PLAYER.name }).waitFor()
      const comparison = page
        .getByRole("heading", { name: "API vs calculated" })
        .locator("..")
        .locator("..")
      await expect(comparison.getByText("From API", { exact: true })).toHaveCount(6)
      await expect(comparison.getByText("Calculated", { exact: true })).toHaveCount(6)
      await expect(page.getByText("Usage %", { exact: true })).toBeVisible()
      await expect(
        page.getByText("Games started", { exact: true }).locator("..").getByText("6", {
          exact: true,
        }),
      ).toBeVisible()
      await expect(
        page.getByText("Wins", { exact: true }).locator("..").getByText("4", { exact: true }),
      ).toBeVisible()
      await expect(
        page.getByText("Losses", { exact: true }).locator("..").getByText("2", { exact: true }),
      ).toBeVisible()
      // Charts are lazy chunks, and the shot chart additionally waits on the
      // per-game shot feeds. Waiting for both proves those bundles mount
      // without errors, and keeps the screenshot evidence complete.
      await page.locator(".recharts-surface").first().waitFor()
      await page.getByText(FIXTURE_SHOT_COUNT_LABEL).waitFor()
    },
  },
]

// Console noise that is not an app defect.
const IGNORE = [/React DevTools/i, /Download the React/i, /\[vite\]/i, /tanstack/i]

mkdirSync("e2e/screenshots", { recursive: true })

async function settlePage(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve())
        })
      }),
  )
}

for (const route of ROUTES) {
  test(`smoke: ${route.name} (${route.path})`, async ({ page }) => {
    const errors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error" && !IGNORE.some((re) => re.test(msg.text()))) {
        errors.push(msg.text())
      }
    })
    page.on("pageerror", (err) => errors.push(err.message))

    await mockEuroleagueApi(page)
    await page.goto(route.path, { waitUntil: "load" })
    await route.ready(page)
    await settlePage(page)
    await page.screenshot({ path: `e2e/screenshots/${route.name}.png`, fullPage: true })

    expect(errors, `console errors on ${route.path}:\n${errors.join("\n")}`).toEqual([])
  })
}
