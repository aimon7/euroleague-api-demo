import { defineConfig, devices } from "@playwright/test"

// Headless browser verification for every route. Runs against the dev server for
// fast iteration; the deploy step additionally verifies the built dist with the
// Pages base path. This is our stand-in for an interactive DevTools session:
// it asserts a clean console and captures a screenshot as evidence per route.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Specs stub the EuroLeague API (see e2e/fixtures), but the `@live` tests call
  // it directly (CORS) and it rate-limits aggressively (429 with a multi-minute
  // retry-after) under concurrent load. Cap workers so a run stays under the
  // burst limit, and retry on CI to absorb transient network blips.
  retries: process.env.CI ? 2 : 0,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      VITE_DISABLE_DEVTOOLS: "true",
    },
  },
})
