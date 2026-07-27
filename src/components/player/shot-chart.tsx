import { useMemo } from "react"
import { useNavigate } from "@tanstack/react-router"
import type { Competition } from "euroleague-api"

import { QueryError } from "@/components/app/query-error"
import { CourtSvg } from "@/components/player/court-svg"
import { ZoneEfficiencyList } from "@/components/player/zone-efficiency-list"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { usePlayerSeasonShots } from "@/lib/hooks"
import { buildPlayerSearch } from "@/lib/player-search"
import type { PlayerSearch } from "@/lib/player-search"
import { binFgPct, binPps, binShots, BIN_COLS, BIN_ROWS, maxAttempts } from "@/lib/shots/bins"
import { COURT, courtToSvg } from "@/lib/shots/coords"
import { applyShotClass, filterPlayerShots } from "@/lib/shots/filter"
import type { ShotBin, ShotClass, ShotPoint, ShotView } from "@/lib/shots/types"
import { aggregateByZone } from "@/lib/shots/zones"

interface Props {
  competition: Competition
  personCode: string
  season: number
  club?: string
  shotView: ShotView
  shotClass: ShotClass
}

const VIEW_OPTIONS: { value: ShotView; label: string }[] = [
  { value: "frequency", label: "Frequency" },
  { value: "fgPct", label: "FG%" },
  { value: "pps", label: "PPS" },
  { value: "scatter", label: "Make/miss" },
  { value: "zones", label: "Zones" },
]

const CLASS_OPTIONS: { value: ShotClass; label: string }[] = [
  { value: "all", label: "All" },
  { value: "2", label: "2PT" },
  { value: "3", label: "3PT" },
]

export function ShotChart({
  competition,
  personCode,
  season,
  club,
  shotView,
  shotClass,
}: Props) {
  const navigate = useNavigate({ from: "/player/$personCode" })
  const shots = usePlayerSeasonShots(competition, personCode, season)

  const playerShots = useMemo(
    () => (shots.data ? filterPlayerShots(shots.data.shots, personCode) : []),
    [shots.data, personCode],
  )

  const displayShots = useMemo(() => {
    if (shotView === "frequency") return applyShotClass(playerShots, shotClass)
    return playerShots
  }, [playerShots, shotView, shotClass])

  const bins = useMemo(() => binShots(displayShots), [displayShots])
  const zones = useMemo(() => aggregateByZone(playerShots), [playerShots])
  const peak = maxAttempts(bins)

  const patchSearch = (next: Partial<Pick<PlayerSearch, "shotView" | "shotClass">>) => {
    // Preserve scroll: resetScroll alone can race with history subscribers;
    // replace avoids a new history entry for chart filter toggles.
    const y = typeof window !== "undefined" ? window.scrollY : 0
    void navigate({
      replace: true,
      resetScroll: false,
      search: (prev: PlayerSearch) =>
        buildPlayerSearch({
          competition: prev.competition,
          season: prev.season,
          club: prev.club ?? club,
          shotView: next.shotView ?? prev.shotView,
          shotClass: next.shotClass ?? prev.shotClass,
        }),
    }).then(() => {
      if (typeof window !== "undefined" && Math.abs(window.scrollY - y) > 1) {
        window.scrollTo(0, y)
      }
    })
  }

  if (shots.isPending || (shots.data && shots.data.loadedGames === 0 && shots.data.pendingGames > 0)) {
    return <Skeleton className="h-[420px] w-full rounded-lg" />
  }

  if (shots.isError || !shots.data) {
    return <QueryError error={shots.error} onRetry={() => void shots.retry()} />
  }

  const { loadedGames, failedGames, pendingGames, requestedGames } = shots.data

  const loadNotice =
    pendingGames > 0 ? (
      <p className="text-sm text-muted-foreground" role="status">
        Loading shot data — {loadedGames} of {requestedGames} games. Requests are
        paced to respect the EuroLeague API rate limit.
      </p>
    ) : failedGames > 0 ? (
      <PartialLoadNotice
        failedGames={failedGames}
        requestedGames={requestedGames}
        onRetry={() => void shots.retry()}
      />
    ) : null

  if (playerShots.length === 0) {
    return (
      <div className="space-y-3">
        {loadNotice}
        <p className="py-10 text-center text-sm text-muted-foreground" role="status">
          No shot locations for this player in the selected season.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {loadNotice}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <ToggleGroup
          aria-label="Shot chart view"
          value={[shotView]}
          onValueChange={(values) => {
            const next = values[0]
            if (
              next === "frequency" ||
              next === "fgPct" ||
              next === "pps" ||
              next === "scatter" ||
              next === "zones"
            ) {
              patchSearch({ shotView: next })
            }
          }}
          spacing={0}
          variant="outline"
          size="sm"
          className="flex-wrap"
        >
          {VIEW_OPTIONS.map((opt) => (
            <ToggleGroupItem key={opt.value} value={opt.value}>
              {opt.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {shotView === "frequency" ? (
          <ToggleGroup
            aria-label="Filter frequency by shot class"
            value={[shotClass]}
            onValueChange={(values) => {
              const next = values[0]
              if (next === "all" || next === "2" || next === "3") {
                patchSearch({ shotClass: next })
              }
            }}
            spacing={0}
            variant="outline"
            size="sm"
          >
            {CLASS_OPTIONS.map((opt) => (
              <ToggleGroupItem key={opt.value} value={opt.value}>
                {opt.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ) : null}
      </div>

      {shotView === "zones" ? (
        <div className="mx-auto w-full max-w-xl">
          <ZoneEfficiencyList zones={zones} />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <CourtSvg>
            {shotView === "scatter" ? (
              <ScatterLayer points={displayShots} />
            ) : (
              <HeatLayer mode={shotView} bins={bins} peak={peak} />
            )}
          </CourtSvg>
          <ChartLegend mode={shotView} />
          <p className="text-xs text-muted-foreground">
            {displayShots.length} shot{displayShots.length === 1 ? "" : "s"}
            {shotView === "frequency" && shotClass !== "all"
              ? ` · ${shotClass}PT only`
              : null}
          </p>
        </div>
      )}
    </div>
  )
}

function PartialLoadNotice({
  failedGames,
  requestedGames,
  onRetry,
}: {
  failedGames: number
  requestedGames: number
  onRetry: () => void
}) {
  return (
    <p className="text-sm text-muted-foreground" role="status">
      Loaded {requestedGames - failedGames} of {requestedGames} games — {failedGames}{" "}
      couldn&apos;t be loaded. Totals may be incomplete.{" "}
      <button
        type="button"
        className="underline underline-offset-2 hover:text-foreground"
        onClick={onRetry}
      >
        Retry
      </button>
    </p>
  )
}

/** Half the width/height of a miss cross, in court SVG units (make radius is 14). */
const MISS_ARM = 12

function ScatterLayer({ points }: { points: readonly ShotPoint[] }) {
  return (
    <g>
      {points.map((p, i) => {
        const { sx, sy } = courtToSvg(p.x, p.y)
        if (!p.made) {
          return (
            <path
              key={`${p.x}-${p.y}-${i}`}
              d={`M ${sx - MISS_ARM} ${sy - MISS_ARM} L ${sx + MISS_ARM} ${sy + MISS_ARM} M ${sx - MISS_ARM} ${sy + MISS_ARM} L ${sx + MISS_ARM} ${sy - MISS_ARM}`}
              className="stroke-rose-500 dark:stroke-rose-400"
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
              opacity={0.85}
            />
          )
        }
        return (
          <circle
            key={`${p.x}-${p.y}-${i}`}
            cx={sx}
            cy={sy}
            r={14}
            className="fill-chart-2"
            opacity={0.85}
          />
        )
      })}
    </g>
  )
}

function HeatLayer({
  mode,
  bins,
  peak,
}: {
  mode: "frequency" | "fgPct" | "pps"
  bins: readonly ShotBin[]
  peak: number
}) {
  const cellW = (COURT.xMax - COURT.xMin) / BIN_COLS
  const cellH = (COURT.yMax - COURT.yMin) / BIN_ROWS

  return (
    <g>
      {bins.map((bin) => {
        const { sx, sy } = courtToSvg(bin.x - cellW / 2, bin.y + cellH / 2)
        const w = cellW
        const h = cellH
        const fill = binFill(mode, bin, peak)
        if (!fill) return null
        return (
          <rect
            key={`${bin.col}-${bin.row}`}
            x={sx}
            y={sy}
            width={w}
            height={h}
            fill={fill}
            stroke="none"
            rx={8}
          />
        )
      })}
    </g>
  )
}

function binFill(
  mode: "frequency" | "fgPct" | "pps",
  bin: ShotBin,
  peak: number,
): string | null {
  if (bin.attempts === 0) return null
  if (mode === "frequency") {
    const t = peak > 0 ? bin.attempts / peak : 0
    return `color-mix(in oklch, var(--chart-2) ${Math.round(25 + t * 75)}%, transparent)`
  }
  if (mode === "fgPct") {
    const pct = binFgPct(bin)
    if (pct == null) return null
    const t = Math.min(1, Math.max(0, pct / 70))
    return `color-mix(in oklch, var(--chart-3) ${Math.round(30 + t * 70)}%, var(--muted))`
  }
  const pps = binPps(bin)
  if (pps == null) return null
  const t = Math.min(1, Math.max(0, pps / 2.5))
  return `color-mix(in oklch, var(--chart-4) ${Math.round(30 + t * 70)}%, var(--muted))`
}

function ChartLegend({ mode }: { mode: ShotView }) {
  if (mode === "zones") return null
  if (mode === "scatter") {
    return (
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-chart-2" /> Make
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg
            viewBox="0 0 10 10"
            className="size-2.5 stroke-rose-500 dark:stroke-rose-400"
            aria-hidden="true"
          >
            <path d="M1.5 1.5 L8.5 8.5 M1.5 8.5 L8.5 1.5" strokeWidth={2.5} strokeLinecap="round" fill="none" />
          </svg>{" "}
          Miss
        </span>
      </div>
    )
  }
  const label =
    mode === "frequency"
      ? "Lower → higher frequency"
      : mode === "fgPct"
        ? "Lower → higher FG%"
        : "Lower → higher points/shot"
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="h-2 w-40 rounded-full"
        style={{
          background:
            mode === "frequency"
              ? "linear-gradient(to right, color-mix(in oklch, var(--chart-2) 25%, transparent), var(--chart-2))"
              : mode === "fgPct"
                ? "linear-gradient(to right, var(--muted), var(--chart-3))"
                : "linear-gradient(to right, var(--muted), var(--chart-4))",
        }}
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}
