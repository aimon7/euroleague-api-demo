export type ScoringShareKey = "twoPoint" | "threePoint" | "freeThrow"

export interface ScoringShare {
  key: ScoringShareKey
  label: string
  value: number | null
}

export interface PlayerScoringShares {
  pointsMix: ScoringShare[]
  shotSelection: ScoringShare[]
  attemptShares: ScoringShare[]
  makeShares: ScoringShare[]
}

type ApiRow = Record<string, unknown> | undefined

function apiPercentage(value: unknown): number | null {
  if (value == null || value === "") return null

  const normalized = typeof value === "string" ? value.replace("%", "").trim() : value
  if (normalized === "") return null

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

function share(
  row: ApiRow,
  key: ScoringShareKey,
  label: string,
  apiKey: string,
): ScoringShare {
  return { key, label, value: apiPercentage(row?.[apiKey]) }
}

/** Normalize the scoring endpoint's percentage strings into chart-ready groups. */
export function playerScoringShares(row: ApiRow): PlayerScoringShares {
  return {
    pointsMix: [
      share(row, "twoPoint", "2-point", "pointsFromTwoPointersPercentage"),
      share(row, "threePoint", "3-point", "pointsFromThreePointersPercentage"),
      share(row, "freeThrow", "Free throws", "pointsFromFreeThrowsPercentage"),
    ],
    shotSelection: [
      share(row, "twoPoint", "2-point attempts", "twoPointRate"),
      share(row, "threePoint", "3-point attempts", "threePointRate"),
    ],
    attemptShares: [
      share(row, "twoPoint", "2PA", "twoPointAttemptsShare"),
      share(row, "threePoint", "3PA", "threePointAttemptsShare"),
      share(row, "freeThrow", "FTA", "freeThrowsAttemptsShare"),
    ],
    makeShares: [
      share(row, "twoPoint", "2PM", "twoPointersMadeShare"),
      share(row, "threePoint", "3PM", "threePointersMadeShare"),
      share(row, "freeThrow", "FTM", "freeThrowsMadeShare"),
    ],
  }
}
