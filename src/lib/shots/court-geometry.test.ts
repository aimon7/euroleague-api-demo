import { describe, expect, it } from "vitest"

import { COURT, courtToSvg } from "./coords"

/** FIBA: 6.75m from basket; corner line 0.90m from sideline (matches CourtSvg). */
const THREE_R = 675
const CORNER_INSET = 90
const PAINT_W = 490
const PAINT_D = 580
const FT_RADIUS = 180

describe("FIBA half-court geometry", () => {
  it("places the 3pt arc outside the free-throw circle and paint", () => {
    const paintHalf = PAINT_W / 2
    const ftLineCourtY = PAINT_D - COURT.basketFromBaseline

    // At free-throw-line depth, 3pt x must be outside the paint.
    const threeXAtFt = Math.sqrt(THREE_R * THREE_R - ftLineCourtY * ftLineCourtY)
    expect(threeXAtFt).toBeGreaterThan(paintHalf)

    // Apex of the arc (court y = THREE_R) is beyond the FT circle top.
    const ftCircleTopCourtY = ftLineCourtY + FT_RADIUS
    expect(THREE_R).toBeGreaterThan(ftCircleTopCourtY)

    // Corner straight sits outside the paint in x.
    const cornerX = COURT.width / 2 - CORNER_INSET
    expect(cornerX).toBeGreaterThan(paintHalf)
  })

  it("maps basket near the SVG baseline", () => {
    const { sx, sy } = courtToSvg(0, 0)
    expect(sx).toBe(COURT.width / 2)
    expect(sy).toBeCloseTo(COURT.length - COURT.basketFromBaseline, 5)
  })
})
