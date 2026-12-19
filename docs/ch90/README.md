# CH90 — Higher-office career coverage (State Senate, Governor, U.S. Senate, President)

- **Mission:** CH90 under dispatch `CH82-1219-v3`; assignment GitHub issue #65 comment `7871101681`.
- **Branch:** `freebuff/ch90-higher-office-coverage-1219`
- **Owner:** `fb2-ch90-higher-office-coverage-1219`
- **Exact base:** #373 CH81 head `2a368bfd337c9ccfda7200bc7e44286a367b02a6`
- **Pre-registration:** `docs/ch90/panel.json` committed at `b35b84cbc6e0139ef21317b10e5a5ac8354b84c6`, SHA-256 `b7bdc79cb69c7a536658133d57ba2a3d78d9701884cb5745435694e1b7441525`, frozen before any gameplay run.
- **Status:** draft evidence only. No production merge, default change, spending, threshold/seed/RNG/simulation edit, or CH81 file change.

## Artifact and fallback label

- CH88 comparison artifact SHA-256 `309c39e65b02321f5383ff42fe96ac4414dd80380baa66b28335d57b50234587` (#375) was **not locally available** in the searched worktrees, Downloads or Temp folders.
- Per dispatch fallback, all six runs used the qualified **#368** artifact pinned in CH81, extracted locally at `.../ch81-art/run/Republic-CH76-Qualified-Combined-1219/Game/index.html`, index SHA-256 `d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69` (PR #368 head `8ab5ce3eaed8ce81fb5a3a187956b23f7c9f1d7c`, workflow run `50509001366`, artifact id `17318191966`).
- Revision/namespace difference is labeled. This lane does not claim CH88/CH91 fixes. Every run used a new disposable isolated browser context, never user data or production saves.

## Harness and policy

- New harness `tools/qa/ch90/higher-office.cjs` (syntax checked; CH81 harness and files unchanged).
- **Setup:** actual character wizard clicks and typing only (`#ng-nm`, `#ng-age`, party/background/priorities, `#ng-st`, `#ng-sd` seed). No fixture injection or `G`/`R` writes; `page.evaluate` is read-only state/text or `saveText()` hashing.
- **Frozen policy:** 6 fixed seeds and explicit route per case, same rule for all cases: attempt a rung at the first filing-open quarter where it is on the ballot (`avail`), lawfully eligible after petition/fee preparation through real controls, and all `ready(k)` items are met. Never substitute U.S. House; advance after a win; record blockers quarterly.
- **Real controls used:** Elections office cards and two-step candidacy (`cdSel`/`cdAsk`/`cdFile`), lawful ballot preparation (`balDrive`, `fund`), real campaign actions, Drafting/Chamber bill work (draft, file, witnesses, targeted meetings, co-sponsors, rally, Chamber inbox/votes), People working relationships (mentor, call round, visits), inbox/story decisions, Executive desk controls when in executive office, and Save/Load UI (`Save and load` rail button, `.drawer #sl`, slot Save/Load).
- **Save/load:** mid-campaign once per case via Save and Load UI slot 2; after each office change via Save and Load UI slot 3: save, advance one real quarter, load, compare exact `saveText()` SHA-256 and key fields.
- **Raw evidence:** `docs/ch90/raw/<case>.json`; 77 screenshots under `docs/ch90/shots/<case>/`; `docs/ch90/screenshot-manifest.json`; receipts in `docs/ch90/receipts.json`. No failed harness attempt needed retention: all six runs completed with 0 harness failures, 0 page errors, 0 console errors, 0 detected candidate-card label mismatches.

## Frozen cases and results

| Case | Runtime | Route | Seed | Final office (q) | Laws | Target/rung elections | Save/load exact |
|---|---|---|---:|---|---:|---|---|
| `ca-d-ss-9101` | #368 package | CA/D `ss` | 9101 | State Senator (q56) | 5 | ss 2034 W 67%; defended seat 2028/2030/2032/2038 | 2/2 |
| `tx-r-ss-9102` | #368 package | TX/R `ss` | 9102 | State Senator (q56) | 4 | ss 2032 W 60%; defended seat 2028/2030/2036/2040 | 2/2 |
| `ma-d-gov-9103` | #368 package | MA/D `ss>gov` | 9103 | State Representative (q56) | 4 | ss 2032 L primary; left office; ss 2034 W 69%; gov 2038 L primary; left q47; special State House q50; gov 2042 filing | 3/3 |
| `nc-r-gov-9104` | #368 package | NC/R `ss>gov` | 9104 | Former official (q56) | 2 | ss 2032/2034/2036/2038/2040 L primaries; left office q31 | 2/2 |
| `fl-r-uss-9105` | #368 package | FL/R `ss>uss` | 9105 | State Senator (q56) | 6 | ss 2040 W 62%; six repeated 2034 filing clicks (see artifact observation) | 2/2 |
| `vt-d-pres-9106` | #368 package | VT/D `ss>gov>pres` | 9106 | State Representative (q68) | 2 | ss 2032 L; re-entry ss 2034 W 68%; gov 2036/2038/2040 L primaries; special State House 2042 W | 4/4 |

All six runs completed 56 quarters (VT 68) with clean errors. Mid-campaign save/load exact parity is 6/6; post-office-change save/load exact parity is 9/9 across all cases (`sameText`, `sameFields`, `beforeHash === afterHash`, load returns to saved quarter). Focused harness test passes 5/5 (`tests/ch90-harness.test.js`).

## Attempted / achieved denominators

| Target | Cases in route | Target checks | Available | Available+ready | All filings for rung | Target filings | Ballot-prep actions | Mine contests | Wins | Losses | Office transitions |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| State Senate | 6 | 142 | 100 | 46 | 20 | 13 | 49 | 12 | 5 | 7 | 5 |
| Governor | 3 | 32 | 21 | 16 | 7 | 4 | 6 | 4 | 0 | 4 | 0 |
| U.S. Senate | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| President | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

- **State Senate:** 6/6 cases attempted; 5/6 cases won the rung. Readiness blockers were laws enacted (54 checks), party colleagues backing (31), years in public office (20). Ballot access used lawful candidate petition signatures in CA/MA/NC/VT/FL and signature/fee rules in TX (1000 signatures collected through real controls before filing).
- **Governor:** 3/3 route cases attempted; 4 target/re-entry filings in MA/VT (2 in MA including re-entry after leaving office; 4 in VT); 4 gubernatorial contests, **0 wins**. Readiness blocker: party colleagues backing (5 checks). Ballot access fee required in MA ($3,500 typical figure) and VT ($3,500 typical figure), covered by lawful fundraising. Losses: MA 2038 primary; VT 2036, 2038, 2040 primaries.
- **U.S. Senate:** FL route case did not win the prerequisite State Senate rung until 2040, so the U.S. Senate rung was never available/ready; **0 filings, 0 contests, 0 wins**.
- **President:** VT route case never won Governor, so the President rung was never reached; **0 checks, 0 filings, 0 contests, 0 wins**.
- **Continuity:** first bill filed 6/6; first law enacted 6/6; 23 laws total; own-seat filings and special-election re-entries occurred in MA/NC/VT; natural election losses 11 retained; natural election wins 28 (including seat defenses and specials).
- **Executive actions:** 0 — no case won Governor or President, so no executive desk/order/nomination/budget controls were reachable. This is an outcome blocker, not hidden coverage.
- **Promises at final quarter:** delivered 5, tried 1, nothing 6 across the 12 priority promises (CA edu delivered; MA edu tried; TX both nothing despite 4 laws; FL both delivered; VT/NC edu delivered; hlt nothing elsewhere).

## Blockers and observations

- Blockers total 22 recorded with exact quarter, availability reason, readiness items, legal bar and ballot-access shortage where applicable. Readiness/availability/ballot-access blockers are separated from hard failures.
- **FL artifact observation:** six target candidacy click sequences for State Senate 2034 (q23-28) produced `G.run="ss"` while the campaign card stayed on the 2034 State House primary (no ss 2034 contest). A later ss 2040 filing at q47 was valid and won at q55. The repeated filings are retained verbatim in raw evidence and flagged as isolated artifact behavior; no production edit was made.
- **MA/VT/NC re-entry:** natural primary losses caused leaving office at term end; later special elections returned the character to State Representative (MA q50, NC q26, VT q44/q62), followed by further lawful higher-office attempts.
- **No confirmed harness/control failure:** 0 failures, 0 page errors, 0 console errors, 0 label mismatches. The FL artifact behavior above is preserved as an isolated observation, not fixed.
- **Hosted checks:** hosted exact-head CI is separate and not claimed green here; draft PR and local receipts are the evidence.

## Reproduce

```sh
# Verify the qualified #368 package index SHA-256 and extract once to a temp folder.
NODE_PATH="<node_modules with Playwright>" node tools/qa/ch90/higher-office.cjs \
  --case=ca-d-ss-9101 --url="<extracted-package>/Game/index.html"
# Repeat for the other five frozen case ids in docs/ch90/panel.json.
node tools/qa/ch90/summarize.cjs
node tools/qa/ch90/make-receipts.cjs
node --test tests/ch90-harness.test.js
```

## Limits

- Local Windows Chromium headless desktop only; no mobile, Firefox, Safari or human screen-reader check.
- One fixed six-case panel with 56/68-quarter horizons; no seed shopping, forced outcomes, threshold changes or clock manipulation.
- One frozen artifact (#368 package) with labeled CH88 fallback difference; hosted exact-head CI not observed here.
- No production merge or spending.
