# Political intelligence baseline (measurement only, no behaviour change yet)

Status: investigation, 2026-12-12. Branch `claude/political-intelligence`, base `chatgpt/integrated-alpha` (f933a28). Nothing here changes gameplay; it records what the bot careers in `tools/qa/play` show, so later changes can be judged against numbers.

## Method
24 careers per strategy (4 states OH, TX, CA, NY x 6 seeds, alternating party), 80 quarters each, `playthrough()` from `tools/qa/play/run.js`, seat elections only for the re-election rate. Strategies are the scripted bots in `strategies.js`; they are not human players.

| Strategy | Seat re-election | Bills filed / enacted | Careers reaching a federal seat |
|---|---|---|---|
| legislator (files varied bills, answers decisions) | 217/240 = 90% | 826 / 387 = 47% | 0 of 24 |
| strategist (reads chamber, chair, veto before filing) | 221/240 = 92% | 382 / 313 = 82% | 0 of 24 |
| cautious (declines asks and trades, one bill a year) | 149/240 = 62% | 287 / 76 = 26% | 0 of 24 |
| networker (climber that works relationships) | 102/110 = 93% | 411 / 112 = 27% | 21 of 24 |

Smaller sample (3 seeds, 60 quarters, OH): the "climber" bot that gives up its seat to run for the U.S. House at quarter 7 lost 2 of 3 races and fell to citizen status.

## Findings (to verify against sources before any change)
1. **Passivity is punished far more than reality suggests.** A bot that does nothing but hold the seat loses 38% of its seat elections. Real state legislative incumbents win about nine in ten contested general elections almost regardless of activity (Ballotpedia, state legislative incumbent win rates; *to verify exact figure and year*). The gap needs a cause: read `termsOf` terms for a low-activity incumbent before changing anything.
2. **Informed filing nearly guarantees passage.** The strategist enacts 82% of what it files. Real introduced-bill passage rates are far lower (roughly 20 to 30 percent in most state legislatures per NCSL; *to verify*). Even a well-placed sponsor faces amendments, gut-and-replace and governor vetoes. This is the clearest exploitable pattern: reading the chamber removes most risk.
3. **Re-election of an active legislator (90 to 93%) is realistic**, so no change is indicated there.
4. **Climbing is risky and rare for the plain climber, achievable for the networker** (21 of 24 reach a federal seat by quarter 80). Whether that is too easy needs a human-play comparison; the bot is not evidence of human difficulty.

## Proposed next steps (not started)
- Trace why the cautious incumbent loses (which `termsOf` terms), and fix at the term, not with a flat bonus.
- Add friction for well-placed bills through named terms (amendment attrition, governor veto risk visible to the sponsor), then re-measure the strategist's enactment rate with a target band near the real range.
- Keep every change deterministic (`hn`, no `rnd()` in rendering) and re-run this table on each change.

Reproduce: see `/tmp`-free version in `tools/qa/play/run.js` usage; the script used is small enough to inline: loop `playthrough({strategy, st, pt, sd, quarters: 80, every: 80, heavyEvery: 80, only: []})` and read `metrics.elections` and `metrics.bills`.
