import { useMemo } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import type {
  Club,
  ClubRosterMember,
  Competition,
  PeoplePhaseType,
  PersonProfile,
  PersonRegistration,
  PersonStats,
  PlayerStat,
  Round,
  Standing,
  StandingsType,
  TeamStat,
  PlayerStatsType,
  TeamStatsType,
  PlayerStatsMode,
  TeamStatsMode,
  ShotEvent,
} from "euroleague-api"
import { EuroleagueApiError, EuroleagueNetworkError, EuroleagueParseError } from "euroleague-api"

import { getClient, getLiveFeedClient, seasonLabel } from "./euroleague"
import { keys } from "./keys"
import { num } from "./mappers"
import {
  buildTeamSeasonArc,
  scheduledGameInvolvesClub,
  scheduledGameWasPlayed,
} from "./team-season-arc"
import type { TeamSeasonArcPoint } from "./team-season-arc"

export interface SeasonOption {
  year: number
  label: string
}

const DAY = 1000 * 60 * 60 * 24

/** Available seasons for the competition, newest first, for the season picker. */
export function useSeasons(competition: Competition) {
  return useQuery({
    queryKey: keys.seasons(competition),
    queryFn: () => getClient(competition).seasons.list(),
    staleTime: DAY,
    select: (seasons): SeasonOption[] => {
      const years = seasons
        .map((s) => s.year ?? Number.parseInt(s.code.replace(/\D/g, ""), 10))
        .filter((year): year is number => Number.isFinite(year))
      return [...new Set(years)]
        .sort((a, b) => b - a)
        .map((year) => ({ year, label: seasonLabel(year) }))
    },
  })
}

/** All clubs registered for the season. */
export function useClubs(competition: Competition, season: number) {
  return useQuery({
    queryKey: keys.clubs(competition, season),
    queryFn: (): Promise<Club[]> => getClient(competition).clubs.list({ season }),
    staleTime: DAY,
  })
}

/** Rounds for the season; used to resolve the latest round with results. */
export function useRounds(competition: Competition, season: number) {
  return useQuery({
    queryKey: keys.rounds(competition, season),
    queryFn: (): Promise<Round[]> => getClient(competition).rounds.list({ season }),
    staleTime: DAY,
  })
}

export function useClub(competition: Competition, season: number, clubCode: string) {
  return useQuery({
    queryKey: keys.club(competition, season, clubCode),
    queryFn: (): Promise<Club> => getClient(competition).clubs.get({ season, clubCode }),
    staleTime: DAY,
    enabled: clubCode.length > 0,
  })
}

export function useRoster(competition: Competition, season: number, clubCode: string) {
  return useQuery({
    queryKey: keys.roster(competition, season, clubCode),
    queryFn: (): Promise<ClubRosterMember[]> =>
      getClient(competition).clubs.getRoster({ season, clubCode }),
    staleTime: DAY,
    enabled: clubCode.length > 0,
  })
}

export function useStandings(
  competition: Competition,
  season: number,
  round: number,
  type: StandingsType = "basicstandings",
) {
  return useQuery({
    queryKey: keys.standings(competition, season, round, type),
    queryFn: (): Promise<Standing[]> =>
      getClient(competition).standings.getRound({ season, round, type }),
    enabled: round > 0,
  })
}

export function useTeamSeasonArc(
  competition: Competition,
  season: number,
  clubCode: string,
) {
  return useQuery({
    queryKey: keys.teamSeasonArc(competition, season, clubCode),
    queryFn: async (): Promise<TeamSeasonArcPoint[]> => {
      const client = getClient(competition)
      const schedule = await client.schedule.getSeason({ season })
      const games = schedule.filter(
        (game) =>
          scheduledGameWasPlayed(game) &&
          scheduledGameInvolvesClub(game, clubCode),
      )

      return buildTeamSeasonArc(games, clubCode)
    },
    enabled: clubCode.length > 0,
    staleTime: DAY,
  })
}

export function useTeamStats(
  competition: Competition,
  season: number,
  type: TeamStatsType = "traditional",
  mode: TeamStatsMode = "Accumulated",
) {
  return useQuery({
    queryKey: [...keys.teamStats(competition, season, type), mode] as const,
    queryFn: (): Promise<TeamStat[]> =>
      getClient(competition).teams.getStats({ season, type, mode }),
  })
}

export function usePlayerStats(
  competition: Competition,
  season: number,
  type: PlayerStatsType = "traditional",
  mode: PlayerStatsMode = "Accumulated",
) {
  return useQuery({
    queryKey: [...keys.playerStats(competition, season, type), mode] as const,
    queryFn: (): Promise<PlayerStat[]> =>
      getClient(competition).players.getStats({ season, type, mode }),
  })
}

export function usePersonProfile(competition: Competition, personCode: string) {
  return useQuery({
    queryKey: keys.personProfile(competition, personCode),
    queryFn: (): Promise<PersonProfile> =>
      getClient(competition).people.getProfile({ personCode }),
    staleTime: DAY,
    enabled: personCode.length > 0,
  })
}

export function usePersonSeasonRegistration(
  competition: Competition,
  personCode: string,
  season: number,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: keys.personSeasonRegistration(competition, personCode, season),
    queryFn: (): Promise<PersonRegistration> =>
      getClient(competition).people.getSeasonRegistration({ personCode, season }),
    staleTime: DAY,
    enabled: (options?.enabled ?? true) && personCode.length > 0,
  })
}

export function usePersonSeasonStats(
  competition: Competition,
  personCode: string,
  season: number,
  phase?: PeoplePhaseType,
) {
  return useQuery({
    queryKey: keys.personSeasonStats(competition, personCode, season, phase),
    queryFn: (): Promise<PersonStats> =>
      getClient(competition).people.getSeasonStats({ personCode, season, phase }),
    enabled: personCode.length > 0,
  })
}

export function usePersonCareerStats(
  competition: Competition,
  personCode: string,
  phase?: PeoplePhaseType,
) {
  return useQuery({
    queryKey: keys.personCareerStats(competition, personCode, phase),
    queryFn: (): Promise<PersonStats> =>
      getClient(competition).people.getCareerStats({ personCode, phase }),
    enabled: personCode.length > 0,
  })
}

/** Live Points feed is aggressive — one game at a time with gaps + soft 429 backoff. */
const SHOT_GAME_GAP_MS = 1100
const SHOT_MAX_ATTEMPTS = 3
/** After this many rate-limit failures in a row, stop and return a partial load. */
const SHOT_ABORT_AFTER_RATE_LIMITS = 3

export interface PlayerSeasonShotsResult {
  shots: ShotEvent[]
  /** Games where Points feed failed after retries (partial load). */
  failedGames: number
  requestedGames: number
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Browser CORS often strips the 429 body → EuroleagueNetworkError.
 * Treat transport failures on the live feed as soft rate limits.
 */
function isSoftRateLimit(error: unknown): boolean {
  if (error instanceof EuroleagueApiError && error.status === 429) return true
  if (error instanceof EuroleagueParseError && error.status === 429) return true
  if (error instanceof EuroleagueNetworkError) return true
  return false
}

async function loadGameShots(
  client: ReturnType<typeof getLiveFeedClient>,
  season: number,
  gameCode: number,
): Promise<{ ok: true; shots: ShotEvent[] } | { ok: false; rateLimited: boolean }> {
  let sawRateLimit = false
  for (let attempt = 0; attempt < SHOT_MAX_ATTEMPTS; attempt++) {
    try {
      const shots = await client.shots.getGame({ season, gameCode, validate: false })
      return { ok: true, shots }
    } catch (error) {
      const rateLimited = isSoftRateLimit(error)
      if (rateLimited) sawRateLimit = true
      if (attempt === SHOT_MAX_ATTEMPTS - 1) break
      // Soft 429: 4s → 8s → 16s; other errors: shorter linear backoff
      const delay = rateLimited ? 4000 * 2 ** attempt : 800 * (attempt + 1)
      await sleep(delay)
    }
  }
  return { ok: false, rateLimited: sawRateLimit }
}

/**
 * Shots for one player's games this season.
 * Uses people game codes + shots.getGame (not full-season fan-out) to stay under API limits.
 * Successful games are cached under `keys.gameShots` so teammate pages reuse the feed.
 */
export function usePlayerSeasonShots(
  competition: Competition,
  personCode: string,
  season: number,
) {
  const queryClient = useQueryClient()
  const seasonStats = usePersonSeasonStats(competition, personCode, season)
  const gameCodes = useMemo(() => {
    const codes = new Set<number>()
    for (const entry of seasonStats.data?.games ?? []) {
      const code = num(entry.game.gameCode)
      if (code > 0) codes.add(code)
    }
    return [...codes].sort((a, b) => a - b)
  }, [seasonStats.data])

  const shotsQuery = useQuery({
    queryKey: [...keys.playerShots(competition, season, personCode), gameCodes] as const,
    queryFn: async (): Promise<PlayerSeasonShotsResult> => {
      if (gameCodes.length === 0) {
        return { shots: [], failedGames: 0, requestedGames: 0 }
      }
      const client = getLiveFeedClient(competition)
      const results: Array<{ ok: true; shots: ShotEvent[] } | { ok: false }> = []
      let gapMs = SHOT_GAME_GAP_MS
      let consecutiveRateLimits = 0

      for (const gameCode of gameCodes) {
        const cacheKey = keys.gameShots(competition, season, gameCode)
        const cached = queryClient.getQueryData<ShotEvent[]>(cacheKey)
        if (cached) {
          results.push({ ok: true, shots: cached })
          consecutiveRateLimits = 0
          continue
        }

        if (results.length > 0) {
          await sleep(gapMs)
        }

        const result = await loadGameShots(client, season, gameCode)
        if (result.ok) {
          queryClient.setQueryData(cacheKey, result.shots)
          results.push({ ok: true, shots: result.shots })
          gapMs = SHOT_GAME_GAP_MS
          consecutiveRateLimits = 0
        } else {
          results.push({ ok: false })
          if (result.rateLimited) {
            consecutiveRateLimits += 1
            gapMs = Math.min(gapMs * 2, 5000)
            // Don't keep hammering — return whatever we have so far.
            if (consecutiveRateLimits >= SHOT_ABORT_AFTER_RATE_LIMITS) {
              const remaining = gameCodes.length - results.length
              for (let i = 0; i < remaining; i++) results.push({ ok: false })
              break
            }
          } else {
            consecutiveRateLimits = 0
          }
        }
      }

      const failedGames = results.filter((r) => !r.ok).length
      if (failedGames === gameCodes.length) {
        throw new Error(
          "Shot locations are temporarily rate-limited by the EuroLeague live feed. Wait a minute and retry.",
        )
      }
      const shots: ShotEvent[] = []
      for (const result of results) {
        if (result.ok) shots.push(...result.shots)
      }
      return {
        shots,
        failedGames,
        requestedGames: gameCodes.length,
      }
    },
    enabled: personCode.length > 0 && !seasonStats.isPending && !seasonStats.isError,
    staleTime: DAY,
    retry: false,
  })

  return {
    ...shotsQuery,
    isPending: seasonStats.isPending || shotsQuery.isPending,
    isError: seasonStats.isError || shotsQuery.isError,
    error: seasonStats.error ?? shotsQuery.error,
    refetch: async () => {
      await seasonStats.refetch()
      return shotsQuery.refetch()
    },
  }
}

// --- roster helpers ---------------------------------------------------------

export const ROSTER_PLAYER_TYPE = "Player"
const ROSTER_STAFF_EXCLUDE = new Set(["Unified_Score_Crew", "Team_Follower"])

export function splitRoster(members: ClubRosterMember[]) {
  const players = members.filter((m) => m.typeName === ROSTER_PLAYER_TYPE)
  const staff = members.filter(
    (m) =>
      m.typeName !== ROSTER_PLAYER_TYPE &&
      !(m.typeName ? ROSTER_STAFF_EXCLUDE.has(m.typeName) : true),
  )
  return { players, staff }
}

const REGULAR_SEASON_PHASE = "RS"

/** The latest regular-season round whose games have already started (for standings). */
export function latestPlayedRound(rounds: Round[], now = new Date()): number {
  const nowMs = now.getTime()
  const regularSeason = rounds.filter((r) => r.phaseTypeCode === REGULAR_SEASON_PHASE)
  const scope = regularSeason.length > 0 ? regularSeason : rounds
  const played = scope.filter((r) => {
    const date = r.maxGameStartDate ?? r.minGameStartDate
    return date != null && Date.parse(date) <= nowMs
  })
  const pool = played.length > 0 ? played : scope
  return pool.reduce((max, r) => Math.max(max, r.round), 0)
}
