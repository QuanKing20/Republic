# Campaign depth: NPC temperament, endorsement market, donors, volatility

Status: implemented on a draft branch from #508 (`50327f07`). Facts about real campaigns below are general political-science background, marked "to verify" until a source is read; nothing here is presented as sourced.

## Changes (src/contest.js, src/career.js)
- `persona(c)`: hawk / field / purse read from stored traits (rsk, amb, int, loy, cash). Pure. `openStyle` and `aiStyle(…, z)` use it; a neutral caller (no `z`) keeps the old thresholds.
- `endorsers/endAff/endMarket/endSettle`: governor (statewide and federal races only), legislative leaders and six senior members back one hopeful each per primary (`C.en`). Uses `hn`, no `rnd()`. In a primary that includes the player, insiders back the player or stay out until asked (a hidden handicap on a passive player was measured and removed). Refused asks cost no slot. After the vote, endorsers remember the result through `remember()`.
- `donors()`: NPC fundraising scales with standing and banked endorsements (donors back likely winners; to verify against FEC patterns).
- `C.hid.vz`: small, open and low-recognition races scale their hidden terms (no new random draws). Polls share a persistent house effect (±1.3 points).

## Measurement
`node tools/campaign-depth-eval.js 120` (480 NPC contests) and 48 natural "networker" bot careers (`tools/career-bench.js`, seeds 300+17i, 16 years).
See the PR for baseline and improved numbers and the three pinned-seed gate tests that moved.
