/** Pinned SDK version from package.json — update on dep bump. */
export const SDK_VERSION = "1.2.1"

/** Last date bounded @live e2e passed against the real API (YYYY-MM-DD). */
export const LAST_LIVE_VERIFICATION = "2026-07-31"

export const SUPPORTED_NODE = ">= 20"

export const KNOWN_UPSTREAM_CAVEATS = [
  "Unofficial public endpoints — no guaranteed contract.",
  "Live feeds (shots, play-by-play, boxscore) share rate limits on live.euroleague.net.",
  "Browser CORS may hide HTTP 429 as a network error — use retries with backoff.",
] as const
