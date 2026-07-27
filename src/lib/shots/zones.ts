import { inferZoneCode, zoneLabel } from "./zone-labels"
import type { ShotPoint, ZoneAgg } from "./types"

/**
 * Aggregate FG attempts by API zone (A–J).
 * Skips free throws / non-FG (`shotClass === "other"`) — those often lack ZONE.
 * Empty ZONE is inferred from coordinates so bars never show "Unknown".
 */
export function aggregateByZone(points: readonly ShotPoint[]): ZoneAgg[] {
  const map = new Map<
    string,
    { attempts: number; makes: number; sumX: number; sumY: number }
  >()

  for (const p of points) {
    if (p.shotClass === "other") continue
    const raw = (p.zone || "?").trim().toUpperCase() || "?"
    const zone = raw === "?" ? inferZoneCode(p.x, p.y) : raw
    const cur = map.get(zone) ?? { attempts: 0, makes: 0, sumX: 0, sumY: 0 }
    cur.attempts += 1
    if (p.made) cur.makes += 1
    cur.sumX += p.x
    cur.sumY += p.y
    map.set(zone, cur)
  }

  return [...map.entries()]
    .map(([zone, { attempts, makes, sumX, sumY }]) => {
      const avgX = attempts > 0 ? sumX / attempts : 0
      const avgY = attempts > 0 ? sumY / attempts : 0
      return {
        zone,
        label: zoneLabel(zone, avgX, avgY),
        attempts,
        makes,
        fgPct: attempts > 0 ? (100 * makes) / attempts : null,
      }
    })
    .sort((a, b) => b.attempts - a.attempts || a.label.localeCompare(b.label))
}
