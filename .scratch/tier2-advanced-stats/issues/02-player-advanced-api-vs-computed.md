# Player advanced: API vs computed

Type: task
Status: closed
Assignee: GPT-5.6 Sol
Blocked by: —

## Question

Ship **P-18**: fetch `players.getStats({ type: "advanced" })` for the player and show the SDK's advanced fields **side-by-side** with the demo's own computed metrics, each labelled `api` vs `computed`.

Scope for the slice:

- Add/extend the `usePlayerStats` fetch for `type: "advanced"`; filter the league-wide rows to `personCode` via `findPlayerStatRow`.
- Pair against existing computed metrics in `src/lib/advanced/player.ts` where the same concept exists (eFG%, TS%, OREB%/DREB%, FTr, AST/TO already computed). Best `api`-vs-`computed` showcase fields per catalog: `effectiveFieldGoalPercentage`, `trueShootingPercentage`, `offensiveReboundsPercentage`, `defensiveReboundsPercentage`, `freeThrowsRate`, `assistsToTurnoversRatio`.
- Decide presentation (paired badges on existing cards vs a dedicated compare block) — see the map's Not-yet-specified note; this ticket resolves it.
- Watch upstream quirks: `possesions` swagger typo (treat optional); ratio fields may arrive as % or raw ratio (confirm formatting in docs playground).

Done when: compare UI live on `/player/$personCode`, browser-checked, gates green, catalog P-18 → `shipped`.

Files: `src/lib/hooks.ts` (`usePlayerStats`), `src/lib/mappers.ts` (`findPlayerStatRow`), `src/lib/advanced/player.ts`, `src/components/player/advanced-stats.tsx`, `src/components/stats/advanced-stat-card.tsx`.

## Resolution comment

Shipped **P-18** as a dedicated six-metric comparison block inside each player club stint, with paired `From API` and `Calculated` values for eFG%, TS%, OREB%, DREB%, FTr, and AST/TO.

- Reuses `usePlayerStats(…, "advanced", "Accumulated")` and `findPlayerStatRow`; the independent query never blocks or hides the existing calculated metrics.
- Normalizes API percent strings with `pct()`, raw AST/TO with `num()`, and divides API FTr percent strings by 100 to match the calculated `FTA / FGA` ratio.
- Keeps the nine non-comparison metrics in a separate Calculated detail grid; loading, no-row, and retryable API-error states preserve those metrics.
- Live-browser checked on Sasha Vezenkov at desktop and 320px: all six comparisons render, the accessibility tree has ordered headings and source labels, the advanced request returned 200, and the console is clean.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (91 tests), and `pnpm test:e2e` (12 tests) pass. Code review approved after resilience and coverage fixes. React Doctor: 100/100.
