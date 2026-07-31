# Team pace vs league average

Type: task
Status: closed
Assignee: GPT-5.6 Sol
Blocked by: —

## Question

Add a **pace vs league average** readout to the team Stats-tab headline strip (next to the existing Pace figure), computed with **zero new fetch**.

Scope for the slice:

- The Stats tab already loads league-wide `teams.getStats({ type: "traditional" })` + `opponentsTraditional` and filters to the club. Reuse those payloads: compute each team's pace via `formulas.pace(team, opp)`, take the league mean, and show this club's delta vs that mean.
- Decide the presentation: signed delta chip (`+2.3 vs lg avg`) and/or "Nth-fastest" rank — pick the simplest that reads well on the headline strip.
- New catalog ID (not yet in the pick-list) — add the row and mark `source: computed`, `fetch: zero`.

Done when: readout is live on `/team/$clubCode` Stats tab, browser-checked, gates green, catalog row added as `shipped`.

Files: `src/lib/advanced/team.ts`, `src/lib/advanced/formulas.ts`, `src/components/team/team-stats-panel.tsx`, `src/lib/mappers.ts` (`findTeamStatRow`).

## Resolution comment

Shipped as catalog item **T-19** with the simplest headline treatment: a signed one-decimal chip on the existing Pace card (`+2.3 vs lg avg`), without a rank.

- Pairs the already-loaded `traditional` and `opponentsTraditional` rows by club code, skips unmatched / zero-minute teams, computes each eligible team's pace, and uses their unweighted mean.
- Adds no query or network request.
- Documents the calculation in [`advanced-stats-catalog.md`](../../../.cursor/advanced-stats-catalog.md) and [`docs/ADVANCED_STATS.md`](../../../docs/ADVANCED_STATS.md).
- Browser-checked on Olympiacos at desktop and 320px: `73.4` pace with `-0.3 vs lg avg`; accessibility tree includes the readout, console is clean, and all existing Stats-tab requests returned 200.
- `pnpm typecheck`, `pnpm lint`, and `pnpm test` pass (89 tests). Code review found no Critical / Required issues. React Doctor: 100/100.
