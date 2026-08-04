import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CodeSnippet } from "@/components/docs/code-snippet"
import { CompatibilityStrip } from "@/components/docs/compatibility-strip"
import { RecipesPanel } from "@/components/docs/recipes-panel"
import { RESOURCE_NAMES } from "@/lib/docs/types"
import type { ResourceName } from "@/lib/docs/types"
import type { AppSearch } from "@/lib/search"
import { SDK_REPO_URL } from "@/lib/site-meta"

const RESOURCE_SUMMARY: Record<(typeof RESOURCE_NAMES)[number], string> = {
  boxscore: "getGame, getPlayerStats, getQuarterScores, …",
  clubs: "list, get, getRoster, getLogo",
  competitions: "list, get",
  gameMetadata: "getGame, getRound, getSeason, getSeasons",
  games: "getReport, getStats, getTeamsComparison, …",
  people: "getProfile, getSeasonStats, getCareerStats, …",
  phases: "list, get",
  playByPlay: "getGame, getLineups, …",
  players: "getStats, getLeaders, getStatsRange, …",
  rounds: "list, get",
  schedule: "getSeason, getRound, getSeasons",
  seasons: "list, get",
  shots: "getGame, getRound, getSeason, getSeasons",
  standings: "getRound",
  teams: "getStats, getLeaders, getStatsRange, …",
}

const INSTALL_SNIPPET = "npm install euroleague-api"

const QUICK_START_SNIPPET = `import { EuroleagueClient } from "euroleague-api"

const client = new EuroleagueClient({ competition: "euroleague" })

const stats = await client.players.getStats({
  season: 2025,
  type: "traditional",
  mode: "PerGame",
})`

const BROWSER_FETCH_SNIPPET = `function browserFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers)
  headers.delete("accept") // avoid poisoned CORS cache on Accept: application/json
  return globalThis.fetch(input, { ...init, headers })
}

const client = new EuroleagueClient({
  competition: "euroleague",
  fetch: browserFetch,
  retry: { retries: 2 },
})`

type GuidePanelProps = {
  competition: AppSearch["competition"]
  season: number
  onOpenPlayground: (resource: ResourceName, method: string) => void
}

export function GuidePanel({
  competition,
  season,
  onOpenPlayground,
}: GuidePanelProps) {
  return (
    <div className="space-y-6">
      <CompatibilityStrip />

      <section className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          euroleague-api SDK
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          A strongly-typed TypeScript client for the public EuroLeague and
          EuroCup APIs. This demo runs the SDK directly in the browser — no
          backend or proxy required.
        </p>
      </section>

      <RecipesPanel
        competition={competition}
        season={season}
        onOpenPlayground={onOpenPlayground}
      />

      <Card>
        <CardHeader>
          <CardTitle>Install</CardTitle>
        </CardHeader>
        <CardContent>
          <CodeSnippet code={INSTALL_SNIPPET} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quick start</CardTitle>
        </CardHeader>
        <CardContent>
          <CodeSnippet code={QUICK_START_SNIPPET} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Browser integration</CardTitle>
          <CardDescription>
            In browsers, drop the forced <code>Accept: application/json</code>{" "}
            header so Cloudflare serves the CORS-healthy cache variant. This
            demo uses the pattern in <code>src/lib/euroleague.ts</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CodeSnippet code={BROWSER_FETCH_SNIPPET} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Client options</CardTitle>
          <CardDescription>
            Configure competition, timeouts, rate-limit-aware retries, live-feed
            pacing, and a custom fetch implementation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <pre className="overflow-x-auto rounded-lg bg-muted/50 p-4 text-sm leading-relaxed">
            <code>{`const client = new EuroleagueClient({
  competition: "euroleague", // or "eurocup"
  timeoutMs: 60_000,
  retry: {
    retries: 2,
    baseDelayMs: 500,
    maxDelayMs: 10_000,
    jitter: true,
  },
  liveFeedIntervalMs: 250,
  fetch: customFetch,
})`}</code>
          </pre>
          <p className="text-sm text-muted-foreground">
            Live-feed pacing applies to <code>live.euroleague.net</code>.
            Standard API hosts are not paced.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resources</CardTitle>
          <CardDescription>
            Fifteen namespaced resources on <code>EuroleagueClient</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Resource</TableHead>
                <TableHead>Key methods</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {RESOURCE_NAMES.map((resource) => (
                <TableRow key={resource}>
                  <TableCell className="font-mono text-xs">
                    client.{resource}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {RESOURCE_SUMMARY[resource]}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Errors</CardTitle>
          <CardDescription>
            The SDK exports typed errors for HTTP, network, timeout, schema, and
            validation failures.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Import from <code>euroleague-api</code>:{" "}
            <code>EuroleagueApiError</code>, <code>EuroleagueNetworkError</code>
            , <code>EuroleagueTimeoutError</code>,{" "}
            <code>EuroleagueSchemaError</code>,{" "}
            <code>EuroleagueValidationError</code>.
          </p>
          <p>
            For rate-limited responses,{" "}
            <code>EuroleagueApiError.retryAfterMs</code> exposes the parsed{" "}
            <code>Retry-After</code> delay when the server provides one.
          </p>
          <p>
            Use the <strong>Playground</strong> tab to trigger real API calls
            and inspect responses. For TanStack Query patterns used in this
            demo, see <code>src/lib/hooks.ts</code> in the repository.
          </p>
          <p>
            <a
              className="underline underline-offset-2"
              href={SDK_REPO_URL}
              target="_blank"
              rel="noreferrer"
            >
              SDK source on GitHub
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
