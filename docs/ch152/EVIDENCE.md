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
