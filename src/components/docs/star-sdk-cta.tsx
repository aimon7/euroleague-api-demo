import { SDK_REPO_URL } from "@/lib/site-meta"

export function StarSdkCta() {
  return (
    <p className="rounded-lg border border-border/60 bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
      Useful?{" "}
      <a
        className="font-medium text-foreground underline underline-offset-2"
        href={`${SDK_REPO_URL}/stargazers`}
        target="_blank"
        rel="noreferrer"
      >
        Star euroleague-api on GitHub
      </a>{" "}
      to help other developers find it.
    </p>
  )
}
