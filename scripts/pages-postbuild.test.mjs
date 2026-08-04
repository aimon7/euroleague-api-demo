import {
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { resolve } from "node:path"
import { execSync } from "node:child_process"
import { describe, expect, it, beforeEach, afterEach } from "vitest"

const tmpRoot = resolve(process.cwd(), ".tmp-pages-postbuild-test")

describe("pages-postbuild", () => {
  beforeEach(() => {
    rmSync(tmpRoot, { recursive: true, force: true })
    mkdirSync(resolve(tmpRoot, "dist/client"), { recursive: true })
    writeFileSync(
      resolve(tmpRoot, "dist/client/_shell.html"),
      "<!doctype html><html><body>shell</body></html>"
    )
  })

  afterEach(() => {
    rmSync(tmpRoot, { recursive: true, force: true })
  })

  it("writes index.html, 404.html, docs/index.html, and .nojekyll", () => {
    const script = resolve(process.cwd(), "scripts/pages-postbuild.mjs")
    execSync(`node ${script}`, {
      cwd: tmpRoot,
    })

    const client = resolve(tmpRoot, "dist/client")
    expect(existsSync(resolve(client, "index.html"))).toBe(true)
    expect(existsSync(resolve(client, "404.html"))).toBe(true)
    expect(existsSync(resolve(client, "docs/index.html"))).toBe(true)
    expect(existsSync(resolve(client, ".nojekyll"))).toBe(true)
  })
})
