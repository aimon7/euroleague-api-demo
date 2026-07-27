/**
 * EuroLeague Points coords are centimeters with the basket at (0, 0).
 * X ≈ −750…750 (court width 15m); Y ≈ −160…1400 (toward half-court).
 * @see https://giasemidis.github.io/2022/11/06/euroleague-shots-data-errors.html
 */

/** Half-court drawing box in cm (basket near bottom). */
export const COURT = {
  width: 1500,
  length: 1400,
  /** Origin offset so basket sits at SVG (750, 157.5) — ~1.575m from baseline. */
  basketFromBaseline: 157.5,
  xMin: -750,
  xMax: 750,
  yMin: -160,
  yMax: 1240,
} as const

/** Map court cm → SVG (origin top-left, y down). */
export function courtToSvg(x: number, y: number): { sx: number; sy: number } {
  const sx = x - COURT.xMin
  const sy = COURT.length - (y + COURT.basketFromBaseline)
  return { sx, sy }
}

export function svgToCourt(sx: number, sy: number): { x: number; y: number } {
  const x = sx + COURT.xMin
  const y = COURT.length - sy - COURT.basketFromBaseline
  return { x, y }
}
