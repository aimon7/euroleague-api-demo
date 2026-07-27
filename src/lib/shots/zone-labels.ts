/**
 * EuroLeague Points `ZONE` letters A–J.
 * Mid-range = D–G (giasemidis / community); H–I are side threes (corners when Y low); paint/rim = A–C.
 * Left/right refined from the zone’s mean shot coordinates.
 * Missing ZONE is inferred from court position (cm, basket at 0,0).
 */

export type ZoneSide = "left" | "center" | "right"

/** FIBA 3pt distance from basket center (cm). */
const THREE_R = 675
const PAINT_HALF = 245

export function zoneSide(avgX: number): ZoneSide {
  if (avgX < -150) return "left"
  if (avgX > 150) return "right"
  return "center"
}

/** Human-readable court region from coordinates (no API letter). */
export function labelFromPosition(x: number, y: number): string {
  const side = zoneSide(x)
  const dist = Math.hypot(x, y)

  if (dist >= THREE_R - 20) {
    if (y < 200 && Math.abs(x) > 400) {
      return side === "left" ? "Left corner 3" : "Right corner 3"
    }
    if (side === "center") return "Above the break 3"
    return side === "left" ? "Left wing 3" : "Right wing 3"
  }

  if (dist < 200) return "At rim"

  if (Math.abs(x) <= PAINT_HALF && y < 520) {
    if (side === "center") return "In the paint"
    return side === "left" ? "Paint (left)" : "Paint (right)"
  }

  if (side === "left") return "Mid-range (left)"
  if (side === "right") return "Mid-range (right)"
  return "Mid-range"
}

/**
 * Map empty API ZONE onto A–J from coordinates so aggregation stays consistent.
 * Approximate community layout — not official EuroLeague polygons.
 */
export function inferZoneCode(x: number, y: number): string {
  const side = zoneSide(x)
  const dist = Math.hypot(x, y)

  if (dist >= THREE_R - 20) {
    if (y < 200 && Math.abs(x) > 400) return side === "left" ? "H" : "I"
    if (side === "center") return "J"
    return side === "left" ? "H" : "I"
  }

  if (dist < 200) return "A"

  if (Math.abs(x) <= PAINT_HALF && y < 520) {
    if (side === "left") return "B"
    if (side === "right") return "C"
    return "A"
  }

  if (side === "left") return y >= 400 ? "D" : "F"
  if (side === "right") return y >= 400 ? "G" : "E"
  return "E"
}

/** Human-readable label for an API zone letter, given the zone’s mean court position (cm). */
export function zoneLabel(zone: string, avgX: number, avgY: number): string {
  const code = zone.trim().toUpperCase() || "?"
  if (code === "?") return labelFromPosition(avgX, avgY)

  const side = zoneSide(avgX)
  const dist = Math.hypot(avgX, avgY)
  let name: string

  if ("ABC".includes(code)) {
    if (dist < 200) name = "At rim"
    else if (side === "center") name = "In the paint"
    else name = side === "left" ? "Paint (left)" : "Paint (right)"
  } else if ("DEFG".includes(code)) {
    if (side === "left") name = "Mid-range (left)"
    else if (side === "right") name = "Mid-range (right)"
    else name = "Mid-range"
  } else if ("HIJ".includes(code)) {
    if (avgY < 200 && Math.abs(avgX) > 400) {
      name = side === "left" ? "Left corner 3" : "Right corner 3"
    } else if (side === "center" || code === "J") {
      name = "Above the break 3"
    } else {
      name = side === "left" ? "Left wing 3" : "Right wing 3"
    }
  } else {
    // Unknown letter — fall back to geometry rather than "Zone Z"
    return labelFromPosition(avgX, avgY)
  }

  // Keep API letter so duplicate semantic labels stay distinct on the chart.
  return `${name} (${code})`
}

/** Short tick label for crowded bar charts. */
export function zoneTickLabel(label: string): string {
  return label
    .replace("Mid-range", "Mid")
    .replace("Above the break 3", "Break 3")
    .replace("In the paint", "Paint")
    .replace(" (left)", " L")
    .replace(" (right)", " R")
    .replace("Left ", "L ")
    .replace("Right ", "R ")
}
