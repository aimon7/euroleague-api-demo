# Team Four Factors matchup

Type: task
Status: closed
Assignee: GPT-5.6 Sol
Blocked by: —

## Question

Ship **T-09**: render the team's Four Factors (eFG%, TOV%, OREB%, FT Rate — already computed on the route) as a radar (or grouped bar) on the Stats tab.

Scope for the slice:

- `fetch: zero/fetched` — the Four Factors already exist in `src/lib/advanced/team.ts`; this is a visualization slice, no new SDK call.
- Pick radar vs grouped bar (Recharts, lazy-loaded like the existing team charts); decide whether to overlay opponent Four Factors (from `opponentsTraditional`, already on route) for contrast.
- Slot into the Stats tab mid-page chart area alongside the season-arc and ratings charts.

Done when: chart live on `/team/$clubCode` Stats tab, browser-checked, gates green, catalog T-09 → `shipped`.

Files: `src/lib/advanced/team.ts`, `src/components/team/team-stats-panel.tsx`, new chart component under `src/components/team/`.

## Resolution comment

Shipped **T-09** as a lazy-loaded Four Factors matchup on the team Stats tab, with no additional SDK request.

- Chose grouped horizontal bars over a radar because eFG%, TOV%, OREB%, and FT rate share a percentage scale and direct team/opponent comparisons remain easier to read.
- Reuses the existing team advanced metrics and calculates the opponent profile by reversing the already-loaded `traditional` / `opponentsTraditional` totals.
- Converts ratio-form FT rate values to chart percentages without changing the underlying stat model.
- Shows visible per-factor `From API` / `Calculated` provenance, plus an assistive-technology table with exact team and opponent values.
- Adds unit coverage for ordering, normalization, missing values, and provenance; E2E fixtures now distinguish opponent totals and assert representative values and sources.
- Internal-browser checked at 1440px and 320px: the chart, source labels, responsive stacking, and accessibility tree render correctly. Live team-stat requests returned 200; the existing season-arc schedule request still exposes an unrelated upstream CORS failure, while the stubbed E2E console remains clean.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (95 tests), and `pnpm test:e2e` (12 tests) pass. Code review approved after provenance and wiring-coverage fixes. React Doctor: 100/100.
