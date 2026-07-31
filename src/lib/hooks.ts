import { useMemo } from "react"
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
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

import { getClient, getLiveFeedClient, seasonLabel } from "./euroleague"
import { keys } from "./keys"
import { filterPlayerShots } from "./shots/filter"
import { liveFeedGate } from "./shots/rate-gate"
import type { ShotPoint } from "./shots/types"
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
  /** FG attempts for this player (FTs / non-FG already dropped). */
  playerShots: ShotPoint[]
  loadedGames: number
  failedGames: number
  /** Games still queued behind the shared live-feed rate gate. */
  pendingGames: number
  requestedGames: number
}

/**
 * One paced retry that outlasts both the Cloudflare ban (~40s+, and it
 * extends if hit while active) and the 60s cache TTL of occasionally
 * CORS-poisoned cached responses. Retrying sooner re-triggers the ban.
 */
const SHOT_RETRY_DELAY_MS = 80_000

type GameShotQueryResult = {
  isSuccess: boolean
  isError: boolean
  data?: ShotEvent[]
  error?: unknown
}

type CombinedGameShots = {
  shots: ShotEvent[]
  loadedGames: number
  failedGames: number
  pendingGames: number
  requestedGames: number
  firstError: unknown
}

function combineGameShotResults(results: GameShotQueryResult[]): CombinedGameShots {
  let loadedGames = 0
  let failedGames = 0
  let firstError: unknown
  const shots: ShotEvent[] = []
  for (const result of results) {
    if (result.isSuccess && result.data) {
      loadedGames += 1
      shots.push(...result.data)
    } else if (result.isError) {
      failedGames += 1
      firstError ??= result.error
    }
  }
  return {
    shots,
    loadedGames,
    failedGames,
    pendingGames: results.length - loadedGames - failedGames,
    requestedGames: results.length,
    firstError,
  }
}

/**
 * Shots for one player's games this season, one query per game so the chart
 * fills progressively. All Points fetches funnel through `liveFeedGate`
 * (live.euroleague.net allows ~30 req/min/IP; bursts get Cloudflare 1015
 * bans that escalate, so pacing — not retrying — is the reliable strategy).
 * Per-game caching means teammates reuse already-loaded feeds.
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

  const gamesReady = !seasonStats.isPending && !seasonStats.isError

  const progress = useQueries({
    queries: gameCodes.map((gameCode) => ({
      queryKey: keys.gameShots(competition, season, gameCode),
      queryFn: async ({ signal }: { signal: AbortSignal }): Promise<ShotEvent[]> => {
        await liveFeedGate.acquire(signal)
        return getLiveFeedClient(competition).shots.getGame({
          season,
          gameCode,
          validate: false,
        })
      },
      enabled: gamesReady,
      staleTime: DAY,
      retry: 1,
      retryDelay: SHOT_RETRY_DELAY_MS,
    })),
    combine: combineGameShotResults,
  })

  const allGamesFailed =
    gamesReady &&
    progress.requestedGames > 0 &&
    progress.failedGames === progress.requestedGames

  // Shape the view here so ShotChart stays declarative (SPEC select pattern).
  const data = useMemo((): PlayerSeasonShotsResult | undefined => {
    if (!gamesReady) return undefined
    return {
      playerShots: filterPlayerShots(progress.shots, personCode),
      loadedGames: progress.loadedGames,
      failedGames: progress.failedGames,
      pendingGames: progress.pendingGames,
      requestedGames: progress.requestedGames,
    }
  }, [
    gamesReady,
    personCode,
    progress.shots,
    progress.loadedGames,
    progress.failedGames,
    progress.pendingGames,
    progress.requestedGames,
  ])

  return {
    data,
    /** True until the game list is known — the chart has nothing to show yet. */
    isPending: seasonStats.isPending,
    isError: seasonStats.isError || allGamesFailed,
    error: seasonStats.error ?? (allGamesFailed ? progress.firstError : undefined),
    /** Refetch only what failed: season stats and/or errored game feeds. */
    retry: async () => {
      if (seasonStats.isError) await seasonStats.refetch()
      await queryClient.refetchQueries({
        queryKey: keys.gameShotsPrefix(competition, season),
        predicate: (query) => query.state.status === "error",
      })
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
