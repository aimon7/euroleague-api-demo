/** Minimal shape of a normalized `shots` / Points row. */
export interface ShotRow {
  coordX?: number | string | null
  coordY?: number | string | null
  zone?: string | null
  idAction?: string | null
  action?: string | null
  points?: number | string | null
  idPlayer?: string | null
  player?: string | null
  team?: string | null
  numAnot?: number | string | null
}

export type ShotView = "frequency" | "fgPct" | "pps" | "scatter" | "zones"
export type ShotClass = "all" | "2" | "3"

export interface ShotPoint {
  x: number
  y: number
  made: boolean
  points: number
  zone: string
  shotClass: "2" | "3" | "other"
}

export interface ShotBin {
  col: number
  row: number
  /** Court cm — bin center */
  x: number
  y: number
  attempts: number
  makes: number
  pointsSum: number
}

export interface ZoneAgg {
  /** API zone letter (A–J) or "?" */
  zone: string
  /** Human-readable court zone */
  label: string
  attempts: number
  makes: number
  fgPct: number | null
}
