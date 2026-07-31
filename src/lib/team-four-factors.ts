import type { AdvancedStat, StatSource } from "./advanced"

const FACTORS = [
  { key: "efg", label: "eFG%" },
  { key: "tov", label: "TOV%" },
  { key: "oreb", label: "OREB%" },
  { key: "ftr", label: "FT rate" },
] as const

export interface TeamFourFactor {
  key: (typeof FACTORS)[number]["key"]
  label: string
  team: number | null
  opponent: number | null
  teamSource: StatSource | null
}

function asPercent(stat: AdvancedStat | undefined): number | null {
  if (stat?.value == null || !Number.isFinite(stat.value)) return null
  if (stat.format === "ratio" && Math.abs(stat.value) <= 1) {
    return stat.value * 100
  }
  return stat.value
}

export function teamFourFactors(
  teamStats: readonly AdvancedStat[],
  opponentStats: readonly AdvancedStat[]
): TeamFourFactor[] {
  const teamByKey = new Map(teamStats.map((stat) => [stat.key, stat]))
  const opponentByKey = new Map(opponentStats.map((stat) => [stat.key, stat]))

  return FACTORS.map(({ key, label }) => {
    const teamStat = teamByKey.get(key)
    return {
      key,
      label,
      team: asPercent(teamStat),
      opponent: asPercent(opponentByKey.get(key)),
      teamSource: teamStat?.source ?? null,
    }
  })
}
