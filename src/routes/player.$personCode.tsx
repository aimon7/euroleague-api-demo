import { lazy } from "react"
import { Link, createFileRoute } from "@tanstack/react-router"

import { buildLandingSearch } from "@/lib/landing-search"
import { playerSearchSchema } from "@/lib/player-search"
import { buildTeamSearch } from "@/lib/team-search"
import {
  useClub,
  usePersonProfile,
  usePersonSeasonRegistration,
} from "@/lib/hooks"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { PlayerHeader } from "@/components/player/player-header"
import { SeasonSummary } from "@/components/player/season-summary"
import { AdvancedStats } from "@/components/player/advanced-stats"
import {
  ChartSection,
  SECTIONS,
  SectionCard,
  SectionNav,
} from "@/components/player/page-sections"
import { personDisplayName } from "@/components/player/format"
import { SdkExampleBanner } from "@/components/docs/sdk-example-banner"
import { buildPageHead } from "@/lib/site-meta"
import { Skeleton } from "@/components/ui/skeleton"

const GameTrend = lazy(() =>
  import("@/components/player/game-trend").then((module) => ({
    default: module.GameTrend,
  }))
)

const PlusMinusTrend = lazy(() =>
  import("@/components/player/plus-minus-trend").then((module) => ({
    default: module.PlusMinusTrend,
  }))
)

const PirTrend = lazy(() =>
  import("@/components/player/pir-trend").then((module) => ({
    default: module.PirTrend,
  }))
)

const ShotChart = lazy(() =>
  import("@/components/player/shot-chart").then((module) => ({
    default: module.ShotChart,
  }))
)

const ScoringShares = lazy(() =>
  import("@/components/player/scoring-shares").then((module) => ({
    default: module.ScoringShares,
  }))
)

export const Route = createFileRoute("/player/$personCode")({
  validateSearch: playerSearchSchema,
  head: ({ params }) =>
    buildPageHead({
      title: "Player stats",
      description:
        "Player profile and analytics powered by euroleague-api — season stats, shot chart, and API vs calculated metrics.",
      path: `player/${encodeURIComponent(params.personCode)}`,
    }),
  component: PlayerRoute,
})

function PlayerRoute() {
  const { personCode } = Route.useParams()
  const search = Route.useSearch()
  const {
    competition,
    season,
    club: clubFromSearch,
    shotView,
    shotClass,
  } = search
  const profile = usePersonProfile(competition, personCode)
  const registration = usePersonSeasonRegistration(
    competition,
    personCode,
    season,
    {
      enabled: clubFromSearch == null,
    }
  )
  const clubCode = clubFromSearch ?? registration.data?.club.code
  const club = useClub(competition, season, clubCode ?? "")
  const clubName = club.data?.name ?? registration.data?.club.name ?? clubCode
  const name = profile.data ? personDisplayName(profile.data) : "Player"

  return (
    <div className="space-y-8">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              render={
                <Link
                  to="/"
                  search={buildLandingSearch({ competition, season })}
                />
              }
            >
              Home
            </BreadcrumbLink>
          </BreadcrumbItem>
          {clubCode ? (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink
                  render={
                    <Link
                      to="/team/$clubCode"
                      params={{ clubCode }}
                      search={buildTeamSearch({ competition, season })}
                    />
                  }
                >
                  {clubName}
                </BreadcrumbLink>
              </BreadcrumbItem>
            </>
          ) : registration.isPending ? (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <Skeleton className="h-4 w-28" />
              </BreadcrumbItem>
            </>
          ) : null}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <SdkExampleBanner
        competition={competition}
        season={season}
        methods={[
          { resource: "people", method: "getSeasonStats" },
          { resource: "players", method: "getStats" },
          { resource: "shots", method: "getGame" },
        ]}
      />

      <PlayerHeader
        competition={competition}
        personCode={personCode}
        season={season}
      />

      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <SectionNav />

        <div className="space-y-6">
          <SectionCard section={SECTIONS.seasonAverages}>
            <SeasonSummary
              competition={competition}
              personCode={personCode}
              season={season}
            />
          </SectionCard>

          <SectionCard section={SECTIONS.advancedMetrics}>
            <AdvancedStats
              competition={competition}
              personCode={personCode}
              season={season}
            />
          </SectionCard>

          <ChartSection section={SECTIONS.scoringProfile}>
            <ScoringShares
              competition={competition}
              personCode={personCode}
              season={season}
            />
          </ChartSection>

          <ChartSection section={SECTIONS.shotChart}>
            <ShotChart
              competition={competition}
              personCode={personCode}
              season={season}
              club={clubCode}
              shotView={shotView}
              shotClass={shotClass}
            />
          </ChartSection>

          <ChartSection section={SECTIONS.efficiencyTrend}>
            <GameTrend
              competition={competition}
              personCode={personCode}
              season={season}
            />
          </ChartSection>

          <ChartSection section={SECTIONS.plusMinusTrend}>
            <PlusMinusTrend
              competition={competition}
              personCode={personCode}
              season={season}
            />
          </ChartSection>

          <ChartSection section={SECTIONS.pirTrend}>
            <PirTrend
              competition={competition}
              personCode={personCode}
              season={season}
            />
          </ChartSection>
        </div>
      </div>
    </div>
  )
}
