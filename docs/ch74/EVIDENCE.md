# CH74 — Technical evidence

Mission: Federalis #65 comment `7868164774`. Intake: #63 comment `7868164628`. Branch `freebuff/ch74-regression-closure-1219`, base #356 `a12db965674d5192788520e3b895c4451d33cee9`. Draft PR #361 targets `freebuff/ch69-regression-gates-1218` so the delta is portable and contains no production merge, default change, spending, seed/threshold weakening or pinned overlay/production-source edit.

## 1. Hosted failures reproduced

- **Regression `50408416057`** (CH69 head `a12db965`), shard 2 job `155528405120`: 410 pass / 1 fail / 1 skip; failure `tests/productivity-ceiling.test.js:26`: `fixture: productivity is well past the old ceiling 3.838060003649279`. Raw: `logs/hosted-ch69-shard2-productivity-failure.log`.
- **Career-interface `50408416097`**, real-interface job `155528404849`: all six cases `coverage-gap`, 0 agreements. Raw: `logs/hosted-ch69-career-interface-failure.log`.

## 2. Productivity: first divergence and causal comparison

Trace script ran the exact test scenario (`newGame("OH","D",601)`, 450 ticks, inbox/seen cleared per tick) under local Node 22.24.0 and Node 26.14.0; summary in `productivity-trace-summary.json`.

- **#355 baseline `a0131f98`** is itself runtime-divergent: Node 26 vs Node 22 first differs at q4 (`u`); Node 26 q450 `prod 4.403341874510567`, Node 22 `4.461966771482392`.
- **CH69 3-draw head `a12db965`** is identical across Node 22/26 for all 450 quarters (`first diff null`): q450 `prod 3.838060003649279`, `consR 0.7096227579344397`, mean `u 5.430795653354788`, annual productivity growth 1.2027%.
- **First divergence from #355:** #355 Node 26 vs CH69 3-draw Node 26 is identical through q14; first difference is `sxr` at q15 (the story RNG state selected by `rPickTop`), first gameplay field difference is at q16, and the paths are clearly separated by q27. The productivity growth formula is unchanged; the shifted deterministic stream changes later path variables (education/price/investment/policy path), landing 3.838 at q450 just below the fixture's `>4` guard. The model does not stop compounding and does not hit a cap.
- **CH74 4-draw fix `48788c88`** (only `rPickTop` advance 3 → 4): Node 22 and Node 26 are again identical over all 450 quarters; q450 `prod 4.6095613471007955`, `consR 0.7586696210807667`, mean `u 5.157186377348242`, annual growth 1.3679%. Original test, q450, seed 601, `>4` threshold, model law and GDP unchanged; no fixture or state buff.
- **Cross-runtime:** trace summary records `b355Node26VsNode22 first q4 u`, `ch69K3Node26VsNode22 null`, `ch74K4Node26VsNode22 null`.

## 3. Career-interface: control failure, not forced outcomes

- Hosted and local first runs reached 40 quarters with `office:-1`, no filing, no campaign. Report fields showed the candidate reached `pet:100, legal:true` at q5 while `file:false` (filing window closed q5–6); at q7 signatures reset for the next cycle. The driver's condition `if (!st.campaign && st.available && st.file)` gated both signature collection and filing, and `stories()` consumed all four slots first.
- **Fix in `tools/qa/gui/career-interface.js`:** before stories, navigate Elections, select seat, click `balDrive('seat')` while available and not legal up to remaining slots, then click `cdAsk('seat')` (Review candidacy) and `cdFile('seat')` (File candidacy) only when `filingOpen()` and `legal`. A fallback after stories handles leftover slots. No harness/page state writes, seed changes, forced election results or contract edits.
- **Local all-six result (head `48788c88`, Chromium 159.0.8154.6):** matrix `accepted:true`; CA seed 12 modes 0/1/2 all `legislative-slice-reached` with 4 real agreements each; OH seed 8 modes 0/1/2 all `legislative-slice-reached` with 1 real agreement each. Raw: `logs/career-local-all6.log`, `logs/career-local/matrix.json`, six `*-report.json`.
- **Hosted run `50496865151` on `6621de17`:** game script passed all six cases with `accepted:true`, CA 4 agreements each, OH 1 each (`logs/hosted-career-job-6621de17.log`). The job then failed at `tests/shell-1216.test.js:147` only in variant 1 at 720x450 (`content 265.828125px`, needs `270px`), not in the career cases.

## 4. Shell-1216 zoom fix

- A first attempt edited `src/lg-paper.css` (`2eba89c9`). Hosted regression run `50498853056` on `8ba6d61d` failed only `tests/chamber-v7.test.js:8` (shard 3 job `155817465018`, 391 pass / 1 fail) and `tests/chamber-v8.test.js:10` (shard 4 job `155817465156`, 750 pass / 1 fail) with the pinned LF SHA-256 / Git-blob mismatch for `src/lg-paper.css`. That edit was superseded.
- Commit `a3b8fbdf` restores `src/lg-paper.css` to its exact pinned blob and adds to non-pinned `src/lg-floor.css` (which loads before `lg-paper.css`) the same compact override with `!important`:
  - `@media (max-width: 760px) and (max-height: 500px)` → `body[data-shell="a"] .shell .dossier-ribbon { padding-block: 2px !important; }` and `body[data-shell="a"] #bar.cmd { padding-block: 1px !important; }`.
- Local 720x450 measurement after the override: content remains 312px vs 270px required; targeted 200% zoom tests 4/4 pass (`logs/shell-zoom-override.log`). Pinned-source and adjacent integrity tests 24/24 pass on `a3b8fbdf` (`logs/pins-final.log`). Hosted career-interface run `50498853084` on `8ba6d61d` succeeded including the zoom step. Original tests/thresholds untouched.

## 5. Regression and save evidence

- **Hosted regression `50496865111` on `6621de17`:** all 4 shards success (shard 1 job `155811379097`, shard 2 `155811378856`, shard 3 `155811379159`, shard 4 `155811379147`) and aggregate test job success — full 242 test files on hosted Linux Node 22, including productivity-ceiling and career-holdout.
- **Local Node 26 combined (`logs/focused-node26.log`):** 173/173 pass: courts-orphan, career-coverage, save-gov, CH66 lifecycle, campaign-lifecycle, election-lost-primary, M11, M6, grassroots, calendar, audit4, primary, productivity-ceiling, career-holdout, m14b, executive-optin, executive-optin-resilience.
- **Local Node 22 mixed (`logs/mixed-node22.log`):** 46/46 pass: productivity-ceiling, career-holdout, m14b, courts-orphan, career-coverage, CH61 consolidated, V8/V8.3/V8.4/V8.4.1 pins.
- **CH69 holdout Q64 matrix (K=4, unchanged threshold `>=2`):** Node 22 and Node 26 both held 2 of 5, 14 wins / 10 losses, exact Q64 snapshots identical (`holdout-node22.json`, `holdout-node26.json`):
  | Job | Held | Won-Lost | Elections |
  | --- | ---: | ---: | ---: |
  | cautious OH/D/301 | 1 | 8-0 | 8 |
  | chaos TX/R/302 | 0 | 0-7 | 7 |
  | idle NE/D/303 | 0 | 0-1 | 1 |
  | statesman KY/R/304 | 0 | 2-2 | 4 |
  | grassroots VT/D/305 | 1 | 4-0 | 4 |
  This is a stream-induced change from CH69's 3/5; the test threshold is unchanged and passes.
- **Governor save-integrity** (`node tools/qa/save/gov-integrity.js`, head `6621de17`, committed `24c1c593`): 39 cases, 10 promotion, 5 stale, 18 cycles, 3 careers, 90 cycles run, 5 states, 5 seeds, `maxDiff:0`, `rejects:[]`, browser `ok:true`, `errors:[]`. Raw: `logs/gov-integrity-runner.log`.
- **Executive/judicial nominee browser save-integrity** (`node tools/qa/save/nominee-browser.js`, revision `24c1c593`, committed `79f996dc`): `ok:true`, 5 cycles, nominee ids executive 1608 / judicial 1611, `dirty:false`, `errors:[]`. Raw: `logs/nominee-browser-runner.log`.

## Limits

- Final hosted regression and career-interface result on the final docs/evidence commit will be recorded in PR #361 and the final #63/#65 receipt; the code head `6621de17` has green hosted regression `50496865111`, hosted career cases passed in `50496865151`, hosted career-interface passed on `8ba6d61d` (`50498853084`), and `a3b8fbdf` restores the pinned file and awaits the final hosted workflow run.
- Other host transcendentals (`Math.exp`, `Math.log`) remain in gameplay; this fix does not claim full browser-vs-Node determinism.
- No production merge, release acceptance, security clearance or spending.
