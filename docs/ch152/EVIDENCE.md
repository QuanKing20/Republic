# CH152 development evidence
Base: CH151 #632, exact head f5d99bd3b00793ac0bec10e24295aad64a059a7b. Draft: #636.

## Gameplay and save semantics
- Clipped temporary state and national policy changes store the actual applied delta (or defense ratio), not a second approximation. Ordinary activations do not create a new receipt field; existing saves without one retain the legacy reversal fallback.
- The prison closure floor is one bed. Repeal restores only beds actually removed, including a fully clipped closure; construction completion is unchanged.
- Delayed wage activations recheck the parser's permitted range; legacy outside-range values aren't pushed farther away by a delayed activation.
- The Lawbook's receipt reports the actual last activation, including a zero-change provision. It does not imply an economic outcome or invent data for old saves without a receipt.

| Focused VM test | Pre-fix | CH152 local |
|---|---:|---:|
| ch152-policy-clamps | 0/72 | 72/72 |
| ch152-prison-capacity | 4/12 | 12/12 |
| ch152-wage-schedule (against first CH152 checkpoint) | 24/32 | 32/32 |
| ch152-law-receipt-ui | new contract | 14/14 |
| realism-ch149 | — | 8/8 |

Ordinary unclipped-policy controls: 48 state snapshots (active and expired), baseline and CH152 exact SHA-256 `3eed03488c057ef7470206525465412ba5bd3c2e3e6eaeed560e7a0bc04ffd34`, via `node candidate-qa/ch152-policy-clamps.cjs <runtime-root> --controls-only`.

The first CH152 checkpoint 132144b99796aff85a3975698f382986308a5d04 passed local 48-quarter natural careers with exact 8-quarter replay in OH, TX, AL, CA, NE, NV (288 distinct quarters), realism and hosted simulation and legacy regression sweep (run 51330104448). Final head must rerun the gate.

## Performance
`ch152-performance-paired.cjs`: baseline plus only congress.js and office.js fixes (identical policy code). 2 paired 60-quarter runs per OH/TX, 240 distinct quarter comparisons. Every save SHA and RNG matched. Exact half-life cache capped at 512 entries; observed 139–140 entries. Vote calls OH 549320 -> 498102, TX 399160 -> 361001. Total VM time samples (ms, lower better):
- OH: 11239 -> 10393; 11259 -> 10735.
- TX: 11039 -> 10846; 10460 -> 10055.

These are local VM measurements, not GPU/FPS estimates. A separate test of the pre-existing flag `tfpower=partition` compared 60 quarters each in OH/TX/CA with identical saves/RNG. The cache incurred >127k evictions in each career, and was slower in every run (OH 9983 -> 10045 ms; TX 9533 -> 9858 ms; CA 8298 -> 8379 ms), so it remains disabled.

## Desktop
- Existing Office actions brought earlier on short screens, preserving portraits, text scale and controls.
- Existing Economy/Energy art and semantic report titles restored, compact grid KPI spacing.
- Disable only the entire-tab fade in the desktop graphics shell, not election playback.
- Compact court briefing strip and balance History filter control wrapping; display actual law activation notes.
- First CH152 checkpoint passed hosted 15 view/configuration density comparisons and the existing all-15-tabs / 10-configuration regression step. Expanded gate includes Office/Energy/Economy/Courts/History/Laws x 5 configurations with CSS before/after parity, screenshot receipts, overflow and control/heading visibility.

All portraits/assets preserved. Final hosted checks and independent acceptance required before any merge. No production merge authorized.

## Subsequent checkpoints
- Second checkpoint e6fb68d passed targeted simulation and hosted durability, but an older court harness without parser.js exposed the new wage-limit dependency (18 failures). Shared MW_POLICY_RANGE fixes this; the unchanged local court suite now passes 18/18.
- Browser screenshot evidence 17662487394 verified the Court briefing and History grid at 1280x720/100% (first five tabs in expanded gate passed). The Laws gate caught the active CH67 Lawbook overlay not using the original renderer's receipt. Both Lawbook variants now display the shared receipt; browser test explicitly selects the clipped law, verifies ordinary law has no invented receipt, and checks both variants against identical save/RNG.
- NPC refiling after a wide defeat preserves the reduced absolute wage/tax target rather than the original one. 11/11 focused tests, including actual kill/learnFrom/refiles flow (baseline 2/10 direct controls).
- A delayed permanent state tax or wage absolute target records the actual delta when the prior rate changes. Repeal and real save/load restore the pre-activation value, and actual court ctSet suspend/restore recalculates. 16/16 focused cases.
- The original 72/72 clamp, 12/12 prison, 32/32 wage, updated 15/15 receipt UI, 48 unclipped control hashes and realism suite remain green locally.

## Integrated sibling candidate #633
Exact #633 head d2c352e30c5c89afb9363078b2d585ed7a66228c, hosted run 51329886912 all three dedicated jobs successful. Integrated all 12 changed runtime source files and seven changed/new candidate tests. Ten runtime source files are byte-identical to #633, and office.js/ui.js were clean three-way merges retaining both the CH152 performance/receipt code and #633 changes. Workflow and package inventory were combined and repinned rather than overwritten.
- #633 includes #635 deceased-contact fix: both source and QA blobs match #635 exactly.
- #633 includes a narrow desktop adaptation of Claude #634 campaign staff lifecycle changes, not the oversized 7,092-file PR against main.
- Local advance-summary 8/8, candidate campaign staff test, deceased-contact 16/16, NPC bounded adjustment 24/24, and Office deadline test passed against the combined source.
- Third checkpoint 8299724bad1846723c8d953d19d651de46bdb9ab passed expanded hosted density/receipt visual gate (30 view/config pairs plus Lawbook variants); combined #633 head requires the full rerun.

## Combined follow-up
- Merge commit 9a9653ad8168f00feceb2939014bfc77d6d5e2d5 includes #633 as second parent. Hosted 30-pair expanded visual gate passed again on the combined commit (51333124649).
- Local combined 80-quarter natural career replay passed OH, TX, NE, NV, totaling 320 distinct quarters (8-quarter deterministic checkpoint repetitions). Save sizes 4.14–4.53MB at Q80. Local VM timing is not a GPU benchmark.
- A final-eligible urgent item already present when the year button is clicked now stops before any time passes. The one-quarter action remains a deliberate skip. 5/5 new preflight tests (4/5 before); earlier advance-summary 8/8 and deadline tests remain green.
- Large Lawbook experiment: materialize only the selected detail while indexing exactly the old search text; all law rows remain available. Browser benchmark checks 240-law search/status/selection, visible content, controls, save/RNG parity, no-match, and live DOM counts side-by-side with the eager control. Do not claim measured browser improvement until this gate completes.

## Rate overlap follow-up and qualification
- Hosted 51332554011 (third checkpoint) and 51333124649 (combined #633 merge) completed simulation, desktop, and durability successfully.
- All 50 states completed local 12-quarter natural-career/replay checks (600 distinct quarters, 100 checkpoints; 6-quarter replay comparisons). The 80-quarter stress and 50-state sweep ran against the combined head and did not exercise year-button UI.
- The 240-law paired eager/lazy browser gate passed on 429ead51 / run 51333960248, including exact visible state, search/filter/selection, controls, saves and RNG.
- Existing fiscal policy can lower defense spending below the legislative floor. Preserve the actual prior defense index and prevent a cut from increasing it. 18/18 focused cases (4/18 baseline).
- Shared state-tax and wage bounds now apply on activation and reversal, including overlapping laws. 22/22 tests covering four tax types, wage boundaries, actual court suspension/restoration, save/load, ordinary controls, and legacy outside-range data. Earlier 16-case subset was 6/16 before correction. Existing 72/72 clamps, 32/32 wage, 16/16 absolute, 18/18 unchanged court, 24/24 federal-tax and 11/11 refile tests passed.
- Unclipped-policy 48 snapshot hash remains identical to baseline; realism 8/8 passed. Final exact-head hosted gates pending.

## Actual player career and full-tab picture review
- Frozen rate-overlap build 31fdf18c: local 40-quarter active careers in OH/TX (office), NV (citizen), AL (organizer), 160 distinct quarters / 40 save-load replay checkpoints. All action result arrays and full saves matched. Actual handlers filed 24 bills, raised funds 58 times, resolved 262 inbox items, hired campaign staff 10 times, bought field operations 28 times and rallied 16 times. NV's citizen career won office and subsequently filed bills. AL organizer did not win office; it processed 33 inbox decisions. No forced election outcomes.
- The verified hosted desktop artifact 17662388177 (SHA-256 70aef901f4348c2a322fc55d1053c747b6f8027c4b1f9a0660d7a28044d7cccf) contains screenshots of all 15 tabs. The 240-law browser comparison: detail panels 240→1, total view nodes 12481→4712, lawbook nodes 9292→1523, median two-frame refresh 318.6→219.9 ms (single hosted environment; exact visible state and search parity).
- Manual full-tab screenshot review found an empty-looking cabinet portrait. The existing studio2039f asset is valid and decodes offline; the screenshot had no visible-portrait readiness gate. Prioritize the first three cabinet rows (and selected department detail) using the existing priority class, leaving other rows lazy. No asset edits. Add explicit viewport portrait decoding for screenshot readiness and strict checks on the Executive tab. Requires a fresh browser receipt to establish the visual outcome.

## Contractor wage floor
The parser neglected the existing state contractor premium, and delayed overlapping laws could raise it beyond its $10 limit. Both the ledger and the cost model counted dollars that should never have taken effect. Initialize parser validation with the in-force premium; clamp activation, store/reverse only the actual delta and use it in the recurring cost and labor economy. The original law receipt shows the applied wage amount. No new receipt for ordinary laws.
- ch152-contractor-wage: 2/12 before, 12/12 after (OH/TX; parse, delay, cost, fully clipped, ordinary, save-loaded court restoration/repeal).
- Unclipped policy controls still match all 48 historical snapshots; receipt UI 15/15.
