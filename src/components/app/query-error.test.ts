import { describe, expect, it } from "vitest"
import { EuroleagueApiError } from "euroleague-api"

import { describeError } from "./query-error"

describe("describeError", () => {
  it("explains a rate limit with the server-requested delay", () => {
    const error = new EuroleagueApiError(
      "Rate limited",
      429,
      "https://api-live.euroleague.net",
      "",
      1_250,
    )

    expect(describeError(error)).toBe(
      "The EuroLeague API is rate limiting requests. Try again in about 2 seconds.",
    )
  })

  it("uses a general wait instruction when Retry-After is unavailable", () => {
    const error = new EuroleagueApiError(
      "Rate limited",
      429,
      "https://api-live.euroleague.net",
      "",
    )

    expect(describeError(error)).toBe(
      "The EuroLeague API is rate limiting requests. Please wait a moment before retrying.",
    )
  })
})
