const DEMO_BASE = "https://aimon7.github.io/euroleague-api-demo/"

export const SDK_REPO_URL = "https://github.com/aimon7/euroleague-api"
export const SDK_NPM_URL = "https://www.npmjs.com/package/euroleague-api"
export const DEMO_DOCS_URL = `${DEMO_BASE}docs`
export const SDK_CHANGELOG_URL =
  "https://github.com/aimon7/euroleague-api/blob/main/CHANGELOG.md"

export type PageMeta = {
  title: string
  description: string
  /** Path after the demo base, e.g. `docs` or `team/OLY`. */
  path?: string
}

export function buildPageHead({ title, description, path }: PageMeta) {
  const fullTitle =
    title === "EuroLeague API Demo" ? title : `${title} · EuroLeague API Demo`
  const url = path ? `${DEMO_BASE}${path}` : DEMO_BASE

  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
    ],
  }
}
