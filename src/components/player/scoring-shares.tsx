import type { Competition } from "euroleague-api"

import { usePlayerStats } from "@/lib/hooks"
import { findPlayerStatRow } from "@/lib/mappers"
import { playerScoringShares } from "@/lib/player-scoring-shares"
import type { ScoringShare, ScoringShareKey } from "@/lib/player-scoring-shares"
import { QueryError } from "@/components/app/query-error"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  useChartPrimitives,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"

interface Props {
  competition: Competition
  personCode: string
  season: number
}

type CompleteShare = ScoringShare & { value: number }

const SHARE_COLORS: Record<ScoringShareKey, string> = {
  twoPoint: "var(--chart-2)",
  threePoint: "var(--chart-3)",
  freeThrow: "var(--chart-1)",
}

const chartConfig = {
  twoPoint: { label: "2-point", color: SHARE_COLORS.twoPoint },
  threePoint: { label: "3-point", color: SHARE_COLORS.threePoint },
  freeThrow: { label: "Free throws", color: SHARE_COLORS.freeThrow },
} satisfies ChartConfig

function completeGroup(shares: ScoringShare[]): CompleteShare[] | null {
  if (shares.some((share) => share.value == null)) return null

  const complete = shares as CompleteShare[]
  return complete.some((share) => share.value > 0) ? complete : null
}

function formatPercentage(value: number | null): string {
  return value == null ? "—" : `${value.toFixed(1)}%`
}

function SourceHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-sm font-medium">{children}</h3>
      <Badge variant="secondary">From API</Badge>
    </div>
  )
}

function PointsMix({ shares }: { shares: ScoringShare[] }) {
  const data = completeGroup(shares)

  return (
    <div className="space-y-3">
      <SourceHeading>Points mix</SourceHeading>
      <p className="text-xs text-muted-foreground">
        Share of the player&apos;s points from each scoring source.
      </p>
      {data ? (
        <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_9rem] lg:grid-cols-1 xl:grid-cols-[minmax(0,1fr)_9rem]">
          <ChartContainer
            config={chartConfig}
            className="mx-auto aspect-square h-52 w-full max-w-64"
          >
            <PointsMixChart data={data} />
          </ChartContainer>
          <dl className="grid grid-cols-3 gap-2 sm:grid-cols-1 lg:grid-cols-3 xl:grid-cols-1">
            {data.map((share) => (
              <div key={share.key} className="flex items-start gap-2">
                <span
                  aria-hidden
                  className="mt-0.5 size-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: SHARE_COLORS[share.key] }}
                />
                <div className="min-w-0">
                  <dt className="text-xs leading-tight text-muted-foreground">
                    {share.label}
                  </dt>
                  <dd className="font-heading font-semibold tabular-nums">
                    {formatPercentage(share.value)}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          A complete points mix is not available for this player.
        </p>
      )}
    </div>
  )
}

function PointsMixChart({ data }: { data: CompleteShare[] }) {
  const { Cell, Pie, PieChart } = useChartPrimitives()

  return (
    <PieChart aria-hidden accessibilityLayer={false}>
      <ChartTooltip
        content={
          <ChartTooltipContent
            hideLabel
            formatter={(value, name) => (
              <>
                <span className="text-muted-foreground">{name}</span>
                <span className="ml-auto font-mono font-medium tabular-nums">
                  {Number(value).toFixed(1)}%
                </span>
              </>
            )}
          />
        }
      />
      <Pie
        data={data}
        dataKey="value"
        nameKey="label"
        innerRadius={54}
        outerRadius={86}
        paddingAngle={2}
        strokeWidth={2}
        isAnimationActive={false}
      >
        {data.map((share) => (
          <Cell key={share.key} fill={`var(--color-${share.key})`} />
        ))}
      </Pie>
    </PieChart>
  )
}

function ShotSelection({ shares }: { shares: ScoringShare[] }) {
  const data = completeGroup(shares)
  const total = data?.reduce((sum, share) => sum + share.value, 0) ?? 0

  return (
    <div className="space-y-3">
      <SourceHeading>Shot selection</SourceHeading>
      <p className="text-xs text-muted-foreground">
        How field-goal attempts split between 2-point and 3-point shots.
      </p>
      {data ? (
        <>
          <div
            role="img"
            aria-label={data
              .map((share) => `${share.label} ${formatPercentage(share.value)}`)
              .join(", ")}
            className="flex h-3 overflow-hidden rounded-full bg-muted"
          >
            {data.map((share) => (
              <span
                key={share.key}
                className="h-full"
                style={{
                  backgroundColor: SHARE_COLORS[share.key],
                  width: `${(share.value / total) * 100}%`,
                }}
              />
            ))}
          </div>
          <dl className="grid grid-cols-2 gap-3">
            {data.map((share) => (
              <div key={share.key}>
                <dt className="text-xs text-muted-foreground">{share.label}</dt>
                <dd className="font-heading text-xl font-semibold tabular-nums">
                  {formatPercentage(share.value)}
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Shot selection is unavailable.</p>
      )}
    </div>
  )
}

function VolumeGroup({
  title,
  shares,
}: {
  title: string
  shares: ScoringShare[]
}) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-medium text-muted-foreground">{title}</h4>
      <dl className="grid grid-cols-3 gap-2">
        {shares.map((share) => (
          <div key={share.key} className="rounded-lg bg-muted p-3">
            <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
              {share.label}
            </dt>
            <dd className="font-heading mt-1 text-lg font-semibold tabular-nums">
              {formatPercentage(share.value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function ScoringShares({ competition, personCode, season }: Props) {
  const scoring = usePlayerStats(competition, season, "scoring", "Accumulated")

  if (scoring.isPending) {
    return <Skeleton className="h-90 w-full rounded-lg" />
  }

  if (scoring.isError) {
    return <QueryError error={scoring.error} onRetry={() => void scoring.refetch()} />
  }

  const row = findPlayerStatRow(scoring.data, personCode)
  if (!row) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        No scoring API row is available for this player in the selected season.
      </p>
    )
  }

  const shares = playerScoringShares(row)

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <PointsMix shares={shares.pointsMix} />
      <div className="space-y-6">
        <ShotSelection shares={shares.shotSelection} />
        <div className="space-y-3">
          <SourceHeading>Share of team volume</SourceHeading>
          <p className="text-xs text-muted-foreground">
            The player&apos;s share of the team&apos;s attempts and makes by shot type.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <VolumeGroup title="Attempts" shares={shares.attemptShares} />
            <VolumeGroup title="Makes" shares={shares.makeShares} />
          </div>
        </div>
      </div>
    </div>
  )
}
