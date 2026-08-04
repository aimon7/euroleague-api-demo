/** Pinned SDK version from package.json — update on dep bump. */
export const SDK_VERSION = "1.2.1"

/** Date a manual bounded standings @live smoke check last passed (YYYY-MM-DD). */
export const LAST_STANDINGS_SMOKE_CHECK = "2026-07-31"

export const SUPPORTED_NODE = ">= 20"

export const KNOWN_UPSTREAM_CAVEATS = [
  "Unofficial public endpoints — no guaranteed contract.",
  "Live feeds (shots, play-by-play, boxscore) share rate limits on live.euroleague.net.",
  "Browser CORS may hide HTTP 429 as a network error — use retries with backoff.",
] as const
