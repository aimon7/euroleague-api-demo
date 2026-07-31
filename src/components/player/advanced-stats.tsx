import { useMemo } from "react"
import type { Competition } from "euroleague-api"
import { ArrowSquareOutIcon, CalculatorIcon } from "@phosphor-icons/react"

import { usePersonSeasonStats, usePlayerStats, useTeamStats } from "@/lib/hooks"
import {
  boxFromTeamStatRow,
  findPlayerStatRow,
  findTeamStatRow,
  groupPersonGamesByClub,
} from "@/lib/mappers"
import type { ClubRef } from "@/lib/mappers"
import {
  formatStat,
  playerAdvancedComparisons,
  playerAdvancedStats,
} from "@/lib/advanced"
import type { AdvancedStat, PlayerAdvancedComparison } from "@/lib/advanced"
import { Badge } from "@/components/ui/badge"
import { badgeVariants } from "@/components/ui/badge-variants"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { QueryError } from "@/components/app/query-error"
import { cn } from "@/lib/utils"

interface Props {
  competition: Competition
  personCode: string
  season: number
}

interface ClubStintBase {
  club: ClubRef
  gamesPlayed: number
}

type Resolution =
  | {
      status: "ok"
      apiAvailable: boolean
      stints: Array<
        | (ClubStintBase & {
            status: "ok"
            comparisons: PlayerAdvancedComparison[]
            computedOnlyStats: AdvancedStat[]
          })
        | (ClubStintBase & { status: "no-team" })
      >
    }
  | { status: "no-games" }
  | null

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
const COMPARISON_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"

function AdvancedComparisonCard({
  comparison,
  apiPending,
}: {
  comparison: PlayerAdvancedComparison
  apiPending: boolean
}) {
  return (
    <Card size="sm" className="bg-muted shadow-none ring-0">
      <CardContent className="flex flex-col gap-3">
        <span className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
          {comparison.label}
        </span>
        <dl className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <dt>
              <Badge variant="secondary">From API</Badge>
            </dt>
            <dd className="font-heading flex h-5 items-center text-xl leading-none font-semibold tabular-nums">
              {apiPending ? (
                <Skeleton className="h-5 w-14 rounded-sm" />
              ) : (
                formatStat(comparison.api)
              )}
            </dd>
          </div>
          <div className="space-y-1 border-l pl-3">
            <dt>
              <Badge variant="outline">Calculated</Badge>
            </dt>
            <dd className="font-heading text-xl leading-none font-semibold tabular-nums">
              {formatStat(comparison.computed)}
            </dd>
          </div>
        </dl>
        <a
          href={comparison.computed.reference}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1 text-[0.625rem] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Methodology
          <ArrowSquareOutIcon />
        </a>
      </CardContent>
    </Card>
  )
}

function AdvancedStatCard({ stat }: { stat: AdvancedStat }) {
  return (
    <Card size="sm" className="bg-muted shadow-none ring-0">
      <CardContent className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
            {stat.label}
          </span>
          <Tooltip>
            <TooltipTrigger
              className={cn(badgeVariants({ variant: "secondary" }), "cursor-help gap-1")}
            >
              <CalculatorIcon />
              Calculated
            </TooltipTrigger>
            <TooltipContent className="max-w-72 flex-col items-start gap-1 text-left">
              <span className="font-medium">Computed in your browser</span>
              <span className="font-mono text-[0.7rem] leading-relaxed text-background/80">
                {stat.formula}
              </span>
            </TooltipContent>
          </Tooltip>
        </div>
        <span className="font-heading text-2xl leading-none font-semibold tabular-nums">
          {formatStat(stat)}
        </span>
        <a
          href={stat.reference}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1 text-[0.625rem] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
        >
          Methodology
          <ArrowSquareOutIcon />
        </a>
      </CardContent>
    </Card>
  )
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
      {children}
    </p>
  )
}

function gamesLabel(gamesPlayed: number): string {
  return `${gamesPlayed} ${gamesPlayed === 1 ? "game" : "games"}`
}

export function AdvancedStats({ competition, personCode, season }: Props) {
  const personStats = usePersonSeasonStats(competition, personCode, season)
  const teamTraditional = useTeamStats(competition, season, "traditional", "Accumulated")
  const teamOpponents = useTeamStats(
    competition,
    season,
    "opponentsTraditional",
    "Accumulated",
  )
  const playerAdvanced = usePlayerStats(competition, season, "advanced", "Accumulated")

  const resolution = useMemo<Resolution>(() => {
    const games = personStats.data?.games
    const teams = teamTraditional.data
    const opponents = teamOpponents.data
    if (!games || !teams || !opponents) return null

    const clubStints = groupPersonGamesByClub(games)
    if (clubStints.length === 0) return { status: "no-games" }
    const advancedRow = findPlayerStatRow(playerAdvanced.data, personCode)

    return {
      status: "ok",
      apiAvailable: advancedRow != null,
      stints: clubStints.map((stint) => {
        const teamRow = findTeamStatRow(teams, stint.club.code)
        const opponentRow = findTeamStatRow(opponents, stint.club.code)
        const base = {
          club: stint.club,
          gamesPlayed: stint.box.gamesPlayed,
        }
        if (!teamRow || !opponentRow) return { ...base, status: "no-team" }

        const stats = playerAdvancedStats(
          stint.box,
          boxFromTeamStatRow(teamRow),
          boxFromTeamStatRow(opponentRow),
        )
        const comparisons = playerAdvancedComparisons(stats, advancedRow)
        const comparedKeys = new Set(comparisons.map((comparison) => comparison.key))

        return {
          ...base,
          status: "ok",
          comparisons,
          computedOnlyStats: stats.filter((stat) => !comparedKeys.has(stat.key)),
        }
      }),
    }
  }, [
    personStats.data?.games,
    personCode,
    playerAdvanced.data,
    teamTraditional.data,
    teamOpponents.data,
  ])

  if (personStats.isError) {
    return <QueryError error={personStats.error} onRetry={() => void personStats.refetch()} />
  }
  if (teamTraditional.isError) {
    return (
      <QueryError
        error={teamTraditional.error}
        onRetry={() => void teamTraditional.refetch()}
      />
    )
  }
  if (teamOpponents.isError) {
    return (
      <QueryError error={teamOpponents.error} onRetry={() => void teamOpponents.refetch()} />
    )
  }
  if (resolution === null) {
    return (
      <div className={GRID}>
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-[104px] w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (resolution.status === "no-games") {
    return (
      <Note>
        No games are recorded for this player in the selected season, so advanced
        metrics can&apos;t be computed here.
      </Note>
    )
  }

  return (
    <div className="space-y-5">
      {playerAdvanced.isError ? (
        <QueryError
          error={playerAdvanced.error}
          onRetry={() => void playerAdvanced.refetch()}
        />
      ) : !playerAdvanced.isPending && !resolution.apiAvailable ? (
        <Note>
          No matching advanced API row is available for this player. The calculated
          values remain available below.
        </Note>
      ) : null}

      {resolution.stints.map((stint) => (
        <section key={stint.club.code} className="space-y-2">
          <div className="space-y-1">
            <h3 className="font-heading text-base font-semibold tracking-tight">
              {stint.club.name}
            </h3>
            <p className="text-xs text-muted-foreground">
              {gamesLabel(stint.gamesPlayed)} for {stint.club.code}. Player totals use
              only those games; team context uses season team totals.
            </p>
          </div>

          {stint.status === "ok" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="space-y-1">
                  <h4 className="text-sm font-medium">API vs calculated</h4>
                  <p className="text-xs text-muted-foreground">
                    Season API values beside this club stint&apos;s calculations. Scope
                    can differ when a player changes clubs.
                  </p>
                </div>
                <div className={COMPARISON_GRID}>
                  {stint.comparisons.map((comparison) => (
                    <AdvancedComparisonCard
                      key={`${stint.club.code}-${comparison.key}`}
                      comparison={comparison}
                      apiPending={playerAdvanced.isPending}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-medium">Calculated detail</h4>
                <div className={GRID}>
                  {stint.computedOnlyStats.map((stat) => (
                    <AdvancedStatCard
                      key={`${stint.club.code}-${stat.key}`}
                      stat={stat}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <Note>
              Couldn&apos;t resolve {stint.club.name} in the team-statistics dataset,
              so advanced metrics can&apos;t be computed for this club stint.
            </Note>
          )}
        </section>
      ))}
    </div>
  )
}
