import { formatStat } from "@/lib/advanced"
import type { AdvancedStat } from "@/lib/advanced"
import { badgeVariants } from "@/components/ui/badge-variants"
import { Card, CardContent } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * Metric tile. Default is a tinted tile (bg-muted, no ring/shadow — same
 * treatment as the player page) for use inside section cards. `emphasis`
 * renders a bordered headline tile with a larger value and the formula as a
 * hint, for the ratings strip that sits directly on the page background.
 * The source badge doubles as the formula/methodology tooltip trigger.
 */
export function AdvancedStatCard({
  stat,
  emphasis = false,
  comparison,
  context,
}: {
  stat: AdvancedStat
  emphasis?: boolean
  comparison?: string
  context?: string
}) {
  const fromApi = stat.source === "api"

  return (
    <Card size="sm" className={cn("gap-1", !emphasis && "bg-muted shadow-none ring-0")}>
      <CardContent className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
            {stat.label}
          </span>
          <Tooltip>
            <TooltipTrigger
              aria-label={`${context ? `${context} ` : ""}${stat.label} — source and formula`}
              className={cn(
                badgeVariants({ variant: fromApi ? "secondary" : "outline" }),
                "shrink-0 cursor-help"
              )}
            >
              {fromApi ? "From API" : "Calculated"}
            </TooltipTrigger>
            <TooltipContent className="max-w-72 flex-col items-start gap-1 text-left">
              <span className="font-medium">
                {fromApi ? "Returned by the EuroLeague API" : "Computed in your browser"}
              </span>
              <span className="font-mono text-[0.7rem] leading-relaxed">{stat.formula}</span>
              <a
                href={stat.reference}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2 hover:no-underline"
              >
                Methodology ↗
              </a>
            </TooltipContent>
          </Tooltip>
        </div>
        <span
          className={cn(
            "font-heading leading-none font-semibold tabular-nums",
            emphasis ? "text-3xl" : "text-2xl"
          )}
        >
          {formatStat(stat)}
        </span>
        {comparison ? (
          <span
            className={cn(
              badgeVariants({ variant: "secondary" }),
              "w-fit font-mono tabular-nums"
            )}
          >
            {comparison}
          </span>
        ) : emphasis ? (
          <span className="font-mono text-[0.625rem] text-muted-foreground">
            {stat.formula}
          </span>
        ) : null}
      </CardContent>
    </Card>
  )
}
