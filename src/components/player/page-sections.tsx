import { Suspense } from "react"
import type { ReactNode } from "react"
import {
  CalculatorIcon,
  ChartBarIcon,
  ChartDonutIcon,
  CourtBasketballIcon,
  GaugeIcon,
  PlusMinusIcon,
  TrendUpIcon,
} from "@phosphor-icons/react"

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface SectionDef {
  id: string
  title: string
  description: string
  icon: typeof ChartBarIcon
  /** Per-section accent for the header icon chip and the sidebar link icon. */
  accent: string
}

/** The categories of the player page, in display order. */
export const SECTIONS = {
  seasonAverages: {
    id: "season-averages",
    title: "Season averages",
    description:
      "Per-game production, shooting splits, and season context (PIR/40, starts, W-L, plus-minus, DD/TD) from people.getSeasonStats and players.getStats misc.",
    icon: ChartBarIcon,
    accent: "text-sky-600 dark:text-sky-400",
  },
  advancedMetrics: {
    id: "advanced-metrics",
    title: "Advanced metrics",
    description:
      "Advanced API fields compared with metrics calculated live in your browser from box-score totals.",
    icon: CalculatorIcon,
    accent: "text-violet-600 dark:text-violet-400",
  },
  scoringProfile: {
    id: "scoring-profile",
    title: "Scoring profile",
    description:
      "API scoring distribution: points mix, 2P vs 3P shot selection, and share of team shooting volume.",
    icon: ChartDonutIcon,
    accent: "text-orange-600 dark:text-orange-400",
  },
  shotChart: {
    id: "shot-chart",
    title: "Shot chart",
    description:
      "Season shot locations — frequency heatmap, FG%, points per shot, make/miss scatter, and zone volume.",
    icon: CourtBasketballIcon,
    accent: "text-cyan-600 dark:text-cyan-400",
  },
  efficiencyTrend: {
    id: "efficiency-trend",
    title: "Efficiency trend",
    description:
      "True Shooting % by game, its 3-game rolling trend, and the shooting volume behind each point.",
    icon: TrendUpIcon,
    accent: "text-emerald-600 dark:text-emerald-400",
  },
  plusMinusTrend: {
    id: "plus-minus-trend",
    title: "Plus-minus trend",
    description:
      "Per-game plus-minus from people.getSeasonStats with a 3-game rolling average.",
    icon: PlusMinusIcon,
    accent: "text-amber-600 dark:text-amber-400",
  },
  pirTrend: {
    id: "pir-trend",
    title: "PIR trend",
    description:
      "Per-game PIR (valuation) from people.getSeasonStats with a 3-game rolling average.",
    icon: GaugeIcon,
    accent: "text-rose-600 dark:text-rose-400",
  },
} satisfies Record<string, SectionDef>

// Insertion order drives the sidebar. The body in player.$personCode.tsx
// must render cards in the same order (hand-wired because each has different
// children); keep the two in sync when reordering.
const SECTION_LIST: SectionDef[] = Object.values(SECTIONS)

/** Sticky "On this page" anchor navigation; hidden below `lg`. */
export function SectionNav() {
  return (
    <nav aria-label="On this page" className="hidden lg:block">
      <div className="sticky top-24 space-y-1">
        <p className="px-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          On this page
        </p>
        {SECTION_LIST.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <section.icon
              aria-hidden
              className={cn("size-5 shrink-0", section.accent)}
              weight="duotone"
            />
            {section.title}
          </a>
        ))}
      </div>
    </nav>
  )
}

/** One category of the player page: an anchor-targetable card with an accented icon chip. */
export function SectionCard({
  section,
  children,
}: {
  section: SectionDef
  children: ReactNode
}) {
  return (
    <Card id={section.id} className="scroll-mt-24">
      <CardHeader className="border-b">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-lg bg-current/15",
              section.accent
            )}
          >
            <section.icon aria-hidden className="size-6" weight="duotone" />
          </span>
          <div>
            <h2 className="font-heading text-base font-semibold tracking-tight">
              {section.title}
            </h2>
            <CardDescription>{section.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** A section card whose body is a lazy-loaded chart. */
export function ChartSection({
  section,
  children,
}: {
  section: SectionDef
  children: ReactNode
}) {
  return (
    <SectionCard section={section}>
      <Suspense fallback={<Skeleton className="h-[300px] w-full rounded-lg" />}>
        {children}
      </Suspense>
    </SectionCard>
  )
}
