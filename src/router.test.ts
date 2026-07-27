import { describe, expect, it } from "vitest"
import { EuroleagueApiError, EuroleagueNetworkError } from "euroleague-api"

import { shouldRetryQuery } from "./router"

describe("shouldRetryQuery", () => {
  it("does not repeat an SDK retry cycle for API errors", () => {
    const error = new EuroleagueApiError(
      "Rate limited",
      429,
      "https://api-live.euroleague.net",
      "",
      1_000,
    )

    expect(shouldRetryQuery(0, error)).toBe(false)
  })

  it("does not repeat an SDK retry cycle for network errors", () => {
    const error = new EuroleagueNetworkError(
      "Request failed",
      "https://api-live.euroleague.net",
    )

    expect(shouldRetryQuery(0, error)).toBe(false)
  })

  it("retains one retry for failures outside the SDK", () => {
    const error = new Error("Unexpected failure")

    expect(shouldRetryQuery(0, error)).toBe(true)
    expect(shouldRetryQuery(1, error)).toBe(false)
  })
})
