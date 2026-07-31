import { describe, expect, it } from "vitest"

import type { AdvancedStat } from "./advanced"
import { teamFourFactors } from "./team-four-factors"

function stat(
  key: string,
  value: number | null,
  format: AdvancedStat["format"] = "percent"
): AdvancedStat {
  return {
    key,
    label: key,
    value,
    format,
    source: "computed",
    formula: "",
    reference: "",
  }
}

describe("teamFourFactors", () => {
  it("orders the four factors and converts ratio values to percentages", () => {
    const factors = teamFourFactors(
      [
        stat("ftr", 0.325, "ratio"),
        stat("oreb", 31),
        stat("tov", 14.2),
        { ...stat("efg", 55.4), source: "api" },
      ],
      [stat("efg", 51), stat("tov", 16), stat("oreb", 27), stat("ftr", 42, "ratio")]
    )

    expect(factors.map((factor) => factor.key)).toEqual(["efg", "tov", "oreb", "ftr"])
    expect(factors.map((factor) => factor.team)).toEqual([55.4, 14.2, 31, 32.5])
    expect(factors.at(-1)?.opponent).toBe(42)
    expect(factors[0]?.teamSource).toBe("api")
  })

  it("keeps unavailable and non-finite values out of the chart", () => {
    const factors = teamFourFactors(
      [stat("efg", null), stat("tov", Number.NaN)],
      []
    )

    expect(factors[0]?.team).toBeNull()
    expect(factors[1]?.team).toBeNull()
    expect(factors.every((factor) => factor.opponent === null)).toBe(true)
  })
})
