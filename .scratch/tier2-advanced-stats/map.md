<!-- wayfinder:map -->

# Map: Tier-2 advanced stats slices

## Destination

Ship six advanced-stats vertical slices on the **existing** `/player/$personCode` and `/team/$clubCode` routes, each working, browser-gated, and flipped to `shipped` in [`advanced-stats-catalog.md`](../../.cursor/advanced-stats-catalog.md):

- **Team pace vs league average** — new catalog ID, zero fetch (reuse league-wide `traditional` / `opponentsTraditional`).
- **P-18** — player advanced: `players.getStats({ type: "advanced" })` shown side-by-side with the demo's own computed metrics (`api` vs `computed` badges).
- **P-16** — player `misc` wins / losses (and games-started) as cards.
- **P-17** — player `scoring` shares (donut / stacked bar).
- **T-09** — team Four Factors radar (data already on route).
- **T-14** — team opponent advanced profile (`teams.getStats({ type: "opponentsAdvanced" })`).

Reached when all six are live on their routes, gates green, and the catalog rows are `shipped`. Nothing here needs a new route.

## Notes

- **Domain:** browser-only showcase SPA for the `euroleague-api` SDK; audience is SDK evaluators. Data is read-only `useQuery`; advanced stats computed client-side in `src/lib/advanced/` and labelled `api` vs `computed`.
- **This map carries execution** (overrides wayfinder's plan-only default): the research already lives in [`advanced-stats-catalog.md`](../../.cursor/advanced-stats-catalog.md), so each ticket *ships a slice*, not just a decision. Tickets are `task` type.
- **Every session consult:** [`advanced-stats-catalog.md`](../../.cursor/advanced-stats-catalog.md) (per-ID detail + implementation checklist), [`AGENTS.md`](../../AGENTS.md) finish workflow (Slice → Gate → Review → React health), and skills `/incremental-implementation`, `/frontend-ui-engineering`, `/react-data-fetching`.
- **Gate before commit:** `pnpm typecheck && pnpm lint && pnpm test`; `pnpm test:e2e` if routing/search-params/UI-nav changed; browser check for every `.tsx` change (`pnpm dev` → localhost:3000).
- **Entry points:** `src/lib/hooks.ts` (`useTeamStats`, `usePlayerStats`), `src/lib/mappers.ts` (`findTeamStatRow`, `findPlayerStatRow`), `src/lib/advanced/{team,player,formulas}.ts`, Stats tab `src/components/team/team-stats-panel.tsx`, player season context `src/components/player/season-summary.tsx`.
- **Update on ship:** flip the catalog row to `shipped`, refresh its baseline / data-flow sections; update [`docs/ADVANCED_STATS.md`](../../docs/ADVANCED_STATS.md) only when a new computed Tier-A metric lands.

## Decisions so far

<!-- one line per resolved ticket -->

- [Team pace vs league average](issues/01-team-pace-vs-league-average.md) — Shipped T-19 as a zero-fetch, signed one-decimal chip on the existing Pace headline card; no rank.
- [Player advanced: API vs computed](issues/02-player-advanced-api-vs-computed.md) — Shipped P-18 as a resilient six-metric comparison block with paired `From API` / `Calculated` values.
- [Player misc: wins/losses cards](issues/03-player-misc-wins-losses-cards.md) — Shipped P-16 as responsive Games started, Wins, and Losses season-context cards from the existing misc payload.
- [Player scoring shares](issues/04-player-scoring-shares.md) — Shipped P-17 as an API-backed points-mix donut with shot-selection and team-volume context.
- [Team Four Factors matchup](issues/05-team-four-factors-radar.md) — Shipped T-09 as a zero-fetch grouped-bar comparison of team and opponent Four Factors with per-metric provenance.
- [Team opponent advanced profile](issues/06-team-opponent-advanced-profile.md) — Shipped T-14 as independently loaded, API-only opponent shooting and possession groups with resilient normalization and local fallback states.

## Not yet specified

None currently.

## Out of scope

- **P-22 · Career comparison** — attractive but needs its own route (`people.getCareerStats` / `players.getStatsAllSeasons`); its own effort, not this map.
- **T-10–T-13** — boxscore season feeds (per-game ORtg/DRtg, pace-by-round, quarter profile, game-log table): new fetch fan-out.
- **T-15–T-17** — game-level feeds (`getPointsBreakdown`, `getComparison`, `getScoreEvolution`): need per-game picker / batching.
- **P-21 · Usage / AST% game log** — needs per-game team totals.
- **Pace distribution / percentile visualization** — the signed league-average chip reads cleanly; a richer pace visualization is beyond this six-slice destination.
- **X-01 / X-02 / X-03** — RAPM/RPM/Win Shares, NBA-calibrated BPM/PER, unofficial PIE (already excluded in the catalog).
