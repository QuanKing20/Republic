# Republic: Political Sandbox — project instructions

The owner has NO programming experience and a Claude Pro budget only. Act independently, keep explanations short, never add paid services/APIs, and always give plain "how to run it" steps for user-visible changes.

## Architecture (no build step; must work by double-clicking index.html)
- `index.html` loads classic scripts (NOT ES modules — they break on file://) in this order:
  `src/util.js, data.js, helpers.js, parser.js, policy.js, economy.js, politics.js, congress.js, sim.js, ui.js, main.js`. Files share one global scope.
- util: RNG (seeded `rnd`), math, `esc()` HTML escaper. data: states, constants, bill keywords.
- congress: chambers (SH/SS/USH/USS), persistent members, committees, bill procedure (`fileBill`→`procTick`), federal elections.
- economy: per-state model (`mk`, `stepS`, `rev`, `agg`). politics: legislators, voting, bills, parser, projections.
- sim: `tick` (one quarter), elections, `newGame`, save/load, player actions. ui: all rendering. main: starts the app.
- `legacy/Republic_original_v0.html` is the untouched original backup. Never edit it.

## Rules
- Run `npm test` before every commit; all tests must pass. Add a test with each bug fix or feature.
- Any player-typed text shown in HTML must go through `esc()`.
- Use the seeded `rnd()` only (never Math.random) so games and tests are reproducible.
- Saves carry `SAVE_VER`; changing state shape requires bumping it and adding a `MIGR[n]` migration in sim.js.
- Provision types live in the `PROV` registry (src/policy.js): add an entry with `desc/stat/lean/val/tk/on/off/sup` and a `PARSERS` function; enacted laws are `state.laws` (see enact/sched/repealLaw). Every mechanism needs regression + effect tests.
- Bill text goes through `src/parser.js` (`parse`): unsupported text must land in `bad` with a reason, never be silently dropped.
- New modules: add file in `src/`, add a `<script>` tag in index.html AND the name in `ORDER` in `tests/harness.js`.
- Commit small, on the assigned branch. Update DEVELOPMENT.md (progress/known issues) with each milestone.
