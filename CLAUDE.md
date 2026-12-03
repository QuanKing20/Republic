# Republic: Political Sandbox — project instructions

The owner has NO programming experience and a Claude Pro budget only. Act independently, keep explanations short, never add paid services/APIs, and always give plain "how to run it" steps for user-visible changes.

## Architecture (no build step; must work by double-clicking index.html)
- `index.html` loads classic scripts (NOT ES modules — they break on file://) in this order:
  `src/util.js, data.js, helpers.js, parser.js, policy.js, economy.js, politics.js, congress.js, office.js, sim.js, ui.js, screens.js, main.js`. Files share one global scope.
- util: RNG (seeded `rnd`), math, `esc()` HTML escaper. data: states, constants, bill keywords.
- congress: chambers (SH/SS/USH/USS), persistent members, committees, bill procedure (`fileBill`→`procTick`), federal elections.
- economy: per-state model (`mk`, `stepS`, `rev`, `agg`). politics: legislators, voting, bills, parser, projections.
- office: persistent memories/relationships (`remember`, `relOf`), vote model `V`, deals, conversations, hearings, amendments, inbox, stories. screens: Office/Legislature/People renderers.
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

- Politician behavior must go through `V()` (explainable terms) and `remember()` (dated, decaying memories); never add flat trust/approval bonuses. Any text that can contain player input (bill titles, names) must be `esc()`'d where rendered, including inbox items.

## Design philosophy (permanent; applies to every milestone)
Republic must be a genuinely enjoyable, immersive, polished game — not a pile of simulation systems or a technical demo. StateOS is a gameplay reference: keep its accessibility and engaging political-career feel while greatly expanding depth, realism, freedom and presentation.
- Every mechanic must serve a meaningful gameplay purpose.
- Avoid: arbitrary numerical bonuses; repetitive button clicking; shallow mechanics disguised as complex systems; generic AI-looking interfaces; meaningless political decisions; repetitive dialogue and news; features that exist only to raise the feature count; artificial progression that guarantees player success.
- Prioritize: emergent political storytelling; persistent, believable characters; decisions with lasting consequences; unpredictable but understandable developments; relationships that evolve naturally; realistic institutional limits; detailed, satisfying feedback; beautiful, cohesive visual design; replayability; emotional investment in the player's career; an accessible interface that makes complex systems enjoyable.
- Before calling a feature complete, judge whether it is enjoyable, believable, understandable, strategically meaningful and visually polished. Passing tests is necessary but not sufficient: playtest the actual game from the player's seat (e.g. with the Playwright scripts) each milestone.
- Prefer fewer, deeply developed systems over many shallow ones. Revisit and refine existing features before expanding the list.
- Goal: a game people would choose to play for hundreds of hours with no interest in how it was built.
