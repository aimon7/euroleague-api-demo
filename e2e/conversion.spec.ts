import { test, expect } from "@playwright/test"

import { mockEuroleagueApi } from "./fixtures/euroleague-api"

test("conversion: landing exposes SDK CTAs", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/", { waitUntil: "load" })

  await expect(page.getByText("SDK example app")).toBeVisible()
  await expect(page.getByRole("link", { name: "Docs & recipes" })).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Open playground" })
  ).toBeVisible()
})

test("conversion: docs guide shows recipes and compatibility", async ({
  page,
}) => {
  await mockEuroleagueApi(page)
  await page.goto("/docs", { waitUntil: "load" })

  await expect(
    page.getByRole("heading", { name: "Task recipes" })
  ).toBeVisible()
  await expect(page.getByText("Compatibility")).toBeVisible()
  await expect(page.getByText("Last standings smoke")).toBeVisible()
  await expect(page.getByRole("button", { name: "Copy" }).first()).toBeVisible()
})

test("conversion: mobile docs link visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockEuroleagueApi(page)
  await page.goto("/", { waitUntil: "load" })

  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Docs" })
  ).toBeVisible()
})

test("conversion: mobile home link has tappable target without overlap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await mockEuroleagueApi(page)
  await page.goto("/", { waitUntil: "load" })

  const home = page.getByRole("link", { name: "EuroLeague API Demo" })
  await expect(home).toBeVisible()

  const homeBox = await home.boundingBox()
  expect(homeBox).not.toBeNull()
  expect(homeBox!.width).toBeGreaterThan(48)
  expect(homeBox!.height).toBeGreaterThanOrEqual(32)

  const seasonControl = page.getByRole("combobox", { name: "Season" })
  await expect(seasonControl).toBeVisible()
  const seasonBox = await seasonControl.boundingBox()
  expect(seasonBox).not.toBeNull()
  expect(seasonBox!.y).toBeGreaterThanOrEqual(homeBox!.y + homeBox!.height - 4)
})

test("conversion: playground shows star CTA after run", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/docs?tab=playground&resource=standings&method=getRound", {
    waitUntil: "load",
  })

  await page.getByRole("button", { name: "Run" }).click()
  await expect(page.getByText(/Star euroleague-api on GitHub/i)).toBeVisible({
    timeout: 15_000,
  })
})

test("conversion: playground clears star CTA after failed run", async ({
  page,
}) => {
  await mockEuroleagueApi(page)
  await page.goto("/docs?tab=playground&resource=standings&method=getRound", {
    waitUntil: "load",
  })

  await page.getByRole("button", { name: "Run" }).click()
  await expect(page.getByText(/Star euroleague-api on GitHub/i)).toBeVisible({
    timeout: 15_000,
  })

  await page.route("**/*standings*", (route) => route.abort())
  await page.getByRole("button", { name: "Run" }).click()
  await expect(page.getByText("Couldn't load data")).toBeVisible({
    timeout: 15_000,
  })
  await expect(
    page.getByText(/Star euroleague-api on GitHub/i)
  ).not.toBeVisible()
})

test("conversion: playground clears star CTA when season changes", async ({
  page,
}) => {
  await mockEuroleagueApi(page)
  await page.goto(
    "/docs?tab=playground&resource=standings&method=getRound&competition=euroleague&season=2025",
    { waitUntil: "load" }
  )

  await page.getByRole("button", { name: "Run" }).click()
  await expect(page.getByText(/Star euroleague-api on GitHub/i)).toBeVisible({
    timeout: 15_000,
  })

  await page.getByRole("combobox", { name: "Season" }).click()
  await page.getByRole("option", { name: "2024-25" }).click()

  await expect(
    page.getByText(/Star euroleague-api on GitHub/i)
  ).not.toBeVisible()
})

test("conversion: playground clears star CTA when competition changes", async ({
  page,
}) => {
  await mockEuroleagueApi(page)
  await page.goto(
    "/docs?tab=playground&resource=standings&method=getRound&competition=euroleague&season=2025",
    { waitUntil: "load" }
  )

  await page.getByRole("button", { name: "Run" }).click()
  await expect(page.getByText(/Star euroleague-api on GitHub/i)).toBeVisible({
    timeout: 15_000,
  })

  await page.getByRole("combobox", { name: "Competition" }).click()
  await page.getByRole("option", { name: "EuroCup" }).click()

  await expect(
    page.getByText(/Star euroleague-api on GitHub/i)
  ).not.toBeVisible()
})

test("conversion: docs quick start includes browserFetch", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/docs", { waitUntil: "load" })

  const quickStart = page.getByRole("region", { name: "Quick start" })

  await expect(quickStart).toBeVisible()
  await expect(quickStart.getByText("function browserFetch(")).toBeVisible()
  await expect(quickStart.getByText("client.players.getStats")).toBeVisible()
})

test("conversion: page meta description present", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/docs", { waitUntil: "load" })

  const description = await page
    .locator('meta[name="description"]')
    .getAttribute("content")
  expect(description).toMatch(/euroleague-api/i)
})

test("conversion: team page links to playground", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/team/OLY", { waitUntil: "load" })

  await expect(page.getByText("SDK example page.")).toBeVisible()
  await expect(
    page.getByRole("link", { name: /clubs\.getRoster/i })
  ).toBeVisible()
})

test("conversion: team page og:url includes club code", async ({ page }) => {
  await mockEuroleagueApi(page)
  await page.goto("/team/OLY", { waitUntil: "load" })

  const ogUrl = await page
    .locator('meta[property="og:url"]')
    .getAttribute("content")
  expect(ogUrl).toMatch(/\/team\/OLY$/)
})
