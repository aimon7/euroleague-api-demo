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

import { getClient, seasonLabel } from "./euroleague"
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

export interface PlayerSeasonShotsResult {
  shots: ShotEvent[]
  /** Games without loaded shots, including circuit-breaker-skipped games. */
  failedGames: number
  requestedGames: number
}

const SHOT_ABORT_AFTER_CONSECUTIVE_FAILURES = 2

/**
 * Shots for one player's games this season.
 * Uses people game codes + shots.getGame (not full-season fan-out) to stay under API limits.
 * Requests stay sequential while SDK 1.2 handles live-feed pacing and retry backoff.
 * A small circuit breaker stops the loop once the upstream remains unavailable.
 * Successful games are cached separately so teammate pages reuse the feed.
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
    queryFn: async ({ signal }): Promise<PlayerSeasonShotsResult> => {
      if (gameCodes.length === 0) {
        return { shots: [], failedGames: 0, requestedGames: 0 }
      }
      const client = getClient(competition)
      const shots: ShotEvent[] = []
      let failedGames = 0
      let firstError: unknown
      let consecutiveFailures = 0

      for (const [index, gameCode] of gameCodes.entries()) {
        signal.throwIfAborted()
        const cacheKey = keys.gameShots(competition, season, gameCode)
        try {
          const gameShots = await queryClient.fetchQuery({
            queryKey: cacheKey,
            queryFn: () =>
              client.shots.getGame({ season, gameCode, validate: false }),
            staleTime: DAY,
            retry: false,
          })
          shots.push(...gameShots)
          consecutiveFailures = 0
        } catch (error) {
          failedGames += 1
          consecutiveFailures += 1
          firstError ??= error
          if (
            consecutiveFailures >= SHOT_ABORT_AFTER_CONSECUTIVE_FAILURES
          ) {
            failedGames += gameCodes.length - index - 1
            break
          }
        }
      }

      if (failedGames === gameCodes.length) {
        throw firstError ?? new Error("Could not load shot locations.")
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
