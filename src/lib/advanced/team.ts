import type {BoxTotals} from "../mappers";
import * as f from "./formulas"
import {   REFERENCES } from "./types"
import type {AdvancedStat, StatFormat} from "./types";

type ApiRow = Record<string, unknown> | undefined
type ApiParser = (value: unknown) => number | null

function parseApiNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null
  if (typeof value !== "string") return null

  const normalized = value.trim().replace(/%$/, "").trim()
  if (normalized.length === 0) return null

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

function parseApiRatio(value: unknown): number | null {
  const parsed = parseApiNumber(value)
  return parsed == null ? null : typeof value === "string" && value.includes("%") ? parsed / 100 : parsed
}

function fromApi(
  api: ApiRow,
  key: string,
  parse: ApiParser = parseApiNumber,
): number | null {
  const value = api?.[key]
  return value == null ? null : parse(value)
}

function apiStat(
  api: ApiRow,
  key: string,
  apiKey: string,
  label: string,
  format: StatFormat,
  formula: string,
  reference: string,
  parse?: ApiParser,
): AdvancedStat {
  return {
    key,
    label,
    value: fromApi(api, apiKey, parse),
    format,
    source: "api",
    formula,
    reference,
  }
}

export interface TeamPacePair {
  team: BoxTotals
  opponent: BoxTotals
}

/** Mean pace for teams with meaningful accumulated playing time. */
export function leagueAveragePace(pairs: readonly TeamPacePair[]): number | null {
  const paces: number[] = []
  for (const { team, opponent } of pairs) {
    if (team.minutes > 0) paces.push(f.pace(team, opponent))
  }

  if (paces.length === 0) return null
  return paces.reduce((sum, value) => sum + value, 0) / paces.length
}

/** The API-only field set shared by team and opponent advanced payloads. */
export function teamAdvancedApiStats(api?: ApiRow): AdvancedStat[] {
  if (!api) return []

  return [
    apiStat(api, "efg", "effectiveFieldGoalPercentage", "Effective FG %", "percent", "(FGM + 0.5 × 3PM) / FGA", REFERENCES.bbrGlossary),
    apiStat(api, "ts", "trueShootingPercentage", "True Shooting %", "percent", "PTS / (2 × (FGA + 0.44 × FTA))", REFERENCES.bbrGlossary),
    apiStat(api, "oreb", "offensiveReboundsPercentage", "Offensive Reb %", "percent", "OREB%", REFERENCES.bbrRatings),
    apiStat(api, "ftr", "freeThrowsRate", "FT Rate", "ratio", "FTM / FGA", REFERENCES.bbrRatings, parseApiRatio),
    apiStat(api, "astto", "assistsToTurnoversRatio", "AST/TO", "ratio", "AST / TOV", REFERENCES.bbrGlossary),
    apiStat(api, "dreb", "defensiveReboundsPercentage", "Defensive Reb %", "percent", "DREB%", REFERENCES.bbrRatings),
    apiStat(api, "treb", "reboundsPercentage", "Total Reb %", "percent", "TRB%", REFERENCES.bbrRatings),
    apiStat(api, "ar", "assistsRatio", "Assists ratio", "percent", "Assists ratio", REFERENCES.bbrGlossary),
    apiStat(api, "tor", "turnoversRatio", "Turnovers ratio", "percent", "Turnovers ratio", REFERENCES.bbrGlossary),
    apiStat(api, "2pr", "twoPointRate", "2P rate", "ratio", "2PA / FGA", REFERENCES.bbrGlossary, parseApiRatio),
    apiStat(api, "3pr", "threePointRate", "3P rate", "ratio", "3PA / FGA", REFERENCES.bbrGlossary, parseApiRatio),
    apiStat(api, "pts2", "pointsFromTwoPointersPercentage", "Pts from 2P %", "percent", "Share of points from 2P", REFERENCES.bbrGlossary),
    apiStat(api, "pts3", "pointsFromThreePointersPercentage", "Pts from 3P %", "percent", "Share of points from 3P", REFERENCES.bbrGlossary),
    apiStat(api, "ptsft", "pointsFromFreeThrowsPercentage", "Pts from FT %", "percent", "Share of points from FT", REFERENCES.bbrGlossary),
  ]
}

/**
 * Tier-A advanced stats for a team. The EuroLeague API already returns several
 * of these in its `type: "advanced"` payload, so we prefer the API value (and
 * mark it `source: "api"`) and only compute the rest in-flight.
 */
export function teamAdvancedStats(team: BoxTotals, opp: BoxTotals, api?: ApiRow): AdvancedStat[] {
  const computed = (
    key: string,
    label: string,
    value: number,
    format: StatFormat,
    formula: string,
    reference: string,
  ): AdvancedStat => ({ key, label, value, format, source: "computed", formula, reference })

  const apiOrComputed = (
    key: string,
    apiKey: string,
    label: string,
    compute: () => number,
    format: StatFormat,
    formula: string,
    reference: string,
    parse?: ApiParser,
  ): AdvancedStat => {
    const apiValue = fromApi(api, apiKey, parse)
    return apiValue == null
      ? computed(key, label, compute(), format, formula, reference)
      : { key, label, value: apiValue, format, source: "api", formula, reference }
  }

  const apiOnly = (
    key: string,
    apiKey: string,
    label: string,
    format: StatFormat,
    formula: string,
    reference: string,
    parse?: ApiParser,
  ): AdvancedStat => apiStat(api, key, apiKey, label, format, formula, reference, parse)

  return [
    computed("pace", "Pace", f.pace(team, opp), "rating", "40 × Poss / (TmMP/5)", REFERENCES.bbrRatings),
    computed("ortg", "Offensive Rating", f.offensiveRating(team, opp), "rating", "100 × PTS / Poss", REFERENCES.bbrRatings),
    computed("drtg", "Defensive Rating", f.defensiveRating(team, opp), "rating", "100 × OppPTS / Poss", REFERENCES.bbrRatings),
    computed("net", "Net Rating", f.offensiveRating(team, opp) - f.defensiveRating(team, opp), "rating", "ORtg − DRtg", REFERENCES.bbrRatings),
    apiOrComputed("efg", "effectiveFieldGoalPercentage", "Effective FG %", () => f.effectiveFieldGoalPct(team), "percent", "(FGM + 0.5 × 3PM) / FGA", REFERENCES.bbrGlossary),
    apiOrComputed("ts", "trueShootingPercentage", "True Shooting %", () => f.trueShootingPct(team), "percent", "PTS / (2 × (FGA + 0.44 × FTA))", REFERENCES.bbrGlossary),
    computed("tov", "Turnover %", f.teamTurnoverPct(team, opp), "percent", "100 × TOV / Poss", REFERENCES.bbrRatings),
    apiOrComputed("oreb", "offensiveReboundsPercentage", "Offensive Reb %", () => f.teamOffensiveReboundPct(team, opp), "percent", "OREB / (OREB + OppDREB)", REFERENCES.bbrRatings),
    apiOrComputed("ftr", "freeThrowsRate", "FT Rate", () => f.teamFreeThrowRate(team), "ratio", "FTM / FGA", REFERENCES.bbrRatings, parseApiRatio),
    apiOrComputed("astto", "assistsToTurnoversRatio", "AST/TO", () => f.assistToTurnoverRatio(team), "ratio", "AST / TOV", REFERENCES.bbrGlossary),
    apiOnly("dreb", "defensiveReboundsPercentage", "Defensive Reb %", "percent", "DREB%", REFERENCES.bbrRatings),
    apiOnly("treb", "reboundsPercentage", "Total Reb %", "percent", "TRB%", REFERENCES.bbrRatings),
    apiOnly("ar", "assistsRatio", "Assists ratio", "percent", "Assists ratio", REFERENCES.bbrGlossary),
    apiOnly("tor", "turnoversRatio", "Turnovers ratio", "percent", "Turnovers ratio", REFERENCES.bbrGlossary),
    apiOnly("2pr", "twoPointRate", "2P rate", "ratio", "2PA / FGA", REFERENCES.bbrGlossary, parseApiRatio),
    apiOnly("3pr", "threePointRate", "3P rate", "ratio", "3PA / FGA", REFERENCES.bbrGlossary, parseApiRatio),
    apiOnly("pts2", "pointsFromTwoPointersPercentage", "Pts from 2P %", "percent", "Share of points from 2P", REFERENCES.bbrGlossary),
    apiOnly("pts3", "pointsFromThreePointersPercentage", "Pts from 3P %", "percent", "Share of points from 3P", REFERENCES.bbrGlossary),
    apiOnly("ptsft", "pointsFromFreeThrowsPercentage", "Pts from FT %", "percent", "Share of points from FT", REFERENCES.bbrGlossary),
  ]
}
