# Team opponent advanced profile

Type: task
Status: closed
Blocked by: —

## Question

Ship **T-14**: fetch `teams.getStats({ type: "opponentsAdvanced" })` and surface the opponent advanced profile — the defensive mirror of the team advanced fields already shipped (T-01–T-08).

Scope for the slice:

- New fetch via `useTeamStats(..., "opponentsAdvanced")`; same advanced field vocabulary as the existing `advanced` rendering, so reuse the `apiOnly` / `AdvancedStatCard` pattern.
- Decide presentation: a comparison row (team advanced vs opponent advanced) or a secondary card group in the possession/shooting sections.
- Mark `source: api`.

Done when: opponent advanced cards live on `/team/$clubCode` Stats tab, browser-checked, gates green, catalog T-14 → `shipped`.

Files: `src/lib/hooks.ts` (`useTeamStats`), `src/lib/advanced/team.ts`, `src/components/team/team-stats-panel.tsx`.

## Resolution

Shipped T-14 as API-only opponent shooting and possession groups within the existing team Stats sections. The new query loads independently so it cannot block the existing panel, ratio-shaped percentage strings are normalized to the `0–1` scale, and missing/error states remain local to the opponent profile.

Verified with unit coverage, stubbed browser coverage (including a missing club row), the internal browser against a successful live `opponentsAdvanced` request, the full project gates, code review, and React Doctor.
