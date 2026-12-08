# Independent technical acceptance — #141 `ff5dc4f` (claude-qa, Dec 7)

Scope: exact head `ff5dc4f35913d70005dae8bf3b960ea395cff35c` of PR #141 (`ff5dc4f Retain the visible bill work and negotiation controls in local QA`), checked out clean in a detached review worktree, nothing applied on top.
This is a **technical** verdict from the QA lane. It is not a GitHub approval and must not be counted as one (R08 stays open: no eligible reviewer exists; I do not approve my own or anyone's PR).
Evidence in this folder: `qa-review/evidence/`. Rerun commands are at the end.

## Verdict

**Technically acceptable on every check I could run here, with one open hosted check and four open code-scanning results.**

| Check | Result on `ff5dc4f` |
|---|---|
| Full regression `npm test` | **1159 / 1159 pass**, 0 fail, 0 skipped, 777 s (single process, 4 CPUs) |
| Secret scan, tree and history | 534 files, 0 tree findings, 0 history findings, 2 excused (the documented historical fixture) |
| Package `node tools/package.js` | `dist/Republic.zip`, 587 files, 63 source files, sha256 `cc50f99ac6eb1cf1a282ec289622e0e5f3ac61d6372f983faea1d9f6659fac1a` |
| Packaged build, `file://`, network off, 1440x900 | boots in Chromium, Firefox and WebKit: 0 page errors, 0 broken images, 0 external requests |
| Long-career storage (save, restart, 4 more quarters, quota failure, corrupted record) | **18 / 18 pass**: 3 browsers x {localStorage, IndexedDB} x {200, 400, 800 quarters}; largest save 12.1 M characters |
| Keyboard (real Tab key, every gameplay tab) at 100% and 200% text | 834 stops each; 0 unnamed, 0 without focus ring, 0 thin ring, 0 covered, 0 outside window, 0 positive tabindex, 0 click-only elements, 0 page errors, skip link works |
| Office at 1280x720, 1440x900, 1920x1080, 2560x1440 for citizen, legislator, governor | 0 horizontal overflow, 0 page errors; a first action is visible without scrolling in every role (citizen: "Collect ballot signatures" with "0 of 100 required signatures"; legislator: three decision cards with buttons; governor: "Sign" on the first order) |
| `npm audit` | not repeatable in a worktree without the lockfile (npm error); on the main checkout earlier today: 0 vulnerabilities |
| Hosted checks on the head | green: Regression 1-4/4, CodeQL, quick, focused, real-interface, desktop-office, native-storage chromium/firefox/webkit, **windows**, independent-visual (combined, freebuff), inventory, preview. **`combined-full` was still running when I wrote this** |

## Open items

1. **CodeQL: 4 results (was 55 on `89c3ee7`)**, all `js/bad-code-sanitization` in tooling, none in `src/`: `tools/qa/lab/planner.js:19`, `tools/sim-achievable.js:20`, `tools/sim-profile.js:14`, `tools/sim-verify.js:78`. Not reachable from the game or from player input. `qa-review/patches/codeql-4-on-ff5dc4f.patch` binds their data through `__qaData`; applies with `git apply`; qa-lab, qa-advisor and office-loss-budget tests 42/42; the three tools give the same results as before. No suppression used.
2. **`combined-full`** on `ff5dc4f`: not finished at the time of writing. Acceptance of the hosted side depends on it.
3. **Windows**: only the hosted `windows` job (success) is evidence; I cannot run Windows in this container. Packaged install on a real Windows desktop is unverified by me.
4. Natural career runs: four on the previous head `89c3ee7` and two on `ff5dc4f` itself (below).
5. **Formal approval** (R08): blocked. Nobody but the author has write access; there are no rulesets or branch protection.
6. Interface findings that belong to Freebuff, not changed by me: `$0k` is shown for zero campaign funds (Governor and Legislator headers); on the Elections tab at 2560 px the "Hire" control reads as a passive panel; the election-night view carries stock-market-style charts over a half-empty viewport.

## Natural player careers (wizard start, ordinary controls, no injected state)

Character wizard -> citizen -> signatures -> candidacy -> campaign -> election -> office -> own bills -> deals -> save/reload, 96 quarters each, on `89c3ee7`. Reports: `qa-review/evidence/natural-career-89c3ee7-*.json`.

| Start | Result after 24 years | Elections | Page errors | Reload identical |
|---|---|---|---|---|
| GA / R / 19 | Former official (governor 2042, 2046, then left) | 8 won after losing the 2028 first race | 0 | yes |
| NY / D / 7 | President (won 2044 and 2048) | 10 won | 0 | yes |
| FL / R / 23 | State Representative after losing the 2048 presidential race | 7 won, 1 lost after also losing the 2028 first race | 0 | yes |
| PA / D / 31 | Former official; 2 laws; lost 2046 (Governor) and 2050 (U.S. House) | 6 won, 2 lost after also losing the 2028 first race | 0 | yes |

The only driver failures are the label `unavailable: open campaign` (the driver tried to open a campaign panel that did not exist at that moment); no game error.
Two more on the exact head `ff5dc4f` (`qa-review/evidence/natural-career-ff5dc4f-*.json`, same method, 96 quarters, 0 page errors):

| Start | Result | Elections |
|---|---|---|
| NY / D / 7 | Governor, elected 2050 | 6 won, 1 lost (2036 U.S. House); 14 deals: 7 kept, 2 broken, 5 open; 2 laws |
| TX / R / 11 | Former official; 1 law | 3 won (state legislature 2040, 2044, 2048), 4 lost (U.S. House 2042, 2046, 2050, a special election); first win only in 2040 |

The same NY seed ended as President on `89c3ee7` and as Governor on `ff5dc4f`: the heads differ in Office, deal and QA code, so the careers differ; both are plausible outcomes, neither guaranteed.

Careers are not guaranteed to succeed: two reached high office, two ended out of it. The ladder is fast for a player who wins every early race (President at about 46 in the NY run); that is a balance question for Claude 1, not a defect.
Explanations of a refused or failed candidacy (signature count, filing fee, window) were present in every Elections screenshot I reviewed; they state the requirement and the current number.

## How to repeat

```
git worktree add --detach /tmp/ff5 ff5dc4f && cd /tmp/ff5 && ln -s <main>/node_modules node_modules
npm test
node tools/qa/secret-scan.js --history
node tools/package.js
node tools/qa/lab/save-lifespan.js --make=200,400,800 --dir=DIR
node tools/qa/lab/save-lifespan.js --browser=chromium --modes=local,idb --quarters=200,400,800 --dir=DIR --out=report.json   # also firefox, webkit
node tools/qa/keyboard-audit.js --text=100 --tag=x ; node tools/qa/keyboard-audit.js --text=200 --tag=y
```
(`save-lifespan.js` and `keyboard-audit.js` are on this branch, not yet on #141; copy them in.)
