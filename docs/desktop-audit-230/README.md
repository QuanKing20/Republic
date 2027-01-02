# Desktop audit integration #230 — independent review and one successor

**Base:** the accepted #229 successor `cdfa8183` (`freebuff/desktop-successor-228`).
**Review branch:** #230 `18ef015d` (based on the older `e6448746`).
**Integrated revision:** `b569785e` on `freebuff/desktop-integration-230` (see `docs/CHECKPOINT.md` for the latest local head).
**No merge, release, spending or GPU/artwork-environment change.**

## What was accepted

Each correction was reproduced here on the #229 tree before it was accepted. The review branch's own
failures were kept as evidence and fixed where this review found a cause.

| Correction | Independent check | Result |
| --- | --- | --- |
| Nebraska confirmations | `confirmationCh("S")` is `SH`; the 49-member legislature confirms judges and cabinet officers; `SS` stays empty and is not used | pass |
| Tied-chamber leadership | A 20–20 Florida Senate with a Democratic governor and Republican-organized leadership picks a Republican consensus nominee at the chamber median | pass |
| Malformed obligation saves | 14 malformed ledgers (wrong type, unknown state/kind, bad ids, duplicate open pair, out-of-range quarters, counter overflow) are rejected without replacing the live career; a valid ledger round-trips byte-identically | pass |
| Co-sponsor cap | A full bill (4 signatures) offers no more names and refuses a request; an NPC bill at the cap creates no obligation, a bill with room creates exactly one | pass |
| Sponsor identification | The return request says "sponsors" only when the creditor sponsors the bill, and "supports" when they merely support it | pass |
| Accessible names | Every member/dossier button's accessible name equals its visible label; the chamber filter's visible name is its accessible name; "Colour/centre" removed | pass |
| Manual save and hiring | Slot 1 restores the whole career exactly; a fractional hiring quote (100.8) is charged exactly | pass |
| Package integrity | Unsafe/duplicate/portable-name collisions are refused; explicit `--browsers=` cannot claim PASS; LF and CRLF checkouts build the same ZIP | pass |

**Review-branch failure found and fixed.** Hosted shard 3 failed on
`tests/save-gov-integrity.test.js`: the branch changed `src/sim.js` without regenerating
`QA/screenshots/save-integrity/gov.json`, so the hash-pinned evidence named the old file. The evidence was
regenerated on the integrated tree with `node tools/qa/save/gov-integrity.js`; `rejects: []`, `maxDiff: 0`.

## Defect found by this review

**Nebraska's budget could never pass.** `bTally()` still tallied the state budget in
`[lowerOf(l), upperOf(l)]`, and `upperOf("S")` is `SS`, which Nebraska does not have (0 members). The empty
chamber always voted no, so `bSumbit()`/`bAuto()` could only stall or shut down. `bTally()` now votes in
`chs(l === "F")`: Nebraska's one 49-member chamber, both state chambers elsewhere, and both federal chambers.
Covered by an independent test that a friendly Nebraska legislature can pass a budget while the federal
budget still needs the House and Senate.

## Gates on this tree

| Gate | Command | Result |
| --- | --- | --- |
| Full regression | `node --test tests/*.test.js` | **1526 / 1526 pass**, 0 fail, 0 skipped (270 s) |
| Six mandatory careers | `node tools/qa/gui/career-interface.js` | `accepted: true` at `b569785e`; CA 12 modes 0–2 four agreements each, OH 8 modes 0–2 one each |
| Desktop acceptance | `node tools/qa/probe-desktop-acceptance.js --sizes=1920x1080` | **64 / 64 checks**, 0 failures |
| Interaction audit | `node tools/audit-m16.js` | 0 defects, 0 overflow |
| Package acceptance | `node tools/qa/package-acceptance.js --zip=dist/Federalis.zip --browsers=chromium` | **PASS 6/6** (588 entries, offline restart, 1,451,192 characters identical) |
| Save-integrity evidence | `node tools/qa/save/gov-integrity.js` | 10 promotion, 5 stale, 18 cycle and 3 career cases; `rejects: []`, `maxDiff: 0` |

**Playable ZIP:** `dist/Federalis.zip`, 588 files, 14,607,768 bytes,
`sha256 7d4ee6f4bb2a1f7dd109d4ed1527e10255431769825b021a342af81376f04c4f`.
The archive is spoiler-free (built by `tools/package.js`; tests, tools, docs and legacy are excluded).

**Instrument race found while rerunning the six careers.** On one rerun, CA mode 2 and OH mode 0 reported
`interaction-failure`: the gate tried to click "Skip to results" while the election broadcast's own 1.5 s timer
replaced that button with the final result, so the click waited for an element that no longer existed (the failure
screenshot shows the final screen with only "Continue"). The game's result and buttons were correct. The gate now
stops the broadcast timer (`ENT`) before it uses the night's own controls; the explicit skip and continue clicks
still drive the election. All six careers then pass on the same revision.

## 200-quarter endurance and performance

`tests/career-endurance-200.test.js` plays a real statesman career (`OH/D/seed 407`) to quarter 200 and
asserts: one office at a time, non-negative funds, every election recorded as a win or loss, steady age
(45 → 95), bounded live bills (≤ 80), finished bills (≤ 60), archive (≤ 800) and news (≤ 120), a people pool
that grows only with retirements (< 6000), a save under 9 MB, and a byte-identical reload of the quarter-200
save in under 5 s.

Measured with `tools/sim-profile.js statesman OH D 7 200` and `tools/perf-careers.js 200 OH D 7 20`:

| Measure | Value |
| --- | --- |
| Tick time, whole 200-quarter career | 5,639 ms; **28.2 ms/quarter** average |
| Share by phase | `procTick` 31.5% (8.9 ms/call), `elect` 17% (38 ms per election), `stepS` 16.6%, `worldTick` 14%, `sxTick` 8.9%, `officeTick` 7.3% |
| Tick p50 at q20 / q100 / q200 | 37.3 / 23.7 / **17.7 ms** |
| Tick p95 at q20 / q100 / q200 | 89.1 / 64.9 / 84.0 ms |
| Vote-model calls per quarter | 8,542 → 4,440 → 2,047 |
| Stored game (uncompressed text) | 2,166 → 4,587 → **5,871 KB** |
| People pool | 303 → 1,383 → 2,824 |

**Findings.** There is no late-game slowdown: the median quarter gets cheaper as the live bill and vote-model
load falls. The cost is institutional work, not a leak: no list grows without a cap. Two measurable costs
remain: (1) p95 quarters of 80–90 ms coincide with election resolution (`elect`, 38 ms per election plus a
quarter of chamber work), which is a spike to avoid in the same frame as interface work, not a trend; (2) the
save grows with the people pool (about 5.9 MB of text, ~1.45 MB packed, at quarter 200) because people are
never deleted. The endurance gate holds both to explicit bounds and checks the reload, so a future leak or a
slower loader fails the suite.

## Preservation

- `SAVE_VER` is still **11**; no migration was added or needed.
- No file under `assets/` or `QA/screenshots` artwork was changed. The only image touched is the regenerated
  save-integrity evidence screenshot for the same governor fixture.
- The accepted six-career contract, the five-career holdout and all existing saves keep their rules; the
  obligation ledger stays optional.
- #231's gameplay changes were not read into this tree; Claude's progression work is untouched.

## Limits

- The label changes were verified in the rendered DOM and by the desktop probe; no screen was visually
  reviewed for this pass because no layout or paint code changed.
- The Nebraska budget fix is covered by tests and a full suite, not by a hand-played Nebraska governorship.
- Owner visual review of the ZIP and the usual merge authorization remain.
