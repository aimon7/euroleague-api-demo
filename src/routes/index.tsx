import { createFileRoute, Link, useNavigate } from "@tanstack/react-router"

import { useAppSearch } from "@/lib/search"
import type { LandingSearch } from "@/lib/landing-search"
import {
  buildLandingSearch,
  landingSearchSchema,
  landingTab,
} from "@/lib/landing-search"
import { COMPETITION_LABELS } from "@/lib/euroleague"
import { buildPageHead, SDK_NPM_URL } from "@/lib/site-meta"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"
import { ClubsGrid } from "@/components/landing/clubs-grid"
import { StandingsTable } from "@/components/landing/standings-table"

const heroLogoUrl = `${import.meta.env.BASE_URL}logo-hero.jpg`

export const Route = createFileRoute("/")({
  validateSearch: landingSearchSchema,
  head: () =>
    buildPageHead({
      title: "EuroLeague API Demo",
      description:
        "Live typed dashboard built with euroleague-api — browse clubs, standings, and player analytics directly in the browser.",
      path: "",
    }),
  component: Landing,
})

function Landing() {
  const search = Route.useSearch()
  const { competition, season } = useAppSearch()
  const navigate = useNavigate({ from: "/" })

  const setTab = (value: string) => {
    void navigate({
      search: (prev: LandingSearch) =>
        buildLandingSearch({
          competition: prev.competition,
          season: prev.season,
          tab: value === "standings" ? "standings" : undefined,
        }),
    })
  }

  return (
    <div className="space-y-6">
      <section className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
        <div className="space-y-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            SDK example app
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            {COMPETITION_LABELS[competition]}, fully typed.
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            This page is a working reference app for{" "}
            <span className="font-medium text-foreground">euroleague-api</span>.
            Every club, standing, roster, and chart below is fetched with the
            SDK directly in your browser — no backend, no proxy. Use it as proof
            that the package can power a real dashboard.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={SDK_NPM_URL}
              target="_blank"
              rel="noreferrer"
              className={cn(buttonVariants({ size: "sm" }))}
            >
              Install SDK
            </a>
            <Link
              to="/docs"
              search={{ competition, season }}
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" })
              )}
            >
              Docs & recipes
            </Link>
            <Link
              to="/docs"
              search={{ competition, season, tab: "playground" }}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Open playground
            </Link>
          </div>
        </div>
        <div className="mx-auto w-fit shrink-0 sm:mx-0">
          <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
            <img
              src={heroLogoUrl}
              alt=""
              aria-hidden
              width={512}
              height={512}
              fetchPriority="high"
              decoding="async"
              className="block size-48 object-contain sm:size-64"
            />
          </div>
        </div>
      </section>

      <Tabs
        value={landingTab(search)}
        onValueChange={setTab}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="clubs">Clubs</TabsTrigger>
          <TabsTrigger value="standings">Standings</TabsTrigger>
        </TabsList>
        <TabsContent value="clubs">
          <ClubsGrid competition={competition} season={season} />
        </TabsContent>
        <TabsContent value="standings">
          <StandingsTable competition={competition} season={season} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
