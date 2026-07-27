import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  useChartPrimitives,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { zoneTickLabel } from "@/lib/shots/zone-labels"
import type { ZoneAgg } from "@/lib/shots/types"

const chartConfig = {
  attempts: { label: "Attempts", color: "var(--chart-2)" },
} satisfies ChartConfig

export function ShotZoneBars({ zones }: { zones: ZoneAgg[] }) {
  if (zones.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground" role="status">
        No zone data for this player this season.
      </p>
    )
  }

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-[360px] w-full">
      <ZoneBarsBody zones={zones} />
    </ChartContainer>
  )
}

function ZoneBarsBody({ zones }: { zones: ZoneAgg[] }) {
  const { Bar, BarChart, CartesianGrid, XAxis, YAxis } = useChartPrimitives()

  return (
    <BarChart
      data={zones}
      margin={{ top: 8, right: 8, left: 0, bottom: 48 }}
    >
      <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border" />
      <XAxis
        dataKey="label"
        tickLine={false}
        axisLine={false}
        fontSize={11}
        interval={0}
        angle={-28}
        textAnchor="end"
        height={60}
        tickFormatter={(value: string) => zoneTickLabel(value)}
      />
      <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
      <ChartTooltip
        content={
          <ChartTooltipContent
            labelKey="label"
            formatter={(value, name, item) => {
              const row = item.payload as ZoneAgg
              if (name === "attempts") {
                const pct = row.fgPct
                const pctLabel = pct == null ? "—" : `${pct.toFixed(1)}%`
                return [`${value} · ${pctLabel} FG% (${row.zone})`, "Attempts"]
              }
              return [String(value), String(name)]
            }}
          />
        }
      />
      <Bar dataKey="attempts" fill="var(--color-attempts)" radius={4} name="attempts" />
    </BarChart>
  )
}
