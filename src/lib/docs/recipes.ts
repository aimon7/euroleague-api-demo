import type { ResourceName } from "./types"

export type SdkRecipe = {
  id: string
  title: string
  summary: string
  returns: string
  requestCost: string
  runtime: string
  commonFailure: string
  resource: ResourceName
  method: string
  code: string
}

export const SDK_RECIPES: SdkRecipe[] = [
  {
    id: "standings",
    title: "Current standings table",
    summary:
      "Fetch the basic standings for a round and render a sortable table.",
    returns:
      "Array of standing rows (team, wins, losses, points, etc.) as camelCase records.",
    requestCost: "1 request",
    runtime: "Node and browser",
    commonFailure:
      "Invalid round for the season — use schedule.getSeason to find the latest played round.",
    resource: "standings",
    method: "getRound",
    code: `import { EuroleagueClient } from "euroleague-api"

const client = new EuroleagueClient({ competition: "euroleague" })

const table = await client.standings.getRound({
  season: 2025,
  round: 20,
  type: "basicstandings",
})

console.log(table[0])`,
  },
  {
    id: "roster",
    title: "Club roster",
    summary:
      "List every player and staff member registered to a club for a season.",
    returns: "Roster rows with person codes, roles, and jersey numbers.",
    requestCost: "1 request",
    runtime: "Node and browser",
    commonFailure:
      "Wrong clubCode for the competition — use clubs.list to discover codes.",
    resource: "clubs",
    method: "getRoster",
    code: `import { EuroleagueClient } from "euroleague-api"

const client = new EuroleagueClient({ competition: "euroleague" })

const roster = await client.clubs.getRoster({
  season: 2025,
  clubCode: "OLY",
})

console.log(roster.filter((m) => m.typeName === "Player").length)`,
  },
  {
    id: "player-stats",
    title: "Player season stats",
    summary: "Per-game traditional stats for every player in a season.",
    returns: "~300 player stat rows (limit 400 by default).",
    requestCost: "1 request",
    runtime: "Node and browser",
    commonFailure:
      "Schema drift when upstream adds fields — SDK validates by default and throws EuroleagueSchemaError.",
    resource: "players",
    method: "getStats",
    code: `import { EuroleagueClient } from "euroleague-api"

const client = new EuroleagueClient({ competition: "euroleague" })

const stats = await client.players.getStats({
  season: 2025,
  type: "traditional",
  mode: "PerGame",
})

console.log(stats.find((r) => String(r.player).includes("Nunn"))?.points)`,
  },
  {
    id: "game-boxscore",
    title: "Single-game box score and play-by-play",
    summary: "Load one game's box score and event timeline by gameCode.",
    returns: "Boxscore object plus play-by-play event array.",
    requestCost: "2 requests (boxscore + playByPlay)",
    runtime: "Node and browser; live-feed host is rate-limited",
    commonFailure:
      "HTTP 429 on live feeds — enable retries and respect liveFeedIntervalMs.",
    resource: "boxscore",
    method: "getGame",
    code: `import { EuroleagueClient } from "euroleague-api"

const client = new EuroleagueClient({
  competition: "euroleague",
  retries: 2,
  liveFeedIntervalMs: 250,
})

const gameCode = 1
const season = 2025

const box = await client.boxscore.getGame({ season, gameCode })
const events = await client.playByPlay.getGame({ season, gameCode })

console.log(box, events.length)`,
  },
  {
    id: "round-shots",
    title: "Safe round aggregation (shots)",
    summary: "Fan out per-game shot feeds for an entire round with SDK pacing.",
    returns: "Concatenated shot events for every game in the round.",
    requestCost:
      "~N games in the round (paced ~250ms apart on live.euroleague.net)",
    runtime:
      "Node recommended for large rounds; browser works for small samples",
    commonFailure:
      "Rate limit (429) when disabling liveFeedIntervalMs or running many parallel clients.",
    resource: "shots",
    method: "getRound",
    code: `import { EuroleagueClient } from "euroleague-api"

const client = new EuroleagueClient({
  competition: "euroleague",
  retries: 2,
  liveFeedIntervalMs: 250,
})

// Start with a single round — not a full season.
const shots = await client.shots.getRound({
  season: 2025,
  round: 1,
  validate: false, // optional: skip per-row Zod for large payloads
})

console.log(shots.length)`,
  },
]
