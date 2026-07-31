import { lazy, Suspense, useMemo } from "react"
import type { ReactNode } from "react"
import { CrosshairIcon, HandGrabbingIcon } from "@phosphor-icons/react"
import type { Icon } from "@phosphor-icons/react"
import type { Competition } from "euroleague-api"

import { useTeamStats } from "@/lib/hooks"
import { boxFromTeamStatRow, findTeamStatRow, parseClubRef } from "@/lib/mappers"
import { leagueAveragePace, teamAdvancedApiStats, teamAdvancedStats } from "@/lib/advanced"
import type { AdvancedStat } from "@/lib/advanced"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { QueryError } from "@/components/app/query-error"
import { cn } from "@/lib/utils"
import { AdvancedStatCard } from "./advanced-stat-card"

interface TeamStatsPanelProps {
  competition: Competition
  season: number
  clubCode: string
}

const STAT_GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"

const TeamRatingsChart = lazy(() =>
  import("./team-ratings-chart").then((module) => ({
    default: module.TeamRatingsChart,
  }))
)

const TeamSeasonArcChart = lazy(() =>
  import("./team-season-arc-chart").then((module) => ({
    default: module.TeamSeasonArcChart,
  }))
)

const TeamFourFactorsChart = lazy(() =>
  import("./team-four-factors-chart").then((module) => ({
    default: module.TeamFourFactorsChart,
  }))
)

// Layout (chosen via prototype round 2, variant "Charts mid-page"): headline
// ratings strip, shooting-profile section card, charts row, possession-battle
// section card.

/** The four headline ratings rendered as emphasised tiles at the top. */
const HEADLINE_KEYS = ["pace", "ortg", "drtg", "net"] as const

interface StatGroupDef {
  label: string
  keys: readonly string[]
}

const SHOOTING_GROUPS: StatGroupDef[] = [
  { label: "Shooting efficiency", keys: ["efg", "ts", "ftr", "2pr", "3pr"] },
  { label: "Scoring mix", keys: ["pts2", "pts3", "ptsft"] },
]

const POSSESSION_GROUPS: StatGroupDef[] = [
  { label: "Ball control", keys: ["tov", "astto", "ar", "tor"] },
  { label: "Rebounding", keys: ["oreb", "dreb", "treb"] },
]

interface StatsSectionDef {
  title: string
  description: string
  icon: Icon
  accent: string
}

const SHOOTING_SECTION: StatsSectionDef = {
  title: "Shooting profile",
  description: "Efficiency and where the points come from.",
  icon: CrosshairIcon,
  accent: "text-violet-600 dark:text-violet-400",
}

const POSSESSION_SECTION: StatsSectionDef = {
  title: "Possession battle",
  description: "Taking care of the ball and winning it back.",
  icon: HandGrabbingIcon,
  accent: "text-amber-600 dark:text-amber-400",
}

function pickStats(stats: AdvancedStat[], keys: readonly string[]): AdvancedStat[] {
  const byKey = new Map(stats.map((stat) => [stat.key, stat]))
  const picked: AdvancedStat[] = []
  for (const key of keys) {
    const stat = byKey.get(key)
    if (stat) picked.push(stat)
  }
  return picked
}

function paceDeltaLabel(delta: number): string {
  const rounded = Math.abs(delta) < 0.05 ? 0 : delta
  return `${rounded >= 0 ? "+" : ""}${rounded.toFixed(1)} vs lg avg`
}

function resolveGroups(
  stats: AdvancedStat[],
  defs: StatGroupDef[]
): Array<{ label: string; stats: AdvancedStat[] }> {
  const groups: Array<{ label: string; stats: AdvancedStat[] }> = []
  for (const def of defs) {
    const groupStats = pickStats(stats, def.keys)
    if (groupStats.length > 0) groups.push({ label: def.label, stats: groupStats })
  }
  return groups
}

/**
 * The possession groups plus a trailing "Other" group for stats whose key is
 * neither a headline rating nor in any themed group, so a metric added to the
 * advanced lib never silently disappears from the page.
 */
function possessionGroupsWithLeftovers(
  stats: AdvancedStat[]
): Array<{ label: string; stats: AdvancedStat[] }> {
  const knownKeys = new Set<string>([
    ...HEADLINE_KEYS,
    ...SHOOTING_GROUPS.flatMap((group) => group.keys),
    ...POSSESSION_GROUPS.flatMap((group) => group.keys),
  ])
  const leftover = stats.filter((stat) => !knownKeys.has(stat.key))
  return [
    ...resolveGroups(stats, POSSESSION_GROUPS),
    ...(leftover.length > 0 ? [{ label: "Other", stats: leftover }] : []),
  ]
}

/** Bordered category card with an accented icon-chip header (player-page treatment). */
function StatsSectionCard({
  section,
  children,
}: {
  section: StatsSectionDef
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-lg bg-current/15",
              section.accent
            )}
          >
            <section.icon aria-hidden className="size-6" weight="duotone" />
          </span>
          <div>
            <h2 className="font-heading text-base font-semibold tracking-tight">
              {section.title}
            </h2>
            <CardDescription>{section.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** Labelled clusters of tinted metric tiles inside a section card. */
function StatGroupList({
  groups,
  headingAs: Heading = "h3",
  cardContext,
}: {
  groups: Array<{ label: string; stats: AdvancedStat[] }>
  headingAs?: "h3" | "h4"
  cardContext?: string
}) {
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.label} className="space-y-2">
          <Heading className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {group.label}
          </Heading>
          <div className={STAT_GRID}>
            {group.stats.map((stat) => (
              <AdvancedStatCard key={stat.key} stat={stat} context={cardContext} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function OpponentStatGroupList({
  title,
  description,
  stats,
  definitions,
  isPending,
  error,
  onRetry,
}: {
  title: string
  description: string
  stats: AdvancedStat[]
  definitions: StatGroupDef[]
  isPending: boolean
  error: unknown
  onRetry: () => void
}) {
  const groups = resolveGroups(stats, definitions)

  return (
    <section className="mt-5 space-y-3 border-t pt-5" aria-label={title}>
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {isPending ? (
        <div className={STAT_GRID} aria-busy="true" aria-label={`Loading ${title}`}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <QueryError error={error} onRetry={onRetry} />
      ) : groups.length === 0 ? (
        <p role="status" className="py-4 text-sm text-muted-foreground">
          Opponent advanced stats are unavailable for this club this season.
        </p>
      ) : (
        <StatGroupList groups={groups} headingAs="h4" cardContext="Opponent" />
      )}
    </section>
  )
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <h2 className="font-heading text-sm leading-normal font-medium">{title}</h2>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export function TeamStatsPanel({
  competition,
  season,
  clubCode,
}: TeamStatsPanelProps) {
  const traditional = useTeamStats(competition, season, "traditional")
  const opponents = useTeamStats(competition, season, "opponentsTraditional")
  const advanced = useTeamStats(competition, season, "advanced")
  const opponentsAdvanced = useTeamStats(competition, season, "opponentsAdvanced")

  // The advanced computation parses every team's `team` JSON and runs the
  // possession math, so it is the one derivation worth memoizing here.
  const derived = useMemo<{
    stats: AdvancedStat[]
    opponentStats: AdvancedStat[]
    paceDelta: number | null
  } | null>(() => {
    if (!traditional.data || !opponents.data || !advanced.data) {
      return null
    }

    const teamRow = findTeamStatRow(traditional.data, clubCode)
    const oppRow = findTeamStatRow(opponents.data, clubCode)
    if (!teamRow || !oppRow) {
      return null
    }
    const teamBox = boxFromTeamStatRow(teamRow)
    const opponentBox = boxFromTeamStatRow(oppRow)
    const stats = teamAdvancedStats(
      teamBox,
      opponentBox,
      findTeamStatRow(advanced.data, clubCode)
    )
    const averagePace = leagueAveragePace(
      traditional.data.flatMap((row) => {
        const code = parseClubRef(row.team)?.code
        const opponentRow = code ? findTeamStatRow(opponents.data, code) : undefined
        return opponentRow
          ? [{ team: boxFromTeamStatRow(row), opponent: boxFromTeamStatRow(opponentRow) }]
          : []
      })
    )
    const pace = stats.find((stat) => stat.key === "pace")?.value

    return {
      stats,
      opponentStats: teamAdvancedStats(opponentBox, teamBox),
      paceDelta: pace == null || averagePace == null ? null : pace - averagePace,
    }
  }, [traditional.data, opponents.data, advanced.data, clubCode])

  const opponentApiStats = useMemo(
    () =>
      teamAdvancedApiStats(findTeamStatRow(opponentsAdvanced.data, clubCode)),
    [opponentsAdvanced.data, clubCode]
  )

  if (traditional.isError || opponents.isError || advanced.isError) {
    return (
      <div className="space-y-3">
        {traditional.isError ? (
          <QueryError
            error={traditional.error}
            onRetry={() => void traditional.refetch()}
          />
        ) : null}
        {opponents.isError ? (
          <QueryError
            error={opponents.error}
            onRetry={() => void opponents.refetch()}
          />
        ) : null}
        {advanced.isError ? (
          <QueryError
            error={advanced.error}
            onRetry={() => void advanced.refetch()}
          />
        ) : null}
      </div>
    )
  }

  if (traditional.isPending || opponents.isPending || advanced.isPending) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    )
  }

  if (!derived) {
    return (
      <p className="py-10 text-sm text-muted-foreground">
        No team stats are available for this club this season.
      </p>
    )
  }

  const { stats, opponentStats, paceDelta } = derived

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {pickStats(stats, HEADLINE_KEYS).map((stat) => (
          <AdvancedStatCard
            key={stat.key}
            stat={stat}
            emphasis
            comparison={
              stat.key === "pace" && paceDelta != null
                ? paceDeltaLabel(paceDelta)
                : undefined
            }
          />
        ))}
      </div>

      <StatsSectionCard section={SHOOTING_SECTION}>
        <StatGroupList groups={resolveGroups(stats, SHOOTING_GROUPS)} />
        <OpponentStatGroupList
          title="Opponent shooting profile"
          description="What opponents produce against this team, returned by the API."
          stats={opponentApiStats}
          definitions={SHOOTING_GROUPS}
          isPending={opponentsAdvanced.isPending}
          error={opponentsAdvanced.error}
          onRetry={() => void opponentsAdvanced.refetch()}
        />
      </StatsSectionCard>

      <div className="grid gap-4 xl:grid-cols-3">
        <ChartCard
          title="Season arc"
          description="Game margin and calculated 3-game rolling margin."
        >
          {/* This mounts only after the team-stat queries above settle,
              avoiding another simultaneous API request on tab entry. */}
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-lg" />}>
            <TeamSeasonArcChart
              competition={competition}
              season={season}
              clubCode={clubCode}
            />
          </Suspense>
        </ChartCard>
        <ChartCard
          title="Four Factors matchup"
          description="Shooting, ball security, rebounding, and free throws."
        >
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-lg" />}>
            <TeamFourFactorsChart
              teamStats={stats}
              opponentStats={opponentStats}
            />
          </Suspense>
        </ChartCard>
        <ChartCard
          title="Efficiency ratings"
          description="Points per 100 possessions — scored vs. allowed."
        >
          <Suspense fallback={<Skeleton className="h-64 w-full rounded-lg" />}>
            <TeamRatingsChart stats={stats} />
          </Suspense>
        </ChartCard>
      </div>

      <StatsSectionCard section={POSSESSION_SECTION}>
        <StatGroupList groups={possessionGroupsWithLeftovers(stats)} />
        <OpponentStatGroupList
          title="Opponent possession profile"
          description="How opponents handle the ball and rebound against this team."
          stats={opponentApiStats}
          definitions={POSSESSION_GROUPS}
          isPending={opponentsAdvanced.isPending}
          error={opponentsAdvanced.error}
          onRetry={() => void opponentsAdvanced.refetch()}
        />
      </StatsSectionCard>
    </div>
  )
}
