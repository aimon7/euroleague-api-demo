# Player scoring shares

Type: task
Status: closed
Assignee: GPT-5.6 Sol
Blocked by: 02

## Question

Ship **P-17**: fetch `players.getStats({ type: "scoring" })` and visualize the scoring-shares fields (2PA/3PA/FTA share, 2PM/3PM/FTM share, pts-from-2P/3P/FT %) as a donut or stacked bar.

Scope for the slice:

- Add the `type: "scoring"` fetch via `usePlayerStats`; filter to `personCode` with `findPlayerStatRow`.
- Pick donut vs stacked bar (Recharts, lazy-loaded like other player charts) and which shares to lead with (points-mix reads most cleanly).
- Mark `source: api`. Reuses the players.getStats fetch/display pattern from P-18 (why this is blocked by ticket 02).

Done when: chart live on `/player/$personCode`, browser-checked, gates green, catalog P-17 → `shipped`.

Files: `src/lib/hooks.ts` (`usePlayerStats`), `src/lib/mappers.ts`, new chart component under `src/components/player/`.

## Resolution comment

Shipped **P-17** as a lazy-loaded Scoring profile section backed by `players.getStats({ type: "scoring", mode: "Accumulated" })` and `findPlayerStatRow`.

- Leads with a points-from-2P/3P/FT donut because those fields form one composition; presents 2P/3P rate as a segmented shot-selection bar.
- Shows 2PA/3PA/FTA and 2PM/3PM/FTM separately as shares of team volume, avoiding a misleading stacked composition.
- Normalizes all 11 API percentage fields with explicit missing/malformed handling and labels each group `From API`.
- Includes loading, retryable error, no-row, and incomplete-points-mix states; the decorative donut is hidden from assistive technology while an adjacent definition list exposes every value.
- Adds unit coverage for normalization and deterministic E2E coverage for values, chart mounting, and nontransparent segment colors.
- Live-browser checked on Sasha Vezenkov at desktop and narrow widths: scoring request returned 200, values and responsive layout rendered, the accessibility tree was ordered, and the console was clean.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (93 tests), and `pnpm test:e2e` (12 tests) pass. Code review approved after color-scope and accessibility fixes. React Doctor: 100/100.
