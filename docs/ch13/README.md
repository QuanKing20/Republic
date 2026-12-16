# CHAMBER 13 — Independent determinism qualification

Independent qualification of Work's CH12 cross-runtime determinism findings (#63, #65, #295, #296). No production source, test threshold, frozen gate/seed/bot/contract, workflow, or save format was changed. All new tools are `tools/qa/ch13-*.cjs`; all evidence is under `docs/ch13/`.

## Result

Work's central causal chain is **confirmed**, with one new platform limitation, one browser failure of byte compatibility, and one portability weakness in Work's check:

1. **Node 22 vs Node 26 initialization** — confirmed exactly on the directly compared Node 22 inputs: 3,094 traced power operations, 15 source sites, first unequal output at zero-based call 1 (`economy.js:3`, `0.5 ** 1.25`), target call 2608 (`justice.js:22`), save hashes `517cac40…` (22) and `ac162ed0…` (26), and the same VT ledger. Swapping only call 2608 in Node 26 restored Node 22's full Q0 save; calls 1 and 2606 did not. **Windows count differs:** this run observed **373** bit-different outputs, while Work published 375. The save hashes and ledger match Work, and Work's own `ch12-origin.cjs` run on Windows also produces 373. This is consistent with a platform `std::pow`/libm difference on two intermediate results; Linux was not available for rerun.
2. **Q15 journalist selection** — confirmed exactly, including the first two comparisons and draw values: Node 22 makes 11 comparisons and picks J4 / Boris Underhill (story R `1513784564`); Node 26 makes 12 and picks J3 / Raul Reyes (story R `881948894`). Both enter with state `−125957658`; pair 2 consumes the same two draws (`0.22576759895309806`, `0.7628393061459064`) against J2 on 22 and J1 on 26. Decisions, order, pairs and titles match Work. Node 24 follows Node 22's old binary insertion schedule at Q15 (11 comparisons, J4).
3. **Downstream main RNG and Q31 race** — confirmed: the main RNG draw stream is identical through Q30 and first differs at Q31 index 93973 with pre-state `−1757600245` and the same value `0.13558173715136945`. Node 22 calls `challenger (campaign.js:38)` while Node 26 calls `freshFor (campaign.js:15)`; Q30 Luis Nguyen is `USH`, retired at Q23 on 22 and `SH`, not out on 26; the Q31 challenger pool contains `[50146]` on 22 and `[]` on 26. Q31 R is `1649110539` (22) vs `434227796` (26). Node 24 tracks Node 22's R and pool.
4. **Controls and compatibility arms** — confirmed on the frozen five gate jobs and selected arms: identity/count mediation controls match Work's values exactly (`J4`, 12 comparisons, Q31 R `434227796`; `J3`, 11 comparisons, Q31 R `−2014021087`); p22 matches Work 5/5 hashes, R and outcomes; pold matches Work 5/5; pboth matches p22 and Work p22 5/5; preverse matches pold and Work pold 5/5; held patterns are `00001` for p22/p24/pboth and `11011` for p26/pold/preverse. The cost probe distributions (10,000 draws per selector) match Work's `cost22.json`/`cost26.json`. Keys sampled at seeds 301, 12304, 12305 repeat Work k22 hashes exactly, drift in R at 12304/12305 between k22 and k26, and match Work's expected drift seeds.
5. **Resume and packed saves** — Node 22/24/26 load all four Q14/Q30 saves, pack and decode every slot exactly, and every same-input runtime pair differs in next-quarter bytes. Node 22 direct-tick next hashes match Work for all three Work-compatible inputs; Node 26 story R values match Work for all four inputs, but **Windows Node 26 native next-quarter bytes differ from Work Linux** for all four (see platform finding below). Node 24 uses old sort at Q15 from a Q14 save, so it picks J4 while Node 26 picks J3; on passive Q30→Q31 continuation Node 24 and Windows Node 26 produce the same next bytes from the same input.
6. **Real browser gameplay — newly tested, and it fails byte compatibility.** Chromium 159.0.8154.6 and 160.0.8195.19 output identical probes, traces and exports here, with zero console/page errors, but both differ from every Node runtime:
   - Q0 save `24f11845…` differs from Node 26/24 (`ac162ed0…`) in 19 leaf paths (housing fields `ec.hh[*].hd`, `ec.hard`, `hd`) and from Node 22 (`517cac40…`) in 22 leaf paths, including Vermont ledger differences.
   - Actual UI quarter clicks match Node R and story R at Q1 (`1205666609`, `−1383226056`) but **first main RNG divergence is Q2** (`2111750464` vs Node `1607797188`). At Q15 the browser picks J1 / Imani Jablonski with story R `−576876834` and R `−620688468`.
   - Save & load export produces exact copies of the page save (`browser-q14-export.json` `4abe84d3…`, `browser-q15-export.json` `72185606…`). Local slot 1 packs 1,868,604 characters to 383,065, decodes equal and reloads equal. Importing Node 22/26 Q14 saves and Node 22 Q30 restore the exact input hash; the next browser UI quarter has R/story R matching Node where expected (`372065484`/`881948894` and `795146078`/`2044056189`) but its saved bytes differ from every Node runtime. Browser export → browser import replays its own Q15 exactly. Malformed and newer-version saves are rejected with the current career unchanged.
   - Node 22/26/24 load browser Q0/Q14 exports and restore the exact hash, but all three produce continuation bytes different from the browser's next click.
   The browser math probe differs from Node 26 on `sin`, `cos`, `atan`, `sinh`, `cosh`, `tanh`, `exp`, `log1p`, `log10`, `atan2` and from Node 22 additionally on `pow`; this supports the math-library cause but the exact single function causing the Q2 branch was not isolated.
7. **Platform finding: Windows Node 26 native is not byte-identical to Work's Linux Node 26.** Native Windows Node 26 matches Work's published Linux trace hashes only at Q0–Q3 and Q13–Q14; it differs at Q4–Q12 and Q15–Q31, while all 32 main R states match. It matches Work's Q15 decision pairs/order/R/story R/title and all five frozen p26 outcomes and R values (held `11011`), but all five p26 saved hashes differ from Work's Linux hashes. Running Windows Node 26 with `--no-use-std-math-pow` reproduces Work's legacy trace hashes at all 32 quarters and Work's pold panel saves 5/5. The native bytes depend on the platform math library even at the same Node/V8 version.
8. **Node 24 hybrid (not in Work's arms).** Node 24 has Node 26's new `Math.pow` at Q0 (same Q0 save) but Node 22's old Q15 sort schedule. On the frozen five jobs its outcomes and R equal Node 22 5/5, but all save hashes differ from Node 22 and Node 26.
9. **Node 20** matches Node 22 on the math probe and cautious OH/301 Q64; its gate log has the same one holdout failure as Node 22/24 (3 pass, 1 fail).

## Runtime matrix used

Host: Windows x64 (`platform: win32`), system runner Node `v26.14.0` / V8 `14.6.202.34-node.58`.

| Role | Version | Exact binary | SHA-256 |
|---|---|---|---|
| Node 20 | v20.20.2 (V8 11.3.244.8-node.38) | `C:/Users/dquan/AppData/Local/npm-cache/_npx/ebaba8b9e55fd0a9/node_modules/node/bin/node.exe` | `56c1520ee33b801e8bdb92fb321cf2e98529735b6d12bd4a2a6dec0ac0bab937` |
| Node 22 | v22.24.0 (V8 12.4.254.21-node.57) | `C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe` | `f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825` |
| Node 24 | v24.24.0 (V8 13.6.233.17-node.66) | `C:/Users/dquan/AppData/Local/npm-cache/_npx/387698761821791d/node_modules/node/bin/node.exe` | `48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e` |
| Node 26 | v26.14.0 (V8 14.6.202.34-node.58) | `C:/Program Files/nodejs/node.exe` | `14c768f33959dd5678c37be4d8c31784f6821dedd3b7fe49831858d6d1345623` |
| Chromium 159 | 159.0.8154.6 | `C:/Users/dquan/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe` | `9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e` |
| Chromium 160 | 160.0.8195.19 | `C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe` | `3afe8d8c797bff8a5de8135086d3380504c6846c64ed61664289d4b0f1e373d1` |

Playwright 1.66.0 was resolved from `C:/Users/dquan/AppData/Local/Temp/pw166/node_modules` (`NODE_PATH`); Chromium was launched headless with `executablePath`. Exact paths/hashes are also in `docs/ch13/results.json`.

## Gate and inherited evidence (separate)

| Runtime | Result | Log |
|---|---|---|
| Node 20 | 3 pass, 1 fail (`holding >= 2`; 1 of 5 hold one), EXIT:1 | `docs/ch13/gate20.log` |
| Node 22 | 3 pass, 1 fail (same test), EXIT:1 | `docs/ch13/gate22.log` |
| Node 24 | 3 pass, 1 fail (same test), EXIT:1 | `docs/ch13/gate24.log` |
| Node 26 | 4 pass, 0 fail, EXIT:0 | `docs/ch13/gate26.log` |

The gate threshold and jobs were not changed. Node 26 passes on Windows with the same held pattern as Work's Linux p26 (`11011`) even though its native saved bytes differ from Linux.

Inherited Executive failures are **not** part of this simulation qualification: `docs/ch13/executive-inherited.log` records a Node 22 run of `tests/executive-optin.test.js tests/executive-optin-resilience.test.js` with 20 pass / 2 fail, both `menu: src/menu.js is not the file this evidence measured`, EXIT:1. No CH13 tool touched that evidence or `src/menu.js`.

### Windows CRLF weakness in Work's check

Work's `tools/qa/ch12-check.cjs` fails on this Windows checkout (`docs/ch13/ch12-check-windows.log`): raw `tests/career-holdout.test.js` hashes to `923189ea…`, while the published LF-normalized hash is `742abca3…`. `gateHashes()` in `tools/qa/ch13-lib.cjs` records both: LF normalized equals Work's gate hash; raw differs because git checked out CRLF. This is a reproducibility weakness of Work's check on Windows, not a simulation discrepancy.

## Evidence map

- `docs/ch13/results.json` — complete compact evidence: runtime hashes, math probes, init trace summary/swaps, Q15 decisions/pairs, Q31 call-stream Q30 Luis/R race pools, full Q0–Q31 traces for Node 22/24/26/26-legacy, controls, compatibility rows, resume/packed results, browser 159/160 flows, gate counts and caveats.
- `docs/ch13/gate20.log`, `gate22.log`, `gate24.log`, `gate26.log`, `executive-inherited.log`, `ch12-check-windows.log`, `check.log` — raw logs of independent runs.
- `tools/qa/ch13-study.cjs` — one-command rerun. It writes raw intermediate files (including full browser JSON and saves) to the new output directory and a `results.json`; `evidenceFiles` in that file names those subdirectories.
- `tools/qa/ch13-lib.cjs`, `ch13-init.cjs`, `ch13-math.cjs`, `ch13-career.cjs`, `ch13-resume.cjs`, `ch13-cost.cjs`, `ch13-browser.cjs` — independent tools.
- `tools/qa/ch13-check.cjs` — focused evidence/negative-control test.

### Reproduce

From the repository root (use new empty output directories; all paths are absolute in this run):

```bash
node --test tools/qa/ch13-check.cjs

node tools/qa/ch13-study.cjs \
  --out=C:/Users/dquan/AppData/Local/Temp/ch13/repro \
  --node20=C:/Users/dquan/AppData/Local/npm-cache/_npx/ebaba8b9e55fd0a9/node_modules/node/bin/node.exe \
  --node22=C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe \
  --node24=C:/Users/dquan/AppData/Local/npm-cache/_npx/387698761821791d/node_modules/node/bin/node.exe \
  --node26="C:/Program Files/nodejs/node.exe" \
  --chromium159=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe \
  --chromium160=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe \
  --playwright=C:/Users/dquan/AppData/Local/Temp/pw166/node_modules
```

Gate logs were produced with `node --test tests/career-holdout.test.js > docs/ch13/gateVER.log 2>&1; echo EXIT:$? >> docs/ch13/gateVER.log` using each exact binary (about 20–26 s each; no threshold changes). The inherited Executive log used `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js` under Node 22.

## Coverage and gaps

Repeated **36 of Work's 95 published panel rows**: the five frozen gate jobs on Node 22/24/26 native, Node 26 legacy, Node 26 legacy+binary, Node 22 plain, plus keys at seeds 301/12304/12305 on Node 22/26. Offsets 12,000/22,000, full 15-row keys arms, and Work's other offsets were not repeated. Q15/Q31 causal traces and browser gameplay were run once per runtime/browser. Gates were run once per Node runtime and are recorded above; they were not repeated inside the study script. Browser coverage is Chromium 159/160 on Windows only (no Firefox/WebKit, no Linux/macOS browser, no long browser career beyond Q15). Browser import tests are limited to two valid Node saves (Q14 Node 22/26, Q30 Node 22), own Q14 replay, and two rejected bad files; migration of every save version and malformed-shape fuzzing were not attempted.

## Incorrect conclusions / overlooked weaknesses and causal confidence

- **No central Work conclusion was falsified for Node 22 or for Work's legacy Node 26 path.** The init count 375 is not reproduced as 375 on Windows (373 with same hashes/ledger); it should be treated as platform/build-specific. Work's published Node 26 native hashes are Linux-specific and do not reproduce byte-for-byte on Windows Node 26; Work did limit its claim to no Windows, but the published numeric count and hashes are easy to over-read as portable.
- **Work did not test Chromium** (it recorded browser unavailability). This is now tested and shows that matching `Math.pow`/sort behavior is not enough: other elementary math differences alter Q0 economy fields, main R diverges at Q2, and browser byte compatibility fails even after exact import. Only the browser's own export/import round-trip is byte exact.
- **Node 24 hybrid** was not in Work's arms: it combines new `Math.pow` with old sort. Its existence is another warning against one-dimensional runtime labels.
- **Residual arithmetic and comparator gaps:** `**` remains in `src/policy.js:82,95,106` and `src/sim.js:6`; `src/exec.js:130` has a separate random comparator `sort(()=>rnd()-.5)`. Work did not include the former in its origin probe (our expanded init probe also saw none execute during `newGame`), and neither tool claims coverage of the latter.
- **Causal confidence:** high for Node 22 vs Windows Node 26 native (single-site swap at 2608 restores full save; Q15 decision pairs/draws and Q31 pre-state identities; exact Work controls and arm matches). Medium-high for attributing Windows-vs-Linux Node 26 byte differences to platform `std::pow`: `--no-use-std-math-pow` exactly restores Work's legacy trace at all 32 quarters and pold saves, and Work's own origin script gives 373 on Windows; no Linux binary was available. Medium for browser causality between math-library differences and the Q2 RNG branch: Q0 differs in economy fields computed in `src/econ.js:94-100`, the math probe shows `exp`/`log1p`/`log10`/trig differences, and the first main R divergence is Q2; no single Math call was isolated and no browser call-stream was captured.

## Handoff to FB1 / next steps

1. Keep the frozen gate and player untouched. Do not count experimental arms as acceptance.
2. Treat **save-portable continuation** as unresolved across OS/libm and browsers. A save currently has no engine/library provenance; imports restore exact bytes but continuation is runtime-dependent. Decide whether product policy is (a) explicit engine/ruleset provenance with legacy continuation adapters, and/or (b) replacing non-portable Math use with a fixed arithmetic contract (including `**`, `Math.pow`, `Math.exp/log/log1p/log10`, trig/hyperbolic/atan2) plus save-version boundary rules. Do not use `--no-use-std-math-pow` as a product contract.
3. Fix Work's check to normalize LF (or record a normalized gate hash) so Windows checkouts do not fail on CRLF, and add browser/Windows Node samples to the evidence standard if byte portability is required.
4. Add browser continuation checks to any future determinism gate: export, re-import in same and different engine, compare hash/R/story R/selection and packed-slot round-trip. Keep the two bad-import controls.
5. Review the remaining `**` sites and the random comparator in `src/exec.js:130` before claiming full simulation portability.
6. Keep inherited Executive failures tracked separately from this chamber's determinism qualification.
