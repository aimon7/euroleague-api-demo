import type { AdvancedStat } from "@/lib/advanced"
import { teamFourFactors } from "@/lib/team-four-factors"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  useChartPrimitives,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"

const chartConfig = {
  team: { label: "Team", color: "var(--chart-2)" },
  opponent: { label: "Opponents", color: "var(--chart-3)" },
} satisfies ChartConfig

const X_DOMAIN: [number, (max: number) => number] = [
  0,
  (max) => Math.max(60, Math.ceil(max / 10) * 10),
]

interface TeamFourFactorsChartProps {
  teamStats: AdvancedStat[]
  opponentStats: AdvancedStat[]
}

export function TeamFourFactorsChart({
  teamStats,
  opponentStats,
}: TeamFourFactorsChartProps) {
  const data = teamFourFactors(teamStats, opponentStats)

  return (
    <div className="space-y-2">
      <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
        <TeamFourFactorsPlot data={data} />
      </ChartContainer>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Opponent values are calculated from season totals.
      </p>
      <ul
        aria-label="Team Four Factors sources"
        className="flex flex-wrap gap-1.5"
      >
        {data.map((factor) => (
          <li
            key={factor.key}
            className="rounded-md border px-1.5 py-0.5 text-[0.625rem] text-muted-foreground"
          >
            {factor.label} · {formatSource(factor.teamSource)}
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <caption>Team and opponent Four Factors percentages</caption>
        <thead>
          <tr>
            <th scope="col">Factor</th>
            <th scope="col">Team</th>
            <th scope="col">Opponents</th>
            <th scope="col">Team source</th>
          </tr>
        </thead>
        <tbody>
          {data.map((factor) => (
            <tr key={factor.key}>
              <th scope="row">{factor.label}</th>
              <td>{formatPercent(factor.team)}</td>
              <td>{formatPercent(factor.opponent)}</td>
              <td>{formatSource(factor.teamSource)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TeamFourFactorsPlot({
  data,
}: {
  data: ReturnType<typeof teamFourFactors>
}) {
  const { Bar, BarChart, CartesianGrid, XAxis, YAxis } = useChartPrimitives()

  return (
    <BarChart
      accessibilityLayer
      data={data}
      layout="vertical"
      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
    >
      <CartesianGrid horizontal={false} />
      <XAxis
        type="number"
        domain={X_DOMAIN}
        tickLine={false}
        axisLine={false}
        tickMargin={4}
        tickFormatter={(value: number) => `${value}%`}
      />
      <YAxis
        type="category"
        dataKey="label"
        tickLine={false}
        axisLine={false}
        width={58}
        tickMargin={8}
      />
      <ChartTooltip
        cursor={false}
        content={
          <ChartTooltipContent
            formatter={(value, name) => (
              <>
                <span className="text-muted-foreground">
                  {chartConfig[name as keyof typeof chartConfig].label}
                </span>
                <span className="ml-auto font-mono font-medium text-foreground tabular-nums">
                  {formatPercent(typeof value === "number" ? value : null)}
                </span>
              </>
            )}
          />
        }
      />
      <ChartLegend content={<ChartLegendContent />} />
      <Bar
        dataKey="team"
        fill="var(--color-team)"
        radius={[0, 4, 4, 0]}
        maxBarSize={14}
        isAnimationActive={false}
      />
      <Bar
        dataKey="opponent"
        fill="var(--color-opponent)"
        radius={[0, 4, 4, 0]}
        maxBarSize={14}
        isAnimationActive={false}
      />
    </BarChart>
  )
}

function formatPercent(value: number | null): string {
  return value == null ? "Unavailable" : `${value.toFixed(1)}%`
}

function formatSource(source: AdvancedStat["source"] | null): string {
  if (source == null) return "Unavailable"
  return source === "api" ? "From API" : "Calculated"
}
