import { describe, expect, it } from "vitest"

import { playerScoringShares } from "./player-scoring-shares"

describe("playerScoringShares", () => {
  it("groups and normalizes every scoring percentage", () => {
    const shares = playerScoringShares({
      twoPointAttemptsShare: "22%",
      threePointAttemptsShare: "16.1%",
      freeThrowsAttemptsShare: "19%",
      twoPointersMadeShare: "22.6%",
      threePointersMadeShare: "18.2%",
      freeThrowsMadeShare: "21.7%",
      twoPointRate: "63.7%",
      threePointRate: "36.3%",
      pointsFromTwoPointersPercentage: "50.8%",
      pointsFromThreePointersPercentage: "28.4%",
      pointsFromFreeThrowsPercentage: "20.8%",
    })

    expect(shares.pointsMix.map(({ value }) => value)).toEqual([50.8, 28.4, 20.8])
    expect(shares.shotSelection.map(({ value }) => value)).toEqual([63.7, 36.3])
    expect(shares.attemptShares.map(({ value }) => value)).toEqual([22, 16.1, 19])
    expect(shares.makeShares.map(({ value }) => value)).toEqual([22.6, 18.2, 21.7])
  })

  it("preserves zeroes and leaves absent or malformed fields unavailable", () => {
    const shares = playerScoringShares({
      pointsFromTwoPointersPercentage: "0%",
      pointsFromThreePointersPercentage: "",
      pointsFromFreeThrowsPercentage: "unknown",
    })

    expect(shares.pointsMix.map(({ value }) => value)).toEqual([0, null, null])
    expect(shares.shotSelection.every(({ value }) => value === null)).toBe(true)
    expect(shares.attemptShares.every(({ value }) => value === null)).toBe(true)
    expect(shares.makeShares.every(({ value }) => value === null)).toBe(true)
  })
})
