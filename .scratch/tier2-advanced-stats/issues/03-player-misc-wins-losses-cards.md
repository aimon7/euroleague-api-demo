# Player misc: wins/losses cards

Type: task
Status: closed
Assignee: GPT-5.6 Sol
Blocked by: 02

## Question

Ship **P-16**: surface the `players.getStats({ type: "misc" })` fields not yet shown — `wins`, `losses` (and `gamesStarted` as its own card; it currently only feeds the starter-rate formula) — as season-context stat cards.

Scope for the slice:

- `misc` is already fetched (DD/TD via P-15) — this is `fetch: fetched`, mostly UI on the existing payload. Reuse the row already pulled in season context.
- Add W / L (and games-started) cards next to the existing DD/TD context cards.
- Reuses the players.getStats display pattern established by P-18 (why this is blocked by ticket 02).

Done when: cards live on `/player/$personCode`, browser-checked, gates green, catalog P-16 → `shipped`.

Files: `src/components/player/season-summary.tsx`, `src/lib/mappers.ts` (`findPlayerStatRow`).

## Resolution comment

Shipped **P-16** as three additional season-context cards: Games started, Wins, and Losses, all sourced from the already-loaded `players.getStats({ type: "misc" })` row and labelled `From API`.

- Keeps the existing `people`-based starter-rate calculation unchanged while showing the misc endpoint's `gamesStarted` value independently.
- Shows `—` for an absent misc row or field, and preserves retry handling for query failures.
- Uses a responsive 2 / 4 / 8-column context grid and extends its loading placeholders to all eight cards.
- Adds type-specific player-stat fixtures and deterministic E2E assertions for values `6`, `4`, and `2`.
- Live-browser checked on Sasha Vezenkov at desktop and 320px: values rendered as `39` starts and `29–10`, the accessibility tree included all cards, the misc request returned 200, and the console was clean.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (91 tests), and `pnpm test:e2e` (12 tests) pass. Code review approved after fixture-isolation and missing-field resilience fixes. React Doctor: 100/100.
