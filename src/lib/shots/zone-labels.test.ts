import { describe, expect, it } from "vitest"

import {
  inferZoneCode,
  labelFromPosition,
  zoneLabel,
  zoneTickLabel,
} from "./zone-labels"

describe("zoneLabel", () => {
  it("maps rim and paint from A–C", () => {
    expect(zoneLabel("A", 0, 50)).toBe("At rim (A)")
    expect(zoneLabel("B", -250, 300)).toBe("Paint (left) (B)")
    expect(zoneLabel("C", 250, 300)).toBe("Paint (right) (C)")
  })

  it("maps mid-range D–G", () => {
    expect(zoneLabel("D", -300, 400)).toBe("Mid-range (left) (D)")
    expect(zoneLabel("E", 0, 450)).toBe("Mid-range (E)")
    expect(zoneLabel("G", 300, 400)).toBe("Mid-range (right) (G)")
  })

  it("maps threes H–J including corners", () => {
    expect(zoneLabel("H", -500, 100)).toBe("Left corner 3 (H)")
    expect(zoneLabel("I", 500, 100)).toBe("Right corner 3 (I)")
    expect(zoneLabel("J", 0, 700)).toBe("Above the break 3 (J)")
    expect(zoneLabel("H", -450, 400)).toBe("Left wing 3 (H)")
  })

  it("infers a court region when ZONE is missing", () => {
    expect(zoneLabel("?", 0, 50)).toBe("At rim")
    expect(zoneLabel("?", 0, 700)).toBe("Above the break 3")
    expect(zoneLabel("", -680, 80)).toBe("Left corner 3")
  })

  it("falls back to position for unknown letters", () => {
    expect(zoneLabel("Z", 0, 50)).toBe("At rim")
  })
})

describe("inferZoneCode", () => {
  it("assigns A–J from coordinates", () => {
    expect(inferZoneCode(0, 50)).toBe("A")
    expect(inferZoneCode(0, 700)).toBe("J")
    expect(inferZoneCode(-680, 80)).toBe("H")
    expect(inferZoneCode(680, 80)).toBe("I")
  })
})

describe("labelFromPosition", () => {
  it("names paint and mid-range", () => {
    expect(labelFromPosition(-200, 300)).toBe("Paint (left)")
    expect(labelFromPosition(0, 450)).toBe("In the paint")
    expect(labelFromPosition(-350, 350)).toBe("Mid-range (left)")
  })
})

describe("zoneTickLabel", () => {
  it("shortens long labels", () => {
    expect(zoneTickLabel("Mid-range (left) (D)")).toBe("Mid L (D)")
    expect(zoneTickLabel("Above the break 3 (J)")).toBe("Break 3 (J)")
  })
})
