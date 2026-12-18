# CH49 — Deterministic career correction (candidate, draft)

**Status: candidate implemented and evidenced; draft only — no production merge, no default activation, no gate/seed/test relaxation, no historical evidence rewritten.**

- Owner: `fb2-chamber-deterministic-career-1217`
- Branch: `freebuff/chamber-deterministic-career-1217`
- Exact base: `f6e3bb8d64098a07c463a36106e19dc60b63e0dd` (#329)
- Claim marker: `360ece4ce8f3c9798130c943dab9ed0b72c654c3`
- Candidate route: `republic-route/1`, ruleset `portable`, version `ch49-deterministic-candidate-1`
- Frozen holdout file unchanged: LF SHA-256 `742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550` (raw `923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33`).

## Reviewed inputs

- #65 dispatch comments 7831110744 and 7828922115; #50/CH46 receipt and analysis (`docs/ch46/analysis.json` + scripts), #330, #335, #329, #311; prior portable work CH23/32/35/38/44.
- CH46 found two causes of the Node 22/26 frozen-holdout split: runtime-dependent `Math.pow`/`**` (1 ulp; Q0 VT energy fields, first pow `justice.js:21` `(1.3533834586466165, 0.35)`) and `rnd()` inside `Array.sort` comparators (`src/story.js:137 intTick`, first trigger Q15; `src/exec.js:130` staff shuffle latent).
- The same diagnosis is visible in this branch's baseline runs: legacy base Node 22 and Node 26 differ at Q0/Q1 on all 10 jobs; the original gate is **3 pass / 1 fail** on Node 22 (`1 of 5 hold one`) and **4 pass / 0 fail** on Node 26.

## Preregistered candidate C (committed before implementation)

1. Replace every gameplay `Math.pow` and `**` exponentiation site (31 `Math.pow` in `alliance/art/courts/energy/justice/natview/office/politics/stories`, plus 7 `**` in `economy/econ/sim/policy`) with one rules helper. Legacy mode calls the native operation exactly as before; candidate mode uses the previously qualified CH23 double-double finite power (no host transcendental calls, no global `Math` monkeypatch, no rounding hacks).
2. Remove RNG side effects from the two unstable sort comparators only in candidate mode:
   - `src/story.js intTick`: one random key per journalist before selection; highest `skep * key`; first-in-order wins exact ties (`rPickTop`).
   - `src/exec.js` staff reassignment: precompute random keys, order by key desc with original-order ties, pick two (`rShuffle`).
   - Legacy keeps the original expressions and RNG behaviour.
3. Version through the router contract: legacy plain saves keep exact `{app:"republic",v:11,G,R}` bytes; candidate persistence uses explicit versioned envelopes; unknown routes/versions, malformed envelopes and legacy saves with injected metadata fail closed; no automatic migration/activation.
4. Comparison arm P: existing broader portable rules (CH23 power, keyed SHA selection, CH32 fixed math, CH33 cache), reproduced from prior branch work against the exact base in a temporary base tree (not adopted).

**Preregistered frozen panel (unchanged):** cautious/OH/D/301, chaos/TX/R/302, idle/NE/D/303, statesman/KY/R/304, grassroots/VT/D/305 (§64 quarters).

**Preregistered untouched holdouts:** H49-1 networker/WA/D/512301 (§32), H49-2 legislator/FL/R/712303 (§32), H49-3 ascender/MI/D/812307 (§32), H49-4 organizer/NH/R/912311 (§32), H49-5 climber/CA/D/612313 (§48). All are natural strategies (`controlled:false`, no setup); seeds chosen before results.

## Implementation

- `src/util.js`: candidate state (`RULESET`, `RULE_SEED`), CH23 double-double `power` embedded verbatim plus `MIN_NORMAL`/`TWO_1023` constants; `rPower` (legacy `Math.pow`, candidate exact power); `rPickTop`/`rShuffle`; fail-closed `RepublicRouting` (`SPEC`, `enable`, `current`, `open`, `save`, `createRouter`), schema contract matching CH38 envelope shape (`app/schema/route/payload`, route keys `ruleset/version/seed`).
- All 31 `Math.pow(` sites and 7 `**` sites now call `rPower`; no global `Math` replacement anywhere in `src/` (the only native `Math.pow` left is the legacy branch of `rPower`).
- `src/story.js` and `src/exec.js` keep the legacy expressions verbatim behind `RULESET === "legacy"`; candidate calls `rPickTop`/`rShuffle`.
- **Persistence separation note:** the versioned envelope is produced/validated at the route persistence layer (`RepublicRouting.save/open`); the in-game `saveText()`/`loadText()` payload stays the plain v11 save `{app:"republic",v:11,G,R}` in both modes. This preserves all frozen save tests and legacy payload bytes. Candidate checkpoints are persisted as envelopes and resumed only by opening the expected candidate envelope, enabling its metadata, then loading the payload; a plain legacy save with expected candidate fails closed (`MISSING_ROUTE_METADATA`). No automatic migration or activation.
- Frozen tests and `tests/harness.js` were not edited. No seed, threshold, acceptance Bot or memory pruning was changed.

## Evidence artifacts

- `docs/ch49/raw/evidence.json`: assembled comparisons, summaries, sizes/timings, file hashes, controls.
- `docs/ch49/raw/compact.json`: 166 per-run trace receipts (per-quarter payload bytes, SHA-256, RNG `[R,G.sx.r]`, office/en/observations/elections) and summaries; full payload strings are reproducible with the scripts.
- `docs/ch49/raw/logs/*.log`: frozen gate, budget and relevant frozen-set TAP logs.
- `docs/ch49/raw/controls.json`: 21/21 router and save-preservation controls pass (default legacy; plain exact save; envelope shape; expected mismatch; unknown version/ruleset/schema; injected metadata; payload version; invalid seed/JSON/app; `createRouter` dispatch; no auto-activation).
- Scripts: `docs/ch49/play.cjs` (fresh-process Node/Chromium player), `docs/ch49/run.cjs` (orchestrator), `docs/ch49/controls.cjs`, `docs/ch49/gate-preload.cjs` (QA-only candidate preload), `docs/ch49/p.cjs` (P arm against base tree).

## Results — candidate C on Node 22.24.0 / Node 26.14.0

### Full-state and RNG equality

- **Direct Node 26 vs Node 22: identical every quarter for all 10 preregistered jobs** (payload bytes/SHA-256, `[R,G.sx.r]`, office/en/obs and elections; all comparisons in `evidence.json`).
- **Direct/resume q16→q19 exact in both directions (Node 26→22 and 22→26) for 9/10 jobs**: F1–F5, H49-1, H49-2, H49-4, H49-5. H49-3 (ascender) matches at q16 payload and then differs at q17; this is a QA-driver artifact, not a game-state divergence: `tools/qa/lab/intel.js` keeps an in-memory `Brain` (`penalty`/`lessons`/`seen`) on the Bot object that is not part of the save. The same H49-3 resume mismatch occurs in legacy old-save continuation on both Node runtimes; all stateless careers and legacy H49-1/2/4/5 match exactly.
- **Original frozen panel candidate outcome:** F1 0 held / 7 won / 1 lost; F2 1 / 1 / 5; F3 1 / 3 / 5; F4 0 / 6 / 2; F5 0 / 3 / 3. Totals: **20 wins, 2 of 5 holding** on both Node 22 and Node 26 (gate needs ≥2 wins and ≥2 holding). Legacy base totals: Node 26 24 wins / 4 of 5 holding; Node 22 21 wins / 1 of 5 holding (original failure remains visible).
- **New holdouts (Node 26 = Node 22 full trace):** H49-1 1/4/0 age49 cash26; H49-2 1/4/0 age49 cash49; H49-3 0/2/2 age53 cash14; H49-4 0/1/2 age40 cash2; H49-5 0/0/1 age39 cash24 (entries held/won/lost). All five satisfy held≤1, cash≥0, won+lost=elections, 0<age<95, funnel populated, zero errors. No tuned holdout was replaced.

### Legacy preservation

- Modified worktree legacy default vs exact base (`f6e3bb8`) is **byte-identical every quarter for all 10 jobs on Node 26 and Node 22** (and for frozen F1–F5 in Chromium).
- Old base saves (q16 plain payloads from base) loaded into modified legacy resume **q16–q19 exact** on Node 26 and Node 22 for all jobs except H49-3's QA-driver artifact; q16 plain save round-trip is exact.
- `saveText()` remains plain `{"app":"republic","v":11,...}`; legacy route save/open is passthrough exact; no legacy save is migrated or rewritten.

### Frozen tests and budgets (unchanged files, separate legacy/candidate runs)

| Run | Node 22 | Node 26 | Result |
|---|---|---|---|
| `tests/career-holdout.test.js` legacy | 3 pass / **1 fail** (holdout test, 1 of 5 hold) | 4 pass / 0 fail | original failure visible |
| `tests/career-holdout.test.js` candidate (preload) | 4 pass / 0 fail | 4 pass / 0 fail | candidate passes same unchanged gate |
| `tests/runtime-budget.test.js` legacy | 1 pass | 1 pass | budgets intact |
| `tests/runtime-budget.test.js` candidate | 1 pass | 1 pass | budgets intact (60q wall still far under 60s) |
| Relevant frozen set (9 files, 88 tests) legacy Node 26 | — | 87 pass / 1 fail | see provenance note |
| Relevant frozen set (9 files, 88 tests) candidate Node 26 | 87 pass / 1 fail | — | see provenance note |

Relevant frozen set: `career-progression`, `career-continuity`, `career-gate`, `save-gov-integrity`, `nominee-save`, `policy`, `courts-justice-lifecycle`, `justice-baselines`, `autosave`.

**One frozen failure is a source-provenance pin, not a behavior failure:** `tests/save-gov-integrity.test.js` compares historical `QA/screenshots/save-integrity/gov.json` git-blob hashes against current files; `src/sim.js` changed from `db847796…` to `6c2d1f6a…` (the single `s.risk**3` rule site). The same single test fails under legacy and candidate; the other 87 tests pass and no behavior assertion failed. Per the brief, tests and historical evidence were not edited. This is recorded as a limitation/unresolved qualification item.

### Chromium (Playwright Chromium 159.0.8154.6, offline, actual page realm)

- Per-host Chromium direct vs Chromium q16→q19 resume is exact for 9/10 jobs (all stateless; H49-3 has the same QA Brain artifact). Chromium legacy vs base is byte-identical for frozen F1–F5.
- **Cross-host Chromium vs Node 26 candidate is not identical**: all 10 jobs first differ at Q0. The first differing fields are economy energy/hardship fields (`/G/S/.../hd`, `/hard`, `/bo`, e.g. `econ.js` `hard=1/(1+Math.exp(-…))`, `bo=…Math.exp(-z.rd*.5)`, `Math.log`), not `Math.pow`: Node 22/26 agree with each other under C, while Chromium's `Math.exp`/`Math.log` implementation differs by 1 ulp from Node 26. Candidate C intentionally replaces only pow/exponent sites and the two unstable sorts; it does **not** replace `Math.exp/log/log10/sqrt/sin/cos/tanh` (that is the broader CH32 math arm P). Chromium direct/resume therefore proves per-host continuation, but **candidate C is not cross-runtime qualified across Node↔Chromium**; the remaining host math sites are an explicit unresolved qualification item. No browser evidence was reused from prior branches because the base differs.

### P arm comparison (existing broader portable rules, base tree, Node)

- P on H49-1 and F1: Node 26 and Node 22 traces are identical (P H49-1 trace hash `f9d9be…`, F1 `961358…`); this confirms the broader arm resolves the Node split, while changing outcomes/selection and RNG accounting: H49-1 summary held/won/lost 1/4/0, cash **64** (C cash 26); F1 held/won/lost 0/4/1 (C 0/7/1).
- Clean sequential Node 26 timings (single process, no concurrent workers), total / simulation steps:
  - H49-1: base legacy 2.23s / 1.69s; C 5.01s / 2.81s (+1.65s route envelope persistence); P 3.55s / 2.99s.
  - F1: base legacy 4.50s / 2.94s; C 10.63s / 4.40s (+4.70s route envelope persistence); P 6.80s / 5.35s.
  - C simulation steps are +66% (H49-1) and +50% (F1) over legacy base; P steps are +76% and +82%. C's route envelope adds ~10.5–12% bytes (max payload 4,377,058 vs 3,981,136 on F1; 3,629,894 vs 3,284,217 on H49-1). Candidate keeps the same saved payload format/size except for value-dependent bytes; envelope overhead is measurable and should be considered before any opt-in exposure.
- P Chromium was not rerun in this bounded pass; prior CH38 browser evidence is not claimed as exact-compatible with this base. P is comparison-only and not adopted.

## Decision / limitations

- **Qualified for Node 22/26:** candidate C makes every preregistered frozen and new holdout full-state/RNG quarter trace identical across Node 22.24.0 and Node 26.14.0, passes the unchanged frozen holdout gate on both runtimes (legacy Node 22 failure remains visible), preserves legacy bytes and old saves, passes runtime budgets and 21/21 router controls, and keeps all stateless direct/resume continuations exact.
- **Not yet universally cross-runtime:** Chromium remains different from Node because uncorrected host `Math.exp`/`Math.log` (and other transcendental math) still feed the simulation; C is therefore a Node-qualified targeted candidate, not a complete Node↔browser deterministic ruleset. Broader P demonstrates cross-runtime Node equality and slower simulation; a future candidate could extend C with qualified fixed `exp/log` (CH32 arithmetic) or evaluate P for browser equivalence.
- **One frozen provenance test fails in both legacy and candidate** because historical `QA/screenshots/save-integrity/gov.json` pins the base `src/sim.js` blob; no test or historical evidence was modified. All behavioral tests in the selected relevant frozen set pass (87/88).
- **H49-3 resume mismatch** is caused by the QA `ascender` driver's in-memory `Brain`, not game state; legacy shows the same artifact. A stateless-driver continuation check would be needed to claim exact resume trace replay for that specific strategy.
- Author-only evidence; independent review still required. No default activation, no automatic migration, no production merge, no spending.

## Reproduction

Run from the worktree with Node 26 at `C:/Program Files/nodejs/node.exe` and Node 22 executable at the path in `docs/ch49/run.cjs` (Playwright via `NODE_PATH=D:/Documents/Republic/Graphics-QA-Dependencies/node_modules`):
- `node docs/ch49/controls.cjs`
- `node docs/ch49/run.cjs --phase node` / `--phase chrome` (requires a temp base worktree for baseline mode; outputs full raw JSONs)
- `NODE_OPTIONS="--require C:/Users/dquan/Projects/Republic-worktrees/chamber-deterministic-career/docs/ch49/gate-preload.cjs" node --test tests/career-holdout.test.js`
- `node docs/ch49/p.cjs` in the base worktree with CH23/CH32/CH33 extracted from `origin/pr-327`.

Evidence is author-run in this worktree; draft PR only.
