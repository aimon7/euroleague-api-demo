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
      await page.getByRole("tab", { name: "Stats" }).click()
      const fourFactors = page
        .getByRole("heading", { name: "Four Factors matchup" })
        .locator("..")
        .locator("..")
      await fourFactors.locator(".recharts-surface").waitFor()
      await expect(
        fourFactors.getByText(
          "Opponent values are calculated from season totals."
        )
      ).toBeVisible()
      const factorTable = fourFactors.getByRole("table", {
        name: "Team and opponent Four Factors percentages",
      })
      await expect(
        factorTable.getByRole("row", {
          name: "eFG% 55.0% 50.8% From API",
        })
      ).toHaveCount(1)
      await expect(
        factorTable.getByRole("row", {
          name: "TOV% 15.3% 18.1% Calculated",
        })
      ).toHaveCount(1)
      const opponentShooting = page
        .getByRole("heading", { name: "Opponent shooting profile" })
        .locator("..")
        .locator("..")
      await expect(opponentShooting.getByText("From API", { exact: true })).toHaveCount(8)
      await expect(opponentShooting.getByText("49.8%", { exact: true })).toBeVisible()
      await expect(opponentShooting.getByText("0.270", { exact: true })).toBeVisible()
      await expect(opponentShooting.getByText("0.580", { exact: true })).toBeVisible()
      const opponentPossession = page
        .getByRole("heading", { name: "Opponent possession profile" })
        .locator("..")
        .locator("..")
      await expect(opponentPossession.getByText("From API", { exact: true })).toHaveCount(6)
      await expect(opponentPossession.getByText("1.210", { exact: true })).toBeVisible()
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
      const scoringProfile = page.locator("#scoring-profile")
      await expect(scoringProfile.getByText("From API", { exact: true })).toHaveCount(3)
      await expect(scoringProfile.getByText("50.8%", { exact: true })).toBeVisible()
      await expect(scoringProfile.getByText("63.7%", { exact: true })).toBeVisible()
      await expect(scoringProfile.getByText("22.0%", { exact: true })).toBeVisible()
      await scoringProfile.locator(".recharts-surface").waitFor()
      const firstShotSelectionSegment = scoringProfile
        .getByRole("img", { name: /2-point attempts 63\.7%/ })
        .locator("span")
        .first()
      await expect(firstShotSelectionSegment).not.toHaveCSS(
        "background-color",
        "rgba(0, 0, 0, 0)",
      )
      // Charts are lazy chunks, and the shot chart additionally waits on the
      // per-game shot feeds. Waiting for both proves those bundles mount
      // without errors, and keeps the screenshot evidence complete.
      await page.locator("#efficiency-trend .recharts-surface").waitFor()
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

test("team stats stay available without an opponent advanced row", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.route(/\/statistics\/teams\/opponentsAdvanced/i, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" })
  )

  await page.goto(`/team/${FIXTURE_CLUB_CODE}?panel=stats`, { waitUntil: "load" })

  await expect(page.getByText("Pace", { exact: true })).toBeVisible()
  await expect(
    page.getByText("Opponent advanced stats are unavailable for this club this season.")
  ).toHaveCount(2)
})
