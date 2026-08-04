/** Static page metadata for postbuild shell transforms — keep in sync with route head(). */
export const DEMO_BASE = "https://aimon7.github.io/euroleague-api-demo/"

/** @type {{ title: string; description: string; path: string }} */
export const DOCS_SHELL_META = {
  title: "SDK docs · EuroLeague API Demo",
  description:
    "Install guide, task recipes, method reference, and live playground for every euroleague-api resource.",
  path: "docs",
}

/**
 * @param {string} html
 * @param {{ title: string; description: string; url: string; twitterCard?: string }} meta
 */
export function applyPageMeta(html, meta) {
  const { title, description, url, twitterCard = "summary" } = meta
  let out = html

  out = out.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)

  out = replaceMeta(out, "name", "description", description)
  out = replaceMeta(out, "property", "og:title", title)
  out = replaceMeta(out, "property", "og:description", description)
  out = replaceMeta(out, "property", "og:url", url)
  out = replaceMeta(out, "name", "twitter:card", twitterCard)
  out = replaceMeta(out, "name", "twitter:title", title)
  out = replaceMeta(out, "name", "twitter:description", description)

  return out
}

/**
 * @param {string} html
 * @param {"name" | "property"} attr
 * @param {string} key
 * @param {string} value
 */
function replaceMeta(html, attr, key, value) {
  const escaped = escapeAttr(value)
  const pattern = new RegExp(`<meta ${attr}="${key}" content="[^"]*"/>`, "g")
  if (!pattern.test(html)) {
    throw new Error(`[pages] missing <meta ${attr}="${key}"> in shell HTML`)
  }
  return html.replace(pattern, `<meta ${attr}="${key}" content="${escaped}"/>`)
}

/** @param {string} value */
function escapeAttr(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
}
