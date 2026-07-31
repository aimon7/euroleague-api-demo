import { CalculatorIcon } from "@phosphor-icons/react"

import type { ZoneAgg } from "@/lib/shots/types"

/** FG% tone: hot / average / cold. */
function fgPctClass(fgPct: number | null): string {
  if (fgPct == null) return "text-muted-foreground"
  if (fgPct >= 55) return "text-emerald-600 dark:text-emerald-400"
  if (fgPct >= 40) return "text-amber-600 dark:text-amber-400"
  return "text-rose-600 dark:text-rose-400"
}

/**
 * Zone efficiency panel — one row per court zone, sorted by attempt volume.
 * Mirrors scouting-report style: makes/attempts, share of attempts, FG%.
 */
export function ZoneEfficiencyList({ zones }: { zones: ZoneAgg[] }) {
  if (zones.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground" role="status">
        No zone data for this player this season.
      </p>
    )
  }

  const totalAttempts = zones.reduce((sum, z) => sum + z.attempts, 0)

  return (
    <div>
      <div className="pb-1">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">Zone efficiency</h4>
          <span className="inline-flex items-center gap-0.5 text-[0.625rem] font-medium uppercase tracking-wide text-muted-foreground">
            <CalculatorIcon className="size-2.5" />
            Calculated
          </span>
        </div>
        <p className="text-xs text-muted-foreground">Field-goal attempts only</p>
      </div>
      <ul className="divide-y divide-border">
        {zones.map((z) => {
          const share = totalAttempts > 0 ? (100 * z.attempts) / totalAttempts : 0
          return (
            <li
              key={z.zone}
              className="flex items-center justify-between gap-4 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{z.label}</p>
                <p className="text-xs text-muted-foreground">
                  {z.makes}/{z.attempts} · {share.toFixed(1)}% of attempts
                </p>
              </div>
              <span
                className={`shrink-0 text-sm font-semibold tabular-nums ${fgPctClass(z.fgPct)}`}
              >
                {z.fgPct == null ? "—" : `${z.fgPct.toFixed(1)}%`}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
