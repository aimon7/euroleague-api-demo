import { COURT } from "./coords"
import type { ShotBin, ShotPoint } from "./types"

export const BIN_COLS = 24
export const BIN_ROWS = 22

export function binShots(
  points: readonly ShotPoint[],
  cols = BIN_COLS,
  rows = BIN_ROWS,
): ShotBin[] {
  const cellW = (COURT.xMax - COURT.xMin) / cols
  const cellH = (COURT.yMax - COURT.yMin) / rows
  const map = new Map<string, ShotBin>()

  for (const p of points) {
    if (p.x < COURT.xMin || p.x > COURT.xMax) continue
    if (p.y < COURT.yMin || p.y > COURT.yMax) continue
    const col = Math.min(cols - 1, Math.max(0, Math.floor((p.x - COURT.xMin) / cellW)))
    const row = Math.min(rows - 1, Math.max(0, Math.floor((p.y - COURT.yMin) / cellH)))
    const key = `${col},${row}`
    let bin = map.get(key)
    if (!bin) {
      bin = {
        col,
        row,
        x: COURT.xMin + (col + 0.5) * cellW,
        y: COURT.yMin + (row + 0.5) * cellH,
        attempts: 0,
        makes: 0,
        pointsSum: 0,
      }
      map.set(key, bin)
    }
    bin.attempts += 1
    if (p.made) bin.makes += 1
    bin.pointsSum += p.points
  }

  return [...map.values()]
}

export function binFgPct(bin: ShotBin): number | null {
  if (bin.attempts === 0) return null
  return (100 * bin.makes) / bin.attempts
}

export function binPps(bin: ShotBin): number | null {
  if (bin.attempts === 0) return null
  return bin.pointsSum / bin.attempts
}

export function maxAttempts(bins: readonly ShotBin[]): number {
  let max = 0
  for (const b of bins) if (b.attempts > max) max = b.attempts
  return max
}
