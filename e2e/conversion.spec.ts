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
