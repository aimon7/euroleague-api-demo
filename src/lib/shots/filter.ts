import type { ShotClass, ShotPoint, ShotRow } from "./types"

export function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }
  return null
}

export function normalizePlayerId(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase()
}

/** Match Points `idPlayer` to route `personCode` (trim / case / optional P prefix). */
export function shotBelongsToPlayer(shot: ShotRow, personCode: string): boolean {
  const target = normalizePlayerId(personCode)
  const id = normalizePlayerId(shot.idPlayer)
  if (!target || !id) return false
  if (id === target) return true
  if (id === `P${target}` || target === `P${id}`) return true
  const strip = (value: string) => value.replace(/^P/, "").replace(/^0+/, "") || "0"
  return strip(id) === strip(target)
}

function shotAction(shot: ShotRow): string {
  return String(shot.idAction ?? shot.action ?? "")
    .trim()
    .toUpperCase()
}

export function isMake(shot: ShotRow): boolean {
  const action = shotAction(shot)
  if (action.endsWith("M")) return true
  if (action.endsWith("A")) return false
  const points = asNumber(shot.points)
  return points != null && points > 0
}

export function classifyShot(shot: ShotRow): ShotPoint["shotClass"] {
  const action = shotAction(shot)
  if (action.includes("3")) return "3"
  if (action.includes("2")) return "2"
  const points = asNumber(shot.points)
  if (points === 3) return "3"
  if (points === 2) return "2"
  return "other"
}

export function toShotPoint(shot: ShotRow): ShotPoint | null {
  const x = asNumber(shot.coordX)
  const y = asNumber(shot.coordY)
  if (x == null || y == null) return null
  const points = asNumber(shot.points) ?? 0
  return {
    x,
    y,
    made: isMake(shot),
    points,
    zone: String(shot.zone ?? "").trim() || "?",
    shotClass: classifyShot(shot),
  }
}

export function filterPlayerShots(
  shots: readonly ShotRow[],
  personCode: string,
): ShotPoint[] {
  const out: ShotPoint[] = []
  for (const shot of shots) {
    if (!shotBelongsToPlayer(shot, personCode)) continue
    const point = toShotPoint(shot)
    // Drop FTs / non-FG — they pollute heat, scatter, and zone FG%.
    if (point && point.shotClass !== "other") out.push(point)
  }
  return out
}

export function applyShotClass(
  points: readonly ShotPoint[],
  shotClass: ShotClass,
): readonly ShotPoint[] {
  if (shotClass === "all") return points
  return points.filter((p) => p.shotClass === shotClass)
}
