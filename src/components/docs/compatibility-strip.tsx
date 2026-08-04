import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  KNOWN_UPSTREAM_CAVEATS,
  LAST_LIVE_VERIFICATION,
  SDK_VERSION,
  SUPPORTED_NODE,
} from "@/lib/compatibility"
import { SDK_CHANGELOG_URL } from "@/lib/site-meta"

export function CompatibilityStrip() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Compatibility</CardTitle>
        <CardDescription>
          This demo is pinned to a published SDK release and verified against
          the live API on a bounded schedule.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
        <dl className="space-y-2">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">SDK version</dt>
            <dd className="font-mono text-xs">{SDK_VERSION}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Node.js</dt>
            <dd className="font-mono text-xs">{SUPPORTED_NODE}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Last live check</dt>
            <dd className="font-mono text-xs">{LAST_LIVE_VERIFICATION}</dd>
          </div>
        </dl>
        <div className="space-y-2">
          <p className="text-muted-foreground">Known upstream caveats</p>
          <ul className="list-inside list-disc space-y-1 text-xs text-muted-foreground">
            {KNOWN_UPSTREAM_CAVEATS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            <a
              className="text-xs underline underline-offset-2"
              href={SDK_CHANGELOG_URL}
              target="_blank"
              rel="noreferrer"
            >
              SDK release notes
            </a>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
