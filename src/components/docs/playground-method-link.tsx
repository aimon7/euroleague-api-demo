import { Link } from "@tanstack/react-router"

import type { ResourceName } from "@/lib/docs/types"
import type { AppSearch } from "@/lib/search"

type PlaygroundMethodLinkProps = {
  competition: AppSearch["competition"]
  season: number
  resource: ResourceName
  method: string
  className?: string
}

export function PlaygroundMethodLink({
  competition,
  season,
  resource,
  method,
  className,
}: PlaygroundMethodLinkProps) {
  return (
    <Link
      to="/docs"
      search={{
        competition,
        season,
        tab: "playground",
        resource,
        method,
      }}
      className={className ?? "text-xs underline underline-offset-2"}
    >
      Try{" "}
      <code>
        {resource}.{method}
      </code>{" "}
      in playground
    </Link>
  )
}
