import { lazy, Suspense } from "react"
import type { ReactNode } from "react"
import { Link, createFileRoute } from "@tanstack/react-router"

import { buildLandingSearch } from "@/lib/landing-search"
import { playerSearchSchema, shotClass, shotView } from "@/lib/player-search"
import { buildTeamSearch } from "@/lib/team-search"
import { useClub, usePersonProfile, usePersonSeasonRegistration } from "@/lib/hooks"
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
import { personDisplayName } from "@/components/player/format"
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

export const Route = createFileRoute("/player/$personCode")({
  validateSearch: playerSearchSchema,
  component: PlayerRoute,
})

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function PlayerRoute() {
  const { personCode } = Route.useParams()
  const search = Route.useSearch()
  const { competition, season, club: clubFromSearch } = search
  const view = shotView(search)
  const shotCls = shotClass(search)
  const profile = usePersonProfile(competition, personCode)
  const registration = usePersonSeasonRegistration(competition, personCode, season, {
    enabled: clubFromSearch == null,
  })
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

      <PlayerHeader
        competition={competition}
        personCode={personCode}
        season={season}
      />

      <Section
        title="Season averages"
        description="Per-game production, shooting splits, and season context (PIR/40, starter rate, plus-minus, double-doubles) from people.getSeasonStats and players.getStats misc."
      >
        <SeasonSummary
          competition={competition}
          personCode={personCode}
          season={season}
        />
      </Section>

      <Section
        title="Advanced metrics"
        description="Derived live in your browser from box-score totals — these aren't returned by the API."
      >
        <AdvancedStats
          competition={competition}
          personCode={personCode}
          season={season}
        />
      </Section>

      <Section
        title="Shot chart"
        description="Season shot locations — frequency heatmap, FG%, points per shot, make/miss scatter, and zone volume."
      >
        <Suspense
          fallback={<Skeleton className="h-[420px] w-full rounded-lg" />}
        >
          <ShotChart
            competition={competition}
            personCode={personCode}
            season={season}
            club={clubCode}
            shotView={view}
            shotClass={shotCls}
          />
        </Suspense>
      </Section>

      <Section
        title="Efficiency trend"
        description="True Shooting % by game, its 3-game rolling trend, and the shooting volume behind each point."
      >
        <Suspense
          fallback={<Skeleton className="h-[300px] w-full rounded-lg" />}
        >
          <GameTrend
            competition={competition}
            personCode={personCode}
            season={season}
          />
        </Suspense>
      </Section>

      <Section
        title="Plus-minus trend"
        description="Per-game plus-minus from people.getSeasonStats with a 3-game rolling average."
      >
        <Suspense
          fallback={<Skeleton className="h-[300px] w-full rounded-lg" />}
        >
          <PlusMinusTrend
            competition={competition}
            personCode={personCode}
            season={season}
          />
        </Suspense>
      </Section>

      <Section
        title="PIR trend"
        description="Per-game PIR (valuation) from people.getSeasonStats with a 3-game rolling average."
      >
        <Suspense
          fallback={<Skeleton className="h-[300px] w-full rounded-lg" />}
        >
          <PirTrend
            competition={competition}
            personCode={personCode}
            season={season}
          />
        </Suspense>
      </Section>
    </div>
  )
}
