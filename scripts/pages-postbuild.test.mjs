import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { describe, expect, it, afterEach, beforeEach } from "vitest"

import { DEMO_BASE, DOCS_SHELL_META } from "./page-shell-meta.mjs"

const script = resolve(process.cwd(), "scripts/pages-postbuild.mjs")

const LANDING_SHELL = `<!doctype html><html><head>
<title>EuroLeague API Demo</title>
<meta name="description" content="Live typed dashboard built with euroleague-api — browse clubs, standings, and player analytics directly in the browser."/>
<meta property="og:title" content="EuroLeague API Demo"/>
<meta property="og:description" content="Live typed dashboard built with euroleague-api — browse clubs, standings, and player analytics directly in the browser."/>
<meta property="og:url" content="${DEMO_BASE}"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="EuroLeague API Demo"/>
<meta name="twitter:description" content="Live typed dashboard built with euroleague-api — browse clubs, standings, and player analytics directly in the browser."/>
</head><body>shell</body></html>`

describe("pages-postbuild", () => {
  /** @type {string} */
  let tmpRoot

  beforeEach(() => {
    tmpRoot = mkdtempSync(join(tmpdir(), "pages-postbuild-"))
    mkdirSync(join(tmpRoot, "dist/client"), { recursive: true })
    writeFileSync(join(tmpRoot, "dist/client/_shell.html"), LANDING_SHELL)
  })

  afterEach(() => {
    rmSync(tmpRoot, { recursive: true, force: true })
  })

  it("writes index.html, 404.html, docs/index.html, and .nojekyll", () => {
    execFileSync("node", [script], { cwd: tmpRoot })

    const client = join(tmpRoot, "dist/client")
    expect(existsSync(join(client, "index.html"))).toBe(true)
    expect(existsSync(join(client, "404.html"))).toBe(true)
    expect(existsSync(join(client, "docs/index.html"))).toBe(true)
    expect(existsSync(join(client, ".nojekyll"))).toBe(true)
  })

  it("emits docs/index.html with docs-specific metadata", () => {
    execFileSync("node", [script], { cwd: tmpRoot })

    const docsHtml = readFileSync(
      join(tmpRoot, "dist/client/docs/index.html"),
      "utf8"
    )
    const docsUrl = `${DEMO_BASE}${DOCS_SHELL_META.path}`

    expect(docsHtml).toContain(`<title>${DOCS_SHELL_META.title}</title>`)
    expect(docsHtml).toContain(`content="${DOCS_SHELL_META.description}"`)
    expect(docsHtml).toContain(`property="og:url" content="${docsUrl}"`)
    expect(docsHtml).toContain('name="twitter:card" content="summary"')
    expect(docsHtml).not.toContain(
      "Live typed dashboard built with euroleague-api"
    )
    expect(docsHtml).not.toContain(`property="og:url" content="${DEMO_BASE}"`)
  })

  it("leaves root index.html with landing metadata", () => {
    execFileSync("node", [script], { cwd: tmpRoot })

    const indexHtml = readFileSync(
      join(tmpRoot, "dist/client/index.html"),
      "utf8"
    )
    expect(indexHtml).toContain("<title>EuroLeague API Demo</title>")
    expect(indexHtml).toContain(
      "Live typed dashboard built with euroleague-api"
    )
  })
})
