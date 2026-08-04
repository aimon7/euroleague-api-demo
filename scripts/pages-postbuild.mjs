import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
} from "node:fs"
import { resolve } from "node:path"

import {
  applyPageMeta,
  DEMO_BASE,
  DOCS_SHELL_META,
} from "./page-shell-meta.mjs"

// GitHub Pages post-build: the TanStack Start SPA build emits dist/client/_shell.html
// but no index.html. Pages needs index.html at the publish root and 404.html so that
// client-side deep links survive a hard refresh. docs/index.html is transformed from
// the landing shell so crawlers see docs-specific title/description/og metadata.
// .nojekyll stops Pages/Jekyll from stripping the underscore-prefixed shell and asset files.
const dir = resolve(process.cwd(), "dist/client")
const shell = resolve(dir, "_shell.html")

if (!existsSync(shell)) {
  console.error(`[pages] missing ${shell} - did the SPA build run?`)
  process.exit(1)
}

const shellHtml = readFileSync(shell, "utf8")

copyFileSync(shell, resolve(dir, "index.html"))
copyFileSync(shell, resolve(dir, "404.html"))

const docsDir = resolve(dir, "docs")
mkdirSync(docsDir, { recursive: true })

const docsUrl = `${DEMO_BASE}${DOCS_SHELL_META.path}`
const docsHtml = applyPageMeta(shellHtml, {
  title: DOCS_SHELL_META.title,
  description: DOCS_SHELL_META.description,
  url: docsUrl,
})
writeFileSync(resolve(docsDir, "index.html"), docsHtml)

writeFileSync(resolve(dir, ".nojekyll"), "")
console.log("[pages] wrote index.html, 404.html, docs/index.html, .nojekyll")
