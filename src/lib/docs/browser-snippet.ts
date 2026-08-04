/** Copy-paste browserFetch helper for recipe snippets — mirrors src/lib/euroleague.ts. */
export const BROWSER_FETCH_FN = `function browserFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers)
  headers.delete("accept") // avoid poisoned CORS cache on Accept: application/json
  return globalThis.fetch(input, { ...init, headers })
}`

export const BROWSER_CLIENT_SNIPPET = `${BROWSER_FETCH_FN}

const client = new EuroleagueClient({
  competition: "euroleague",
  fetch: browserFetch,
  retry: { retries: 2 },
})`

export const BROWSER_LIVE_FEED_CLIENT_SNIPPET = `${BROWSER_FETCH_FN}

const client = new EuroleagueClient({
  competition: "euroleague",
  fetch: browserFetch,
  retry: { retries: 2 },
  liveFeedIntervalMs: 250,
})`
