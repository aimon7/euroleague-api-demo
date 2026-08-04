import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

import { SDK_VERSION } from "./compatibility"

describe("compatibility", () => {
  it("SDK_VERSION matches the pinned package.json dependency", () => {
    const pkgPath = resolve(import.meta.dirname, "../../package.json")
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
      dependencies: { "euroleague-api": string }
    }
    const pinned = pkg.dependencies["euroleague-api"].replace(/^\^/, "")
    expect(SDK_VERSION).toBe(pinned)
  })
})
