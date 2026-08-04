import { PlaygroundMethodLink } from "@/components/docs/playground-method-link"
import type { ResourceName } from "@/lib/docs/types"
import type { AppSearch } from "@/lib/search"

type SdkExampleBannerProps = {
  competition: AppSearch["competition"]
  season: number
  methods: Array<{ resource: ResourceName; method: string; label?: string }>
}

export function SdkExampleBanner({
  competition,
  season,
  methods,
}: SdkExampleBannerProps) {
  return (
    <p className="rounded-lg border border-dashed border-border/80 bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">SDK example page.</span>{" "}
      Data below is fetched with euroleague-api in the browser.{" "}
      {methods.map((entry, index) => (
        <span key={`${entry.resource}.${entry.method}`}>
          {index > 0 ? " · " : null}
          <PlaygroundMethodLink
            competition={competition}
            season={season}
            resource={entry.resource}
            method={entry.method}
            className="underline underline-offset-2"
          />
        </span>
      ))}
    </p>
  )
}
