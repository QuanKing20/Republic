# CAREER-HOLDOUT-1219 — strict budget/provenance gate and new grassroots-to-higher-office holdout

Mission: `CAREER-HOLDOUT-1219` (issue #65, comment `7875124057`). Branch `freebuff/career-holdout-1219`, based on exact #403 head `829f83b3be253708d89f4522ff82581506f85eea`. Scope: `tools/qa/career-holdout/**`, `docs/career-holdout/**`, `tests/career-holdout*` only. No production merge, production source edit, live save edit, artwork/codec/runtime/selector edit, mobile work or new spending. The #403 and legacy #392 archives are preserved byte-unchanged.

## 1. Artifact provenance

- Artifact: exact corrected #392 source as inherited unchanged by #403 (`git diff 0cddf1f3..829f83b3 -- index.html src` is empty).
- Legacy archive base: `0cddf1f3668faed4cb400635870d2a4b8f502d06`.
- Holdout base: `829f83b3be253708d89f4522ff82581506f85eea`.
- Label: `corrected-pr392-0cddf1f3-via-pr403-829f83b3-distinct-from-ch101-ch106`. CH101's candidate SHA was unavailable on origin per #403 and is labeled distinct; CH106 (#404 renderer) is unrelated and is not used or conflated.
- Entry hash: SHA-256 of LF-normalized `index.html` bytes (`3eeb5f701e14a953585da1529de67c0a4c7a23f4fc21cfb3533836cc1306235b`).
- Source-tree algorithm: sorted top-level `src/*.js` basenames (JavaScript default `.sort()`); each line is `<basename>:<sha256 hex of LF-normalized UTF-8 bytes>`; lines are joined with a single `\n` with no trailing newline; the UTF-8 result is hashed with SHA-256 (`f38dfa132237000e75774963ac0be7b3d9d7a24f5e99cebeda84b6d7d00ab793`, 63 files).
- LF-normalized hashes are the cross-platform identity bound to pinned git bytes. Raw non-normalized hashes are recorded as informational only because CRLF checkouts differ from git blobs.
- `strict-gate.cjs` verifies actual worktree bytes against `git show <pinned base>:index.html` and `git show <pinned base>:src/*.js`, and checks every raw run's harness and intel hashes against the actual files. On a shallow CI checkout that contains only the PR head commit, it first fetches the pinned base commit at depth 1 from `origin` (`refs/pull/392/head`, `refs/pull/403/head` or the pinned SHA); if the pinned commit still cannot be read, provenance fails closed.

## 2. Hardened strict gate

Separate fail-closed module: `tools/qa/career-holdout/strict-gate.cjs` (`republic-career-holdout-strict-gate/1`). Legacy gate/evidence are not weakened or edited.

- Every budget row: nonnegative safe-integer usage and caps, unique quarter key, `scheduledUsed`/`paidBuysUsed` exact counts derived from `did`, scheduled vs paid vs fundraise distinguished, caps match declared 2/2, policy match, no overbudget.
- Active-quarter inventory independently derived from raw evidence: for each `q` from `initial.q` to `final.q - 1`, active when quarter-start state (initial or `quarters[q].snapshot`) has `inRace===true && campaign`, OR a passing registration occurred at `q`, OR raw `actions` contains a `campaignKind` at `q`.
- Every active quarter must have one budget row; no row may exist outside inventory. Legitimate zero-action active rows are accepted (with no `campaignActions` row); missing, duplicate, unknown, underreported, overbudget or malformed data fail closed.
- `campaignBudgetByQuarter` and `campaignActions` `did` and usage must reconcile to each other and to raw campaign control-click traces in `actions`.
- Provenance validation checks pinned base entry/source-tree/source files, harness/intel actual LF hashes, and worktree drift.

Validation runner: `node tools/qa/career-holdout/run-validation.cjs` → `docs/career-holdout/validation-results.json`.

- 8/8 immutable legacy originals accepted (342 total budget rows validated).
- 23/23 malformed negative controls rejected as expected, covering null/negative/fractional/NaN usage and caps, duplicate/missing quarter row, empty inventory, unknown action, underreporting, overbudget, and mismatched source/entry/harness.
- 1/1 positive zero-action-row control accepted (`ca-d-9401-ordinary` q15-style legitimate zero-action active quarter).

## 3. Frozen new holdout

`docs/career-holdout/panel.json` was written and frozen at `2026-12-19T21:58:29Z` before the first holdout run and was not retuned. All cases use the one frozen reasonable-legal policy with declared `maxScheduled=2` and `maxPaidBuys=2` per active campaign quarter, real wizard setup, natural UI clicks only and a hard 25-minute browser timebox. No appointed start exists in the actual wizard; starts are Sitting legislator (`off=0`), Community organizer (`off=-1, cit=2`) and Private citizen (`off=-1, cit=1`).

| Case | State/party | Start | Seed | Frozen path | Ceiling | Natural result |
|---|---|---|---|---|---:|---|
| `oh-d-9601-citizen-seat-ss` | OH / D | Private citizen | 9601 | `["seat","ss"]`: citizen -> State House -> State Senate | 80q | State Senator (off=3) |
| `tx-r-9602-organizer-seat-ush` | TX / R | Community organizer | 9602 | `["seat","ush"]`: organizer -> State House -> U.S. House | 84q | U.S. Representative (off=4) |
| `nc-d-9603-legislator-gov` | NC / D | Sitting legislator | 9603 | `["gov"]`: State House -> Governor | 84q | Governor (off=1) |
| `tx-r-9604-legislator-uss` | TX / R | Sitting legislator | 9604 | `["uss"]`: State House -> U.S. Senate | 84q | U.S. Senator (off=5) |

Coverage: 3 states (OH, TX, NC), both parties, two lawful target-path classes, 332 declared/observed quarters (80/84/84/84), 4/4 within ceilings and timebox.

## 4. Holdout results (natural gameplay only)

Raw runs: `docs/career-holdout/raw/<case>.json`; immutable run logs: `docs/career-holdout/run-logs/`.

| Case | Register | Natural outcomes | Final office | Authority checks | Save/load exact | Blockers recorded |
|---|---|---|---|---|---:|---|---:|
| `oh-d-9601-citizen-seat-ss` | first-office seat q1 (petition); target ss q24 (petition) | 7 primary wins / 0 losses; 7 general wins; first office win q7, State Senate q31 | State Senator | 2/2 | 9/9 | 8 |
| `tx-r-9602-organizer-seat-ush` | first-office seat q0 and q7 (fee, after losing 2028 primary off-ballot); target ush q31 (fee) | 9 primary wins / 1 natural primary loss (2028); 9 general wins, 1 off-ballot elimination; State House q15, U.S. House q39 | U.S. Representative | 2/2 | 12/12 | 9 |
| `nc-d-9603-legislator-gov` | target gov q48 (fee) | 8 primary wins; 8 general wins; Governor q55 (re-elected q71) | Governor | 1/1 | 10/10 | 14 |
| `tx-r-9604-legislator-uss` | target uss q47 (fee, fee raised via real Fundraise) | 8 primary wins; 8 general wins; U.S. Senate q55 | U.S. Senator | 1/1 | 10/10 | 16 |

Aggregate observed evidence:

- 7/7 passed actual registrations (0 failed); every passed registration verifies `campaignId>0`, `inRace`, `fl===1`, file flag and not-intent-only. Prepared intent, petition/fee work and fundraiser clicks are never counted as wins.
- 33 primary contests (32 wins, 1 natural loss), 33 general contests (32 wins, 0 on-ballot losses, 1 elimination before November). Natural loss is preserved, not hidden.
- 47 blockers recorded: readiness gaps, target off-ballot years, and one first-office ballot-access gap. These are recorded with exact `readyMissing`, availability, legality and balance facts; no threshold, RNG, state, clock or simulation edit was made.
- 6/6 authority checks passed after natural transitions, including both first-office and higher-office transitions. For the Governor transition, the Executive tab showed 4 real order controls and 8 replacement controls lawfully available; budget and appointment controls were not available that quarter (`budget_available=false`, `appointment_available=false`, `order_available=true`, `replace_available=true`) and were not exercised. Legislative checks verified chamber membership and no executive-role claim; the out-of-office authority check retains a `noExecutiveWhileOut` condition for natural departures (none occurred in this holdout).
- 33/33 consequence checks passed (rendered election-night text and state consequences agree for every player general election, including term-expiration/leave-office cases).
- Save/load: 4/4 mid-run, 33/33 post-outcome, 4/4 final; all 41 exact (`saveText()` SHA-256 and key fields equal after real UI load). Representative save-load states and all raw details are in the raw runs and summary.
- Strict budget on new raw: 261 budget rows reconciled to 261 independently derived active quarters for 0 violations; observed maximum 2 scheduled and 2 paid buys in every case. 721 meaningful campaign actions, 446 paid campaign-fund buys, 238 fundraises. No external spending.
- Zero failures, zero page errors, zero console errors.

## 5. Fresh replay

`tools/qa/career-holdout/replay.cjs --case=oh-d-9601-citizen-seat-ss` runs the same frozen citizen case in a new isolated Chromium process and compares deterministic evidence: status, policy, path, artifact, harness, initial state including citizen start, full action sequence, campaign budget/actions, ballot prep, filings, registrations, target checks, primary/election results and UI text, consequence checks, transitions, authority checks, save/load exact parity and per-quarter/final core state.

Result: `all_match=true`, harness unchanged, `fields_different=[]`, run exit 0, replay browser time 250,198 ms (within the 25-minute timebox), 80 quarters, 1,150 actions, 0 failures/errors; 17 replay screenshots plus 64 primary screenshots (81 total) are in the screenshot manifest. Receipt: `docs/career-holdout/replay/replay.json`; raw under `docs/career-holdout/replay/raw/`; screenshots under `docs/career-holdout/replay/shots/`. Cross-run raw file SHA differs because timestamps and `browserMs` are fresh-run metadata; deterministic fields must match exactly.

## 6. Reproduce and verify

```bash
node tools/qa/career-holdout/run-validation.cjs
node --test tests/career-holdout-strict.test.js tests/career-holdout-evidence.test.js
NODE_PATH=<node_modules with playwright> node tools/qa/career-holdout/holdout.cjs --case=<frozen-id>
NODE_PATH=<node_modules with playwright> node tools/qa/career-holdout/replay.cjs --case=oh-d-9601-citizen-seat-ss
node tools/qa/career-holdout/summarize.cjs
node tools/qa/career-holdout/receipts.cjs
```

Do not rerun a frozen holdout case expecting a different seed/routing; the panel is frozen. New raw runs write to `docs/career-holdout/raw/` and must pass both strict gates and `tests/career-holdout-evidence.test.js`. The pre-existing `tests/career-holdout.test.js` (desktop gameplay audit) is preserved unchanged.

## 7. Evidence files

- `docs/career-holdout/validation-results.json` — strict gate outcomes on 8 legacy originals, 23 malformed controls, positive zero-row control.
- `docs/career-holdout/panel.json` — frozen 4-case holdout specification.
- `docs/career-holdout/raw/*.json` — complete real-browser raw runs (332 quarters, actions, decisions, budget rows, registrations, target checks, elections, transitions, authority, save/load, blockers).
- `docs/career-holdout/summary.json`, `summary.csv` — computed results and denominators.
- `docs/career-holdout/replay/` — fresh replay raw, screenshots and `replay.json`.
- `docs/career-holdout/shots/<case>/*.png` and `replay/shots/` — representative screenshots (wizard, campaign/filing, elections, transition/authority, save/load, final office/history).
- `docs/career-holdout/screenshots.json` — screenshot manifest with raw-byte hashes.
- `docs/career-holdout/receipts.json` — exact LF-normalized hashes of new evidence, scripts and tests, plus explicit immutable legacy archive hashes (key files, 8 legacy raw runs, legacy replay raws, full archive list and aggregate archive SHA-256).
- `docs/career-holdout/run-logs/` — captured stdout/exit codes for the four primary holdout runs and the fresh replay.
- `tools/qa/career-holdout/` — strict gate, validation runner, holdout harness, summarize, replay, receipts scripts.
- `tests/career-holdout-strict.test.js`, `tests/career-holdout-evidence.test.js` — focused executable positive/negative gate controls and holdout evidence tests. The pre-existing `tests/career-holdout.test.js` is restored and untouched.

## 8. Limitations

This is QA evidence for four frozen natural cases on the exact corrected #392 source inherited by #403, not a production change, release claim, or proof that all profiles/seeds/parties reach every office. There is no appointed-start coverage because the actual wizard exposes none. Executive budget/order/appointment surfaces were inspected read-only only where lawfully available; this holdout did not exercise executive actions. The reasonable-legal campaign policy is the only holdout policy; legacy ordinary/reasonable paired evidence remains preserved unchanged in `docs/career-path/`.
