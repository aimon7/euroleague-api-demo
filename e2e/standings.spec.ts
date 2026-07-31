import { test, expect } from "@playwright/test"

import {
  FIXTURE_CLUB_COUNT,
  FIXTURE_PLAYER_NAMES,
  mockEuroleagueApi,
} from "./fixtures/euroleague-api"

test("standings: resolves the latest round and fills the table", async ({ page }) => {
  const errors: string[] = []
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text())
  })
  page.on("pageerror", (err) => errors.push(err.message))

  await mockEuroleagueApi(page)
  await page.goto("/?competition=euroleague&season=2025&tab=standings", {
    waitUntil: "networkidle",
  })

  await expect(page.getByRole("tab", { name: "Standings" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
  await expect(page.getByRole("columnheader", { name: "#" })).toBeVisible()
  await expect(page.getByRole("columnheader", { name: "Team" })).toBeVisible()
  await expect(page.getByRole("table")).toBeVisible()
  await expect(page.getByText("Resource not found")).not.toBeVisible()
  await expect(page.getByText(/Not found standings/)).not.toBeVisible()

  await expect(page.locator("tbody tr")).toHaveCount(FIXTURE_CLUB_COUNT)

  expect(errors).toEqual([])
})

// Excluded from `pnpm test:e2e` (and therefore from the deploy gate): a
// EuroLeague API outage or rate-limit must not block shipping unrelated code.
// Run it on demand with `pnpm test:e2e:live`.
test("standings: 2025-26 season loads from the live API", { tag: "@live" }, async ({
  page,
}) => {
  await page.goto("/?competition=euroleague&season=2025&tab=standings", {
    waitUntil: "networkidle",
  })

  await expect(page.getByRole("table")).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText("Resource not found")).not.toBeVisible()
  await expect(page.getByText(/Not found standings/)).not.toBeVisible()

  const rows = page.locator("tbody tr")
  await expect(rows.first()).toBeVisible()
  expect(await rows.count()).toBeGreaterThan(10)
})

test("standings: shows skeleton rows while loading", async ({ page }) => {
  // Hold the standings-gating requests open so the table stays in its loading
  // branch for the whole test. Standings is `enabled: round > 0`, and `round`
  // stays 0 until `/rounds` resolves, so hanging `/rounds` keeps the static
  // header + skeleton mounted. Registered after the fixtures so it takes
  // precedence for these two endpoints while the rest still resolve.
  await mockEuroleagueApi(page)
  await page.route(/\/rounds(\/|$)/, async () => {
    await new Promise(() => {}) // never resolve; Playwright aborts on teardown
  })

  await page.goto("/?competition=euroleague&season=2025&tab=standings")

  await expect(page.getByRole("columnheader", { name: "Team" })).toBeVisible()
  await expect(page.locator("tbody [data-slot=skeleton]").first()).toBeVisible({
    timeout: 5_000,
  })
})

test("landing tab: updates URL when switching tabs", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/?competition=euroleague&season=2025")

  await page.getByRole("tab", { name: "Standings" }).click()
  await expect(page).toHaveURL(/tab=standings/)

  await page.getByRole("tab", { name: "Clubs" }).click()
  await expect(page).not.toHaveURL(/tab=/)
})

test("team panel: deep link opens stats panel", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/team/OLY?competition=euroleague&season=2025&panel=stats")

  await expect(page.getByRole("tab", { name: "Stats" })).toHaveAttribute(
    "aria-selected",
    "true",
  )
})

test("team roster: deep link sorts players by name", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/team/OLY?competition=euroleague&season=2025&rosterSort=name")

  await expect(page.getByRole("group", { name: "Sort players by" })).toBeVisible()

  const names = await page
    .locator('section:has(h2:text("Players")) a .truncate.text-sm.font-medium')
    .allTextContents()

  expect(names).toEqual([...FIXTURE_PLAYER_NAMES].sort((a, b) => a.localeCompare(b)))
})

test("team roster: sort control updates URL", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/team/OLY?competition=euroleague&season=2025")

  const sortGroup = page.getByRole("group", { name: "Sort players by" })
  await expect(sortGroup).toBeVisible()

  await sortGroup.getByRole("button", { name: "Name" }).click()
  await expect(page).toHaveURL(/rosterSort=name/)

  await sortGroup.getByRole("button", { name: "Position" }).click()
  await expect(page).not.toHaveURL(/rosterSort=/)
})

test("team route: does not carry landing tab in URL", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/?competition=euroleague&season=2025&tab=standings")

  await expect(page.getByRole("tab", { name: "Standings" })).toHaveAttribute(
    "aria-selected",
    "true",
  )

  const teamLink = page
    .getByRole("tabpanel", { name: "Standings" })
    .getByRole("link")
    .first()
  await expect(teamLink).toBeVisible()
  await teamLink.click()

  await expect(page).toHaveURL(/\/team\//)
  await expect(page).not.toHaveURL(/tab=/)
})
