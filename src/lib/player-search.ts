import * as z from "zod/mini"

import type { AppSearch } from "./search"
import { appSearchSchema, buildAppSearch } from "./search"
import type { ShotClass, ShotView } from "./shots/types"

const clubSchema = z.catch(z.optional(z.string()), undefined)

const shotViewSchema = z.catch(
  z.enum(["frequency", "fgPct", "pps", "scatter", "zones"]),
  "frequency",
)

const shotClassSchema = z.catch(z.enum(["all", "2", "3"]), "all")

/** Search params owned by the `/player/$personCode` route. */
export const playerSearchSchema = z.extend(appSearchSchema, {
  club: clubSchema,
  shotView: shotViewSchema,
  shotClass: shotClassSchema,
})

export type PlayerSearch = z.infer<typeof playerSearchSchema>

export function shotView(search: PlayerSearch): ShotView {
  return search.shotView
}

export function shotClass(search: PlayerSearch): ShotClass {
  return search.shotClass
}

export function buildPlayerSearch(input: {
  competition: AppSearch["competition"]
  season: number
  club?: string
  shotView?: ShotView
  shotClass?: ShotClass
}): PlayerSearch {
  return playerSearchSchema.parse({
    ...buildAppSearch(input),
    club: input.club,
    shotView: input.shotView,
    shotClass: input.shotClass,
  })
}
