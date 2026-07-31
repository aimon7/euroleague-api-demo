# Advanced Stats & Graphs — Research Catalog

Pick-list for incremental slices on `/team/$clubCode` and `/player/$personCode`. Each entry is self-contained so a future agent can grep by name (e.g. `AST/TO`, `shot chart`) and implement one vertical slice without re-researching.

**Related docs**

- Implemented Tier-A methodology: [`docs/ADVANCED_STATS.md`](../docs/ADVANCED_STATS.md)
- Route spec: [`docs/SPEC.md`](../docs/SPEC.md)
- SDK package: `euroleague-api@^1.2.0` (field names verified against sibling repo `euroleague-api` schemas, fixtures, and `dist/index.d.ts`)

**Legend**

| Column | Meaning |
| --- | --- |
| **Status** | `shipped` = live on route · `open` = not built · `excluded` = intentionally skipped |
| **Tier** | 1 = quick win · 2 = SDK breadth · 3 = rich visuals · 4 = skip / approximate only |
| **Fetch** | `zero` = data already on route · `fetched` = query exists but field unused · `new` = new SDK call |
| **Source** | `api` = show verbatim from SDK · `computed` = client-side formula · `both` = prefer API, fallback computed |

---

## Current baseline (already shipped)

### Player route (`/player/$personCode`)

| What | Catalog IDs | SDK / code |
| --- | --- | --- |
| Season averages (PTS, REB, AST, PIR, MIN, STL, BLK, TO, shooting %) | — | `people.getSeasonStats` → [`season-summary.tsx`](../src/components/player/season-summary.tsx) |
| Season context: PIR/40, starter rate, +/- (avg + season), games started, W-L, double-doubles, triple-doubles | P-02, P-03, P-04, P-15, P-16 | `people` + `players.getStats({ type: "misc" })` → same file |
| 15 computed advanced metrics, including six paired API comparisons (eFG%, TS%, OREB%, DREB%, FTr, AST/TO) | P-01, P-07, P-18 (+ Tier-A set) | `players.getStats({ type: "advanced" })` + [`player.ts`](../src/lib/advanced/player.ts) → [`advanced-stats.tsx`](../src/components/player/advanced-stats.tsx) (per club stint) |
| Scoring profile: points-mix donut, 2P/3P shot selection, and team-volume shares | P-17 | `players.getStats({ type: "scoring" })` → [`scoring-shares.tsx`](../src/components/player/scoring-shares.tsx) |
| Efficiency trend (TS% + 3-game rolling + shooting volume) | — | `people.getSeasonStats.games` → [`game-trend.tsx`](../src/components/player/game-trend.tsx) |
| Plus-minus trend (+ 3-game rolling) | P-05 | [`plus-minus-trend.tsx`](../src/components/player/plus-minus-trend.tsx) |
| PIR trend (+ 3-game rolling) | P-06 | [`pir-trend.tsx`](../src/components/player/pir-trend.tsx) |
| Shot chart (frequency / FG% / PPS / scatter / zones) + 2PT/3PT chips | P-19, P-20 | `shots.getGame` per appearance via [`usePlayerSeasonShots`](../src/lib/hooks.ts) → [`shot-chart.tsx`](../src/components/player/shot-chart.tsx); helpers in [`src/lib/shots/`](../src/lib/shots/); URL params `shotView` / `shotClass` in [`player-search.ts`](../src/lib/player-search.ts) |
| Zone efficiency list | P-20 | [`zone-efficiency-list.tsx`](../src/components/player/zone-efficiency-list.tsx) + [`zones.ts`](../src/lib/shots/zones.ts) |
| Section navigator (tinted tiles) | — | [`page-sections.tsx`](../src/components/player/page-sections.tsx) |

### Team route (`/team/$clubCode` · Stats tab)

| What | Catalog IDs | SDK / code |
| --- | --- | --- |
| Pace (+ league-average delta), ORtg, DRtg, Net Rating (headline strip) | T-19 | Computed → [`team.ts`](../src/lib/advanced/team.ts) |
| Four Factors (partial): eFG%, TOV%, OREB%, FT Rate | — | API + computed → [`team.ts`](../src/lib/advanced/team.ts) |
| Four Factors matchup: team vs opponent season profile | T-09 | Existing team/opponent totals → [`team-four-factors-chart.tsx`](../src/components/team/team-four-factors-chart.tsx) |
| Full advanced API field set: AST/TO, DREB%, TRB%, assists/turnovers ratio, 2P/3P rate, pts from 2P/3P/FT % | T-01 – T-08 | `teams.getStats({ type: "advanced" })` via `apiOrComputed` / `apiOnly` in [`team.ts`](../src/lib/advanced/team.ts) |
| Opponent advanced profile: shooting, scoring mix, ball control, and rebounding | T-14 | `teams.getStats({ type: "opponentsAdvanced" })` → API-only secondary groups in [`team-stats-panel.tsx`](../src/components/team/team-stats-panel.tsx) |
| Stats tab layout: shooting profile + possession battle groups, mid-page charts | — | [`team-stats-panel.tsx`](../src/components/team/team-stats-panel.tsx) |
| Season margin arc + 3-game rolling margin | — | `schedule.getSeason` → [`team-season-arc-chart.tsx`](../src/components/team/team-season-arc-chart.tsx) |
| ORtg / DRtg bar chart | — | [`team-ratings-chart.tsx`](../src/components/team/team-ratings-chart.tsx) |

### Key remaining gaps

Still unused / not wired on routes (despite hooks or docs playground coverage):

| Gap | Notes |
| --- | --- |
| Team traditional counting cards (PPG etc.) | T-18 — traditional is fetched for formulas only |
| Boxscore season feeds | T-10–T-13 |
| Game-level feeds (`getPointsBreakdown`, `getComparison`, `getScoreEvolution`) | T-15–T-17 |
| Player charts still open | P-10, P-13, P-14, P-21; counting UI P-08–P-12 |

---

## Master pick-list

| ID | Name | Route | Kind | Status | Tier | Fetch | Source | SDK / field | Visualization |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | Assist-to-turnover ratio | Team | Stat | **shipped** | 1 | fetched | both | `assistsToTurnoversRatio`; fallback `assists / turnovers` | `AdvancedStatCard` |
| T-02 | Defensive rebound % | Team | Stat | **shipped** | 1 | fetched | api | `defensiveReboundsPercentage` | `AdvancedStatCard` |
| T-03 | Total rebound % | Team | Stat | **shipped** | 1 | fetched | api | `reboundsPercentage` | `AdvancedStatCard` |
| T-04 | Assists ratio | Team | Stat | **shipped** | 1 | fetched | api | `assistsRatio` | `AdvancedStatCard` |
| T-05 | Turnovers ratio | Team | Stat | **shipped** | 1 | fetched | api | `turnoversRatio` | `AdvancedStatCard` |
| T-06 | Two-point rate | Team | Stat | **shipped** | 1 | fetched | api | `twoPointRate` | `AdvancedStatCard` |
| T-07 | Three-point rate | Team | Stat | **shipped** | 1 | fetched | api | `threePointRate` | `AdvancedStatCard` |
| T-08 | Points from 2P / 3P / FT % | Team | Stat | **shipped** | 1 | fetched | api | `pointsFromTwoPointersPercentage`, … | Scoring-mix group in Stats tab |
| T-09 | Four Factors matchup | Team | Chart | **shipped** | 2 | zero | both | Existing eFG%/TOV%/OREB%/FTr + opponent traditional totals | Grouped horizontal bar (Recharts) |
| T-10 | Per-game ORtg / DRtg trend | Team | Chart | open | 2 | new | computed | `boxscore.getSeasonStats` per game + possession estimate | Composed chart (mirror `team-season-arc-chart`) |
| T-11 | Pace trend by round | Team | Chart | open | 2 | new | computed | `boxscore.getSeasonStats` | Line chart |
| T-12 | Quarter scoring profile | Team | Chart | open | 3 | new | api | `boxscore.getQuarterScoresSeason` | Grouped bar by Q1–Q4 / OT |
| T-13 | Season game log table | Team | Table | open | 2 | new | api | `boxscore.getSeasonStats` | Sortable table (TanStack Table) |
| T-14 | Opponent advanced profile | Team | Stat | **shipped** | 2 | new→fetched | api | `teams.getStats({ type: "opponentsAdvanced" })` | API-only secondary cards in shooting / possession groups |
| T-15 | Fastbreak / 2nd-chance / TO points | Team | Chart | open | 3 | new | api | `games.getPointsBreakdown` per game (N calls) | Stacked bar |
| T-16 | Starters vs bench split | Team | Chart | open | 3 | new | api | `games.getComparison` | Grouped bar |
| T-17 | In-game score evolution | Team | Chart | open | 3 | new | api | `games.getScoreEvolution` | Line chart (game drill-down) |
| T-18 | Team traditional counting stats | Team | Stat | open | 2 | fetched | api | `teams.getStats traditional` — PPG, RPG, APG, … | Stat cards (fetched today only for box totals) |
| T-19 | Pace vs league average | Team | Stat | **shipped** | 2 | zero | computed | Mean of every team's computed pace from existing traditional + opponentsTraditional rows | Signed chip on Pace headline card |
| P-01 | Assist-to-turnover ratio | Player | Stat | **shipped** | 1 | zero | computed | `assistToTurnoverRatio` in `playerAdvancedStats` | `AdvancedStatCard` |
| P-02 | PIR per 40 | Player | Stat | **shipped** | 1 | zero | computed | `pirPer40(valuation, timePlayed)` | Season context `StatCard` |
| P-03 | Starter rate | Player | Stat | **shipped** | 1 | zero | computed | `starterRate(gamesStarted, gamesPlayed)` | Season context `StatCard` |
| P-04 | Plus-minus (season) | Player | Stat | **shipped** | 1 | zero | api | `accumulated.plusMinus`, `averagePerGame.plusMinus` | Season context `StatCard` |
| P-05 | Plus-minus trend | Player | Chart | **shipped** | 1 | zero | api | `games[].stats.plusMinus` | [`plus-minus-trend.tsx`](../src/components/player/plus-minus-trend.tsx) |
| P-06 | PIR trend | Player | Chart | **shipped** | 1 | zero | api | `games[].stats.valuation` | [`pir-trend.tsx`](../src/components/player/pir-trend.tsx) |
| P-07 | STL + BLK per 40 | Player | Stat | **shipped** | 1 | zero | computed | `stlBlkPer40` in `playerAdvancedStats` | `AdvancedStatCard` |
| P-08 | Fouls received | Player | Stat | open | 2 | zero | api | `foulsReceived` from `people` | `StatCard` |
| P-09 | Blocks against | Player | Stat | open | 2 | zero | api | `blocksAgainst` from `people` | `StatCard` |
| P-10 | Scoring mix (computed) | Player | Chart | open | 2 | zero | computed | `2×FGM2 + 3×FGM3 + FTM` shares | Donut / stacked bar |
| P-11 | Home / away splits | Player | Stat | open | 2 | zero | computed | Group `people.games` by home/road | Split cards / mini table |
| P-12 | Double-double pace (counted) | Player | Stat | open | 2 | zero | computed | Count ≥2 categories ≥ 10 in `people.games` | Badge / counter (API DD/TD already via P-15) |
| P-13 | Game Score trend | Player | Chart | open | 2 | zero | computed | Hollinger per game from `people.games[].stats` | Line chart |
| P-14 | AST/TO trend | Player | Chart | open | 2 | zero | computed | `assistances / turnovers` per game | Line chart |
| P-15 | Double-doubles / triple-doubles | Player | Stat | **shipped** | 1 | new→fetched | api | `players.getStats({ type: "misc" })` | Season context cards |
| P-16 | Games started / W-L (misc) | Player | Stat | **shipped** | 2 | fetched | api | `misc` → `gamesStarted`, `wins`, `losses` (GS already feeds starter rate) | Season context `StatCard` |
| P-17 | Scoring shares (API) | Player | Chart | **shipped** | 2 | new→fetched | api | `players.getStats({ type: "scoring" })` | Points-mix donut + supporting profile |
| P-18 | Player advanced (API vs computed) | Player | Stat | **shipped** | 2 | new→fetched | both | `players.getStats({ type: "advanced" })` vs [`player.ts`](../src/lib/advanced/player.ts) | Dedicated side-by-side `From API` / `Calculated` cards |
| P-19 | Shot chart | Player | Chart | **shipped** | 2 | new→fetched | api | Per-game `shots.getGame` + rate gate | [`shot-chart.tsx`](../src/components/player/shot-chart.tsx) |
| P-20 | Shot zone aggregation | Player | Chart | **shipped** | 2 | new→fetched | api | Same feed; `shotView=zones` + zone list | Zones mode + [`zone-efficiency-list.tsx`](../src/components/player/zone-efficiency-list.tsx) |
| P-21 | Usage / AST% game log | Player | Chart | open | 3 | zero | computed | Needs per-game team totals | Line chart (label approximation) |
| P-22 | Career comparison | Player | Stat | open | 3 | new | api | `people.getCareerStats`, `players.getStatsAllSeasons` | Career arc cards |
| X-01 | RAPM / RPM / official Win Shares | — | — | excluded | 4 | — | — | Stint PBP + regression | See [`ADVANCED_STATS.md`](../docs/ADVANCED_STATS.md) |
| X-02 | NBA-calibrated BPM / PER | — | — | excluded | 4 | — | computed | NBA coefficients | Approximate only if ever attempted |
| X-03 | Simple PIE (NBA-style) | Both | Stat | open | 4 | new | computed | Box-score PIE from `boxscore.getGameStats` | Approximate; unofficial |

---

## Shipped implementation notes

### Tier 1 quick wins (`ca09c90`)

Landed together: T-01–T-08, P-01–P-07, P-15, P-05, P-06.

- Team: `apiOrComputed` / `apiOnly` rows in [`team.ts`](../src/lib/advanced/team.ts); Stats tab groups them under shooting / possession sections.
- Player advanced grid: AST/TO + STL+BLK/40 added to [`player.ts`](../src/lib/advanced/player.ts).
- Season context: PIR/40, starter rate, +/- , DD/TD in [`season-summary.tsx`](../src/components/player/season-summary.tsx).
- Trends: shared rolling helper in [`player-game-series.ts`](../src/lib/player-game-series.ts).
- Formulas + tests: `pirPer40`, `starterRate`, `assistToTurnoverRatio`, `stlBlkPer40` in [`formulas.ts`](../src/lib/advanced/formulas.ts).
- Methodology doc updated: [`docs/ADVANCED_STATS.md`](../docs/ADVANCED_STATS.md).

### Shot chart + zones (P-19 / P-20)

v1 scope from this catalog is live:

| Mode | `shotView` | Implementation |
| --- | --- | --- |
| Shot frequency | `frequency` | Grid bins + optional `shotClass` 2/3 filter |
| FG% by location | `fgPct` | Per-bin makes ÷ attempts |
| Points per shot | `pps` | Mean `points` per bin |
| Make / miss scatter | `scatter` | Court scatter; misses as red crosses |
| Zone aggregation | `zones` | API `zone` buckets + efficiency list |

**Fetch strategy (as catalog recommended):** per-game `shots.getGame` for appearances from `people.getSeasonStats.games`, not full-season league fan-out. Pacing via [`rate-gate.ts`](../src/lib/shots/rate-gate.ts) + live-feed client; progressive fill (`loadedGames` / `pendingGames`).

**Hardening shipped after v1 (PR #2, commits `ec0160a`, `39c5802`, `89d8f05`):**

- **FT / non-FG exclusion** — `filterPlayerShots` in [`filter.ts`](../src/lib/shots/filter.ts) keeps only `shotClass` `2`/`3` (drops free throws and unclassifiable rows) so they don't pollute heat, scatter, and zone FG%.
- **Progressive-load UX** — skeleton while the first games page in; a `role="status"` notice (`Loading shot data — N of M games…`) while pacing continues; no empty flash before this player's first FG arrives.
- **Partial-load recovery** — `PartialLoadNotice` surfaces `failedGames` with an inline **Retry** (`shots.retry()`).
- **Empty state** — explicit "No shot locations for this player in the selected season." when the player genuinely has zero FGs.
- **Player-id matching** — `shotBelongsToPlayer` tolerates trim / case / optional `P` prefix / leading-zero differences between Points `idPlayer` and route `personCode`.
- **Legend labeling** — computed heat modes (FG%, PPS) carry a "Calculated" badge; scatter shows make/miss key; shot-count caption reflects the active `shotClass`.

**Still out of scope (unchanged):** FG% vs league average; brush selection; distance chips; fouled/set/rebound maps.

---

## Detailed entries — stats

### T-01 · Assist-to-turnover ratio (team) — shipped

| | |
| --- | --- |
| **Formula** | `assists / turnovers` (ratio, not %) |
| **API field** | `assistsToTurnoversRatio` on `teams.getStats({ type: "advanced" })` |
| **Fetch** | `fetched` — `useTeamStats(…, "advanced")` in [`team-stats-panel.tsx`](../src/components/team/team-stats-panel.tsx) |
| **Files** | [`team.ts`](../src/lib/advanced/team.ts), [`formulas.ts`](../src/lib/advanced/formulas.ts) |
| **Pattern** | `apiOrComputed` |
| **Unit tests** | `assistToTurnoverRatio()` in `formulas.test.ts` |
| **Format** | `ratio` |

### P-01 · Assist-to-turnover ratio (player) — shipped

| | |
| --- | --- |
| **Formula** | `assists / turnovers` from stint `BoxTotals` |
| **Files** | [`player.ts`](../src/lib/advanced/player.ts) |
| **Unit tests** | Yes |

### P-02 · PIR per 40 — shipped

| | |
| --- | --- |
| **Formula** | `valuation / (timePlayed / 60) × 40` — `timePlayed` is **seconds** in `people` |
| **Files** | [`formulas.ts`](../src/lib/advanced/formulas.ts) → [`season-summary.tsx`](../src/components/player/season-summary.tsx) |

### P-04 / P-05 · Plus-minus — shipped

| | |
| --- | --- |
| **API field** | `plusMinus` on season + per-game lines |
| **Files** | Season card in [`season-summary.tsx`](../src/components/player/season-summary.tsx); chart [`plus-minus-trend.tsx`](../src/components/player/plus-minus-trend.tsx); rolling via [`player-game-series.ts`](../src/lib/player-game-series.ts) |

### T-02 – T-08 · Team `advanced` API fields — shipped

All wired through `apiOnly` / `apiOrComputed` in [`team.ts`](../src/lib/advanced/team.ts) and grouped in the Stats tab.

| API field | Label | Format |
| --- | --- | --- |
| `defensiveReboundsPercentage` | Defensive Reb % | percent |
| `reboundsPercentage` | Total Reb % | percent |
| `assistsRatio` | Assists ratio | percent |
| `turnoversRatio` | Turnovers ratio | percent |
| `twoPointRate` | 2P rate | ratio |
| `threePointRate` | 3P rate | ratio |
| `pointsFromTwoPointersPercentage` | Pts from 2P % | percent |
| `pointsFromThreePointersPercentage` | Pts from 3P % | percent |
| `pointsFromFreeThrowsPercentage` | Pts from FT % | percent |

### T-19 · Pace vs league average — shipped

| | |
| --- | --- |
| **Formula** | `Team pace − mean(all team paces)` |
| **Fetch** | `zero` — reuses league-wide `traditional` + `opponentsTraditional` payloads already loaded by the Stats tab |
| **Files** | [`team.ts`](../src/lib/advanced/team.ts), [`team-stats-panel.tsx`](../src/components/team/team-stats-panel.tsx) |
| **Format** | Signed one-decimal chip on the Pace headline card (`+2.3 vs lg avg`) |

### P-15 – P-18 · `players.getStats` types

**SDK:** `client.players.getStats({ season, type, mode })` — types: `traditional` \| `advanced` \| `misc` \| `scoring`. Hook: `usePlayerStats` in [`hooks.ts`](../src/lib/hooks.ts).

| Type | Status |
| --- | --- |
| `misc` (DD / TD) | **shipped** (P-15) |
| `misc` (wins / losses / gamesStarted cards) | **shipped** (P-16) |
| `scoring` | **shipped** (P-17) |
| `advanced` | **shipped** (P-18) |

#### `misc` fields

| Field | Label | Status |
| --- | --- | --- |
| `doubleDoubles` | Double-doubles | shipped |
| `tripleDoubles` | Triple-doubles | shipped |
| `gamesStarted` | Games started | shipped |
| `wins` | Wins | shipped |
| `losses` | Losses | shipped |

#### `scoring` fields — shipped (P-17)

| Field | Label |
| --- | --- |
| `twoPointAttemptsShare` | 2PA share |
| `threePointAttemptsShare` | 3PA share |
| `freeThrowsAttemptsShare` | FTA share |
| `twoPointersMadeShare` | 2PM share |
| `threePointersMadeShare` | 3PM share |
| `freeThrowsMadeShare` | FTM share |
| `twoPointRate` | 2P rate |
| `threePointRate` | 3P rate |
| `pointsFromTwoPointersPercentage` | Pts from 2P % |
| `pointsFromThreePointersPercentage` | Pts from 3P % |
| `pointsFromFreeThrowsPercentage` | Pts from FT % |

#### `advanced` fields (player) — shipped API vs computed showcase (P-18)

| Field | Notes |
| --- | --- |
| `effectiveFieldGoalPercentage` | Paired with computed eFG%; API percent string normalized with `pct()` |
| `trueShootingPercentage` | Paired with computed TS%; API percent string normalized with `pct()` |
| `offensiveReboundsPercentage` | Paired with computed OREB% |
| `defensiveReboundsPercentage` | Paired with computed DREB% |
| `reboundsPercentage` | API only |
| `assistsToTurnoversRatio` | Raw numeric ratio paired with computed AST/TO |
| `assistsRatio`, `turnoversRatio` | API only |
| `twoPointAttemptsRatio`, `threePointAttemptsRatio` | Player-specific (team uses `twoPointRate`) |
| `freeThrowsRate` | API percent string divided by 100 to match computed `FTA / FGA` ratio |
| `possesions` | Upstream swagger typo — treat as optional |

### T-14 · Opponent advanced stats — shipped

**SDK:** `teams.getStats({ type: "opponentsAdvanced" })` — fetched in parallel with the existing team-stat queries.

The Stats tab presents the payload as a defensive mirror inside the existing shooting and possession section cards. `teamAdvancedApiStats` maps the shared advanced field vocabulary without computed fallbacks, so every opponent card is explicitly labelled `From API`.

---

## Detailed entries — charts

### T-09 · Four Factors matchup — shipped

Uses the existing team eFG%, TOV%, OREB%, and FT Rate values with an opponent profile calculated from `opponentsTraditional`. A grouped horizontal bar was chosen over a radar so all four percentage-scale values and the team/opponent contrast remain directly readable.

**Files:** [`team-four-factors-chart.tsx`](../src/components/team/team-four-factors-chart.tsx), [`team-four-factors.ts`](../src/lib/team-four-factors.ts), [`team-stats-panel.tsx`](../src/components/team/team-stats-panel.tsx).

### P-05 · Plus-minus trend — shipped

```
Data: people.getSeasonStats.games[]
X: round (R1, R2, …)
Y: plusMinus per game
Overlay: 3-game rolling average (player-game-series)
```

### P-06 · PIR trend — shipped

Same structure with `stats.valuation` on Y axis.

### P-17 · Scoring profile — shipped

**SDK:** `players.getStats({ type: "scoring", mode: "Accumulated" })`; filter the league-wide payload with `findPlayerStatRow`.

- Points-from-2P/3P/FT percentages form the lead donut because they are one clear composition.
- 2P/3P rates form a segmented shot-selection bar.
- 2PA/3PA/FTA and 2PM/3PM/FTM shares are shown as separate API values because each is a share of team volume, not parts of one whole.
- Component: [`scoring-shares.tsx`](../src/components/player/scoring-shares.tsx); normalization: [`player-scoring-shares.ts`](../src/lib/player-scoring-shares.ts).

### P-19 / P-20 · Shot chart — shipped (v1)

**SDK:** `shots.getGame` per game the player appeared in; `validate: false`; concurrency via live-feed rate gate. Filter to `idPlayer` ≈ `personCode`.

**Normalized row fields:**

| Field | Use |
| --- | --- |
| `coordX`, `coordY` | Court position (cm; basket at origin) |
| `zone` | Zone bucket |
| `action` / `idAction` | Make vs miss (`isMake`: `…M`/`…A` suffix, else `points`) |
| `points` | 0, 2, or 3 |
| `team`, `idPlayer`, `player` | Filter to current player (`shotBelongsToPlayer`) |

`toShotPoint` normalizes each row to `{ x, y, made, points, zone, shotClass }`; `filterPlayerShots` keeps only 2PT/3PT FGs for the current player. See [`filter.ts`](../src/lib/shots/filter.ts).

**Files:** [`shot-chart.tsx`](../src/components/player/shot-chart.tsx), [`court-svg.tsx`](../src/components/player/court-svg.tsx), [`zone-efficiency-list.tsx`](../src/components/player/zone-efficiency-list.tsx), [`src/lib/shots/`](../src/lib/shots/), `usePlayerSeasonShots` in [`hooks.ts`](../src/lib/hooks.ts).

**Follow-ups (not v1):** brush selection; FG% vs league average; distance filter chips.

### T-10 · Per-game ORtg / DRtg trend — open

**SDK:** `boxscore.getSeasonStats({ season })` — filter to club games. Same ORtg/DRtg formulas as [`formulas.ts`](../src/lib/advanced/formulas.ts).

### T-12 · Quarter scoring profile — open

**SDK:** `boxscore.getQuarterScoresSeason({ season, type: "ByQuarter" \| "EndOfQuarter" })`

### T-15 · Points breakdown — open

**SDK:** `games.getPointsBreakdown({ season, gameCode })` — N calls; batch carefully.

### T-17 · Score evolution — open

**SDK:** `games.getScoreEvolution({ season, gameCode })` — best as game-detail subview.

---

## Computed formulas reference

| Metric | Formula | Inputs | Status |
| --- | --- | --- | --- |
| AST/TO | `AST / TOV` | `BoxTotals` | shipped (player + team) |
| PIR per 40 | `valuation / (timePlayed / 60) × 40` | `people` line (seconds) | shipped |
| STL+BLK per 40 | `(steals + blocksFavour) / MP × 40` | `BoxTotals` (minutes) | shipped |
| Starter rate | `100 × gamesStarted / gamesPlayed` | `people.accumulated` | shipped |
| Scoring mix % | `2×FGM2 / PTS`, `3×FGM3 / PTS`, `FTM / PTS` | `people.accumulated` | open (P-10) |
| Double-double count | Count games with ≥2 categories ≥ 10 | `people.games` | open (P-12); API DD via P-15 |
| Game Score (per game) | Hollinger | Season total / GP shipped; per-game trend open (P-13) |
| Team TOV% | `100 × TOV / Poss` | `team.ts` | shipped |
| Possessions | `FGA − OREB + TOV + 0.44×FTA` (sym. form in formulas) | [`formulas.ts`](../src/lib/advanced/formulas.ts) | shipped |
| Team pace vs league average | `Team pace − mean(all team paces)` | Existing team + opponent traditional rows | shipped (T-19) |

---

## Tier summary (sprint picking)

### Done

| IDs | Notes |
| --- | --- |
| T-01 – T-08 | Team advanced API surface |
| T-09 | Team vs opponent Four Factors matchup |
| T-14 | Opponent advanced profile |
| T-19 | Team pace vs league average |
| P-01 – P-07, P-15 – P-17 | Player quick metrics + misc cards + scoring profile |
| P-18 | Player advanced API vs calculated comparisons |
| P-05, P-06 | +/- and PIR trend charts |
| P-19, P-20 | Shot chart v1 + zones |

### Tier 1 — nothing left

All Tier-1 pick-list IDs are shipped.

### Tier 2 — next breadth

| ID | Effort driver |
| --- | --- |
| T-10, T-11, T-13 | Boxscore season aggregation |
| T-18 | Traditional team counting cards |
| P-08 – P-14 | Mostly UI on existing `people` payload |

### Tier 3 — rich visuals

| ID | Effort driver |
| --- | --- |
| T-12, T-15 – T-17 | Game-level feeds; picker or batching |
| P-21 | Per-game team context |
| P-22 | Career scope |

### Tier 4 — skip / approximate

| ID | Reason |
| --- | --- |
| X-01 | Not reproducible from box scores |
| X-02 | Misleading without EuroLeague coefficients |
| X-03 | Optional unofficial approximation |

---

## Implementation checklist (per slice)

When picking an **open** ID from the master table:

1. [ ] Confirm **Fetch** column — reuse existing hook or add to [`hooks.ts`](../src/lib/hooks.ts) + [`keys.ts`](../src/lib/keys.ts)
2. [ ] Add formula to [`formulas.ts`](../src/lib/advanced/formulas.ts) if **computed** — unit test in `formulas.test.ts`
3. [ ] Wire into `playerAdvancedStats` / `teamAdvancedStats` or new component
4. [ ] Mark `source: 'api' \| 'computed'` in UI (existing badge pattern)
5. [ ] Lazy-load chart components (see `GameTrend`, `ShotChart`, team charts)
6. [ ] Browser gate per `AGENTS.md` for `.tsx` changes
7. [ ] Update [`docs/ADVANCED_STATS.md`](../docs/ADVANCED_STATS.md) when shipping computed Tier-A metrics
8. [ ] Flip this catalog row to **shipped** and refresh the baseline / data-flow sections

---

## Data flow (today)

```mermaid
flowchart TB
  subgraph playerRoute [Player route]
    people["people.getSeasonStats"]
    teamCtx["teams.getStats traditional + opponentsTraditional"]
    misc["players.getStats misc"]
    scoring["players.getStats scoring"]
    shots["shots.getGame × N games · rate gate"]
    people --> seasonSummary[Season averages + context]
    misc --> seasonSummary
    people --> advancedPlayer[Advanced stats computed]
    playerAdv["players.getStats advanced"] --> advancedCompare["API vs calculated comparison"]
    advancedPlayer --> advancedCompare
    scoring --> scoringProfile["Scoring profile"]
    teamCtx --> advancedPlayer
    people --> gameTrend[TS% trend]
    people --> pmTrend["+/- trend"]
    people --> pirTrend[PIR trend]
    people --> shots
    shots --> shotChart[Shot chart + zones]
  end

  subgraph teamRoute [Team route]
    teamTrad["teams.getStats traditional"]
    teamAdv["teams.getStats advanced"]
    teamOpp["teams.getStats opponentsTraditional"]
    oppAdv["teams.getStats opponentsAdvanced"]
    sched["schedule.getSeason"]
    teamTrad --> teamComputed[Advanced stats]
    teamAdv --> teamComputed
    teamOpp --> teamComputed
    teamComputed --> statsTab[Shooting + possession groups]
    oppAdv --> statsTab
    teamComputed --> fourFactors[Four Factors matchup]
    teamOpp --> fourFactors
    sched --> seasonArc[Season margin chart]
    teamComputed --> ratingsChart[ORtg / DRtg chart]
  end

  subgraph stillOpen [Still open fetches]
    boxscore["boxscore.getSeasonStats / quarters"]
    games["games.getPointsBreakdown / comparison / scoreEvolution"]
  end

  stillOpen -.->|"future slices"| playerRoute
  stillOpen -.->|"future slices"| teamRoute
```

---

## Open verification notes

- **Advanced stat units:** Player eFG%, TS%, rebound rates, and FTr arrive as percent strings; AST/TO arrives as a raw number. P-18 divides FTr by 100 to match the demo's ratio scale. Team-only `assistsRatio` / `turnoversRatio` remain percent fields.
- **Team rate units:** Team `freeThrowsRate`, `twoPointRate`, and `threePointRate` can arrive as percent strings; `teamAdvancedApiStats` divides those by 100 so ratio cards stay on the `0–1` scale.
- **Player vs team field names:** Players use `twoPointAttemptsRatio`; teams use `twoPointRate`. Catalog lists both.
- **`people` vs `players.getStats`:** Player route uses `people.getSeasonStats` for game logs; `players.getStats` returns league-wide rows keyed by `player.code` — filter by `personCode` (`findPlayerStatRow`).
- **Shot rate limits:** Live Points host ~30 req/min/IP; prefer pacing (`liveFeedGate`) over aggressive retries. Cloudflare 1015 bans escalate if retried too soon.

---

*Last updated: 2026-07-31 — T-14 shipped as an API-only opponent advanced profile in the team Stats tab. All Tier-1 pick-list IDs, the shot-chart slice, T-09, T-14, T-19, P-16, P-17, and P-18 are shipped; remaining work is Tier 2+.*
