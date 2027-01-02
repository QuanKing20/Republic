# Federalis · CHAMBER 10 — Career Evidence Closure

Branch `freebuff/career-evidence-closure-1216`, base #293 exact head
`b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461`, owner `fb2-career-evidence-closure-1216`, claim marker
`f7174d88a118d79c466f6c512df5acab9fe35eec` (also the claim commit used for the measurements below).
No merge, owner acceptance, production security clearance, spending, mobile, engine or GPU work.

## Why this lane exists

Draft PR #293 run #49810980716 (`tests`, head `b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461`):

- `career-interface` run #49810980767 **passed**; `windows-compatibility` run #49810981277 **passed**.
- Regression shard 1/4 (job 153467761438) failed two contracts:
  - `tests/executive-optin-resilience.test.js:47` — `menu: src/menu.js is not the file this evidence measured`
    (expected `f377f176f4c9e1206aa18ba0d63d24ef62f149a5`, actual `cf7a56bdec857bf7676827ad7040f4100f76d4a5`).
  - `tests/executive-optin.test.js:64` — the same mismatch.
  - Cause: CHAMBER 09 corrected `src/menu.js` (tab-switch scroll reset) after the Executive evidence was last
    measured. The contracts require the evidence to name the exact source blobs it measured.
- Regression shard 2/4 (job 153467762082) failed the frozen career holdout at `tests/career-holdout.test.js:43`:
  `passive and noisy play is not ejected from every office (1 of 5 hold one)`. This is the known Node 22
  runtime sensitivity documented in CHAMBER 09 and is **not** changed here. Work CH12 owns the cross-runtime
  determinism investigation; the frozen gate, seeds, bot and contract have zero diff from the base.

## Correction made

The Executive opt-in and resilience measurements were **regenerated with their existing runners** on the claim
tree, not replaced by editing expected hashes:

```sh
NODE_PATH=<playwright-1.66.0> npx -y node@22 tools/qa/art-director/integration-optin.js
NODE_PATH=<playwright-1.66.0> npx -y node@22 tools/qa/art-director/optin-resilience.js
```

Environment: Windows 11 (win32), Node v22.24.0, Playwright 1.66.0, Chromium 160.0.8195.19.

Both runners exited 0 with `rejects: []` and `errors: []`. They refreshed:

- `QA/screenshots/art-executive-optin/evidence.json` and `resilience.json`
- captured PNGs whose pixels changed on a fresh render (7 files; hashes and byte sizes recorded in the JSON)
- `QA/screenshots/art-executive-optin/report.md` narrative figures updated to the freshly measured values
- `tools/qa/gui/office-tab-scroll.js` CLI exit status: it checked the non-existent `r.ok` and exited 1 even when
  its JSON was `ok:true`; it now checks `r.checks.ok`. The test and JSON assertions are unchanged.

No test assertion, source simulation file, gate, seed, bot, contract, or career-interface file was changed.
Recorded source blobs now include `src/menu.js` = `cf7a56bdec857bf7676827ad7040f4100f76d4a5`; both evidence
files record `head` `f7174d88a118d79c466f6c512df5acab9fe35eec` and base `chatgpt/integrated-alpha`
`f933a28c250175a2d8c5ee59f637806b294396a9`.

## Regenerated Executive measurements

Full values are in `executive-measurements-summary.json`.

### Opt-in integration (`evidence.json`, 13 captures)

| Area | Measured result |
| --- | --- |
| Default screen | shipped Executive screen; preview stylesheet absent (`dir: null`); switch off |
| Enable by pointer | real click stores `ex2: 1` in `rpsSet`; desk mounted; `--exl2-top` 102px |
| Roles × widths | President/Governor mount L2 at 1440 and 1920; observer gets the read-only `LO` dossier; 0 overflow, 0 low-contrast text, 0 hidden controls |
| Interactions | budget step, signature (bill 6 recorded in `G.act`, state `exec`), decision, queue jump `#xp-L2-matter-7`, courts link — all acted through game handlers |
| Focus and scroll | re-render keeps 260px scroll and the same focused control |
| Navigation / quarter / transition | leaving Executive removes the desk, returning redraws it; Q1 2028 → Q2 2028 with desk mounted; President → out-of-office dossier → back to desk |
| Persistence / fallback | switch and save survive reload, byte-identical round trip (1,244,075 characters); switching off restores shipped screen and clears header offset |

### Resilience (`resilience.json`, 7 captures)

| Area | Measured result |
| --- | --- |
| Injected failures (negative controls) | 5/5 (`build`, `empty`, `swap`, `throwinswap`, `after`) restore the shipped screen, clear `data-exp`/`--exl2-top`, keep 23 controls, 0 dead handlers, 1 restoration and 1 recorded error each |
| Matrix | 27/27 rows mounted (seeds 21/7/55 × OH/TX/NE × President/Governor/observer); 0 overflow, 0 dead handlers, 0 boxless controls |
| Legislation | President and Governor: signed bill becomes `law`; vetoed bill `dead` with `veto` history |
| Painted contrast | 44/44/45/45 text boxes measured (President/Governor, 1440/1920); worst 5.27:1; 0 below AA |
| Keyboard | Tab reaches 6 desk controls, all with visible focus; Enter changes a budget step and follows queue href `#xp-L2-matter-5` |
| Persistence | switch off stored; reload keeps setting and desk; post-law save round-trips (1,183,814 characters); Governor preview and shipped saves round-trip identically (1,105,241 characters) |

## Verification

- **Executive contracts:** `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js`
  → **22/22 pass** on Node 22 (`executive-contracts-node22.log`).
- **Stale-evidence negative control:** temporarily restoring the base evidence JSONs from git makes the same
  suite fail **4/22** — both source-blob checks report `menu: src/menu.js is not the file this evidence measured`
  and both capture-pin checks fail; restoring the freshly generated files gives **22/22 pass**
  (`negative-control-stale-evidence.log`, `executive-contracts-after-restore-node22.log`).
- **Related Executive suites:** `executive-design-preservation`, `executive-polish`, `executive-advisor`,
  `execagenda`, `execcredit` → **26/26 pass**, including the existing negative controls (overwritten header
  rejected, two-sided comparison pointed at one side twice rejected).
- **Navigation scroll correction:** probe `node tools/qa/gui/office-tab-scroll.js` exits 0 and reports
  Office scrolled 423 → News scroll **0**; Elections scroll 900 → Office scroll **0**, Office heading top
  **117px**, focus on **Office**; same-tab re-render keeps **700**. `tests/office-tab-scroll.test.js` → **1/1
  pass** (`office-tab-scroll-probe-node22.json`, `office-tab-scroll-test-node22.log`).
- **All six career scenarios** on claim head `f7174d88a`, Node 22.24.0 / Playwright 1.66.0 / Chromium
  160.0.8195.19 → `accepted:true`, exit 0 (`career-six-node22.log`):
  - CA seed 12 M0: 49,627 ms, 4 agreements; M1: 50,028 ms, 4; M2: 49,670 ms, 4
  - OH seed 8 M0: 48,384 ms, 1 agreement; M1: 50,118 ms, 1; M2: 50,949 ms, 1
- **Shard verification:** `node tools/ci/shard.js verify --of=4` → **225 files, each in exactly one of 4 shards**.
- **Windows compatibility (local):** all checks above ran on Windows 11 with Node 22; `tests/orchestrator.test.js`
  → **5/5 pass**. Exact-head hosted Windows, QA, career-interface and regression outcomes are reported on the
  draft PR and in #63/#65.
- **Full tracked regression (local, Node 22):** **1,792 tests, 1,790 pass, 1 fail, 1 skipped** in 337.2 s
  (`regression-full-node22-summary.log`). The only failure is the frozen career holdout at line 43
  (`1 of 5 hold one`). The skip is the existing Windows symlink-permission check (`EPERM`). The runner printed
  its complete summary and then lingered without exiting on this host; it was stopped after the summary.

## Remaining failure and limits

- The frozen career holdout still fails on Node 22 exactly as documented in #293. It is preserved and not
  worked around. Cross-runtime determinism belongs to Work CH12.
- Evidence is local Windows/Chromium evidence, not owner acceptance or a production security clearance.
  Fresh renders changed 7 capture files; their new SHA-256 hashes and byte sizes are recorded and checked by
  the contracts.
- FB1 is the integration writer. Transfer only the reviewed scoped delta: the refreshed Executive evidence and
  captures, the report figure update, the one-line scroll-probe CLI exit fix, and this evidence record. Do not
  merge wholesale.
