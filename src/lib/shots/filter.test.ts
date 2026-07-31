import { describe, expect, it } from "vitest"

import { binFgPct, binPps, binShots } from "./bins"
import {
  applyShotClass,
  classifyShot,
  filterPlayerShots,
  isMake,
  shotBelongsToPlayer,
  toShotPoint,
} from "./filter"
import type { ShotRow } from "./types"
import { aggregateByZone } from "./zones"

const make: ShotRow = {
  idPlayer: "P001 ",
  coordX: "-120",
  coordY: "240",
  zone: "C",
  idAction: "2FGM",
  points: "2",
}

const miss3: ShotRow = {
  idPlayer: "P001",
  coordX: 300,
  coordY: 500,
  zone: "J",
  idAction: "3FGA",
  points: 0,
}

const otherPlayer: ShotRow = {
  idPlayer: "P002",
  coordX: 0,
  coordY: 100,
  zone: "A",
  idAction: "2FGM",
  points: 2,
}

describe("shotBelongsToPlayer", () => {
  it("trims and case-folds idPlayer", () => {
    expect(shotBelongsToPlayer(make, "p001")).toBe(true)
    expect(shotBelongsToPlayer(otherPlayer, "P001")).toBe(false)
  })

  it("matches person codes with or without P prefix", () => {
    expect(shotBelongsToPlayer({ idPlayer: "P003469" }, "003469")).toBe(true)
    expect(shotBelongsToPlayer({ idPlayer: "003469" }, "P003469")).toBe(true)
  })
})

describe("isMake / classifyShot", () => {
  it("detects makes and twos/threes from idAction", () => {
    expect(isMake(make)).toBe(true)
    expect(isMake(miss3)).toBe(false)
    expect(classifyShot(make)).toBe("2")
    expect(classifyShot(miss3)).toBe("3")
  })

  it("reads action when idAction is missing", () => {
    const actionOnly: ShotRow = {
      idPlayer: "P001",
      coordX: 0,
      coordY: 100,
      action: "2FGM",
      points: 0,
    }
    expect(isMake(actionOnly)).toBe(true)
    expect(classifyShot(actionOnly)).toBe("2")
  })
})

describe("filterPlayerShots", () => {
  it("keeps only the player and valid coords", () => {
    const points = filterPlayerShots([make, miss3, otherPlayer, { idPlayer: "P001" }], "P001")
    expect(points).toHaveLength(2)
    expect(points[0]?.made).toBe(true)
    expect(points[1]?.shotClass).toBe("3")
  })

  it("drops free throws so they never reach heat or scatter", () => {
    const ft: ShotRow = {
      idPlayer: "P001",
      coordX: 0,
      coordY: 420,
      zone: "",
      idAction: "FTM",
      points: 1,
    }
    const points = filterPlayerShots([make, ft], "P001")
    expect(points).toHaveLength(1)
    expect(points[0]?.shotClass).toBe("2")
    expect(binShots(points).reduce((s, b) => s + b.attempts, 0)).toBe(1)
  })
})

describe("applyShotClass", () => {
  it("filters shots by class", () => {
    const points = filterPlayerShots([make, miss3], "P001")
    expect(applyShotClass(points, "2")).toHaveLength(1)
    expect(applyShotClass(points, "3")).toHaveLength(1)
    expect(applyShotClass(points, "all")).toHaveLength(2)
  })
})

describe("binShots", () => {
  it("aggregates attempts / makes / points", () => {
    const p1 = toShotPoint(make)!
    const p2 = toShotPoint(miss3)!
    const bins = binShots([p1, p1, p2])
    expect(bins.length).toBeGreaterThan(0)
    const totalAttempts = bins.reduce((s, b) => s + b.attempts, 0)
    expect(totalAttempts).toBe(3)
    const hot = bins.find((b) => b.attempts >= 2)
    expect(hot).toBeDefined()
    expect(binFgPct(hot!)).toBe(100)
    expect(binPps(hot!)).toBe(2)
  })
})

describe("aggregateByZone", () => {
  it("sorts by attempts and adds readable labels", () => {
    const points = filterPlayerShots([make, make, miss3], "P001")
    const zones = aggregateByZone(points)
    expect(zones[0]?.zone).toBe("C")
    expect(zones[0]?.label.length).toBeGreaterThan(1)
    expect(zones[0]?.label).not.toBe("C")
    expect(zones[0]?.attempts).toBe(2)
    expect(zones[0]?.fgPct).toBe(100)
    expect(zones[1]?.zone).toBe("J")
    expect(zones[1]?.fgPct).toBe(0)
  })

  it("skips free throws and infers empty ZONE from coords", () => {
    const ft: ShotRow = {
      idPlayer: "P001",
      coordX: 0,
      coordY: 420,
      zone: "",
      idAction: "FTM",
      points: 1,
    }
    const noZone: ShotRow = {
      idPlayer: "P001",
      coordX: 0,
      coordY: 40,
      zone: "",
      idAction: "2FGM",
      points: 2,
    }
    const points = filterPlayerShots([ft, noZone], "P001")
    const zones = aggregateByZone(points)
    expect(zones).toHaveLength(1)
    expect(zones[0]?.zone).toBe("A")
    expect(zones[0]?.label).toMatch(/At rim/)
    expect(zones.some((z) => /unknown/i.test(z.label))).toBe(false)
  })
})
