## Dec 19 CHAMBER 76 — QUALIFIED COMBINED SUCCESSOR (`freebuff/ch76-qualified-combined-1219`, from #363 CH73 `0083e09ec`)

Internal comparison candidate; no production merge, release approval, default change, owner acceptance or spending. Imported the full documented 16-file CH69+CH74 runtime delta from #355 `a0131f98` → #361 `030478197` (`alliance/art/courts/econ/economy/energy/exec/justice/lg-floor.css/office/policy/politics/sim/stories/story/util`), the lawful `tools/qa/gui/career-interface.js` driver and pinned-file LF attributes; `index.html`/assets and historical CH73/71/70/67 pins/receipts unchanged. New independent layer `dist/ChamberV850` and single-extraction package `Republic-CH76-Qualified-Combined-1219.zip` (26 modes, all-off default). `tools/qa/ch76/ci-package-gate.js` unshallows/checks ancestry, preflights 60 commits + 140 blobs (including base CH73 runtime sources for partial clones), builds frozen CH65→CH68→CH71→CH73 on pinned sources, restores branch sources, overlays all 16 corrected runtime blobs byte-verified in manifest and ZIP, and packages; dedicated workflow `.github/workflows/ch76-qualified-combined.yml` checks before upload. Evidence: `docs/ch76/verify.json` 0 failures / 12 size rows / 6 keyboard rows / 14 screenshots / default parity 12/12 / action parity true (`b8|1546957:294355368:1966160333`) / finder 34/38/40 tabs vs 135 / 6/6 live actions reached / A/B 99 seats + 6/6 actions in view at all four desktop sizes; `docs/ch76/seed-distribution.json` 8 seeds × 450q + 120q paired baseline comparison (all q450 error-free; median prod 4.307→4.562, u 6.12→4.98, debt 159.68→154.45 %GDP; weakest seed 647 prod −0.246 and GDP −21.9k, seed 55 debt +49.0 to 175.45 <260 bound); local career-interface 6/6 accepted; Node 22 holdout/productivity/M14b 15/15; extra m14b/courts/optin 37/37; focused Node 26 255/256 (sole local Windows CH71 receipt hash mismatch; hosted Linux passes); renewed save evidence on clean head `c5d29dac` (gov 39 cases/90 cycles/maxDiff 0; nominee ok true/dirty false/5 cycles/ids 1608,1611). Hosted on `d929af74`: CH76 package run `50507769252` success (artifact 18,876,051 bytes SHA-256 `5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408`), tests `50507769423`, career-interface `50507769221`, Windows `50507769363`, QA `50507769612`, repository-audit `50507769283` all success. Details `docs/ch76/README.md`; not independently reviewed.

## Dec 19 CHAMBER 73 — PACKAGE GATE AND CHAMBER KEYBOARD (`freebuff/ch73-package-gate-keyboard-1219`, from #360 CH71 `8a1966860`)

Internal comparison candidate; no production merge, release approval, default change, owner acceptance, spending or new art. General regression package gate fixed: `.github/workflows/test.yml` runs `node tools/qa/ch73/ci-package-gate.js --prepare` only on the shard containing `chamber-ch71-combined.test.js` or `chamber-ch73.test.js` (other shards explicitly skip); `tools/qa/ch73/pin-preflight.js` checks 9 exact commits + 117 pinned blobs fail-closed (base CH71 plus all earlier pins); the gate builds CH65→CH68→CH71→CH73 and genuine CH71/CH73 ZIPs. `chamber-ch71-combined.test.js` now explicitly fetches the CH68 base pin fail-closed; negative tests cover missing/corrupt pin and package. New package-only Chamber keyboard overlay (`tools/qa/ch73/chamber-ch73.js/css`, V849, loads after CH70 before CH61-R1/CH65-R1) gives the seating plan one roving tab stop, arrows/Home/End seat focus, original Enter/Space/click actions kept, accessible labels; compact CH70 A desk at ≤1500px keeps 6/6 live actions at 1280×720. All 26 CH71 modes and all-off default preserved; pinned layers/production untouched. Evidence: `docs/ch73/verify.json` 0 failures (12 size rows across 4 desktop sizes × original/A/B: A/B 99/99 seats + 6/6 live actions in view; 6 keyboard rows: finder 34/38/40 tabs vs 135 old, 6/6 live actions reached, Enter/Space/click profile 3/3, keyboard action parity true; 12/12 default text parity; 0 page errors; 14 screenshots), focused 14-file suite 133/133 pass; local ZIP 18,856,735 bytes SHA-256 `c781ac8d53ed7d734903332594140fc3f63dc897ec83faf855afda992c811307`, 733 entries, 730 files verified, 0 nested ZIP; hosted exact-head checks pending on draft PR. Details `docs/ch73/README.md`; not independently reviewed.

## Dec 18 CHAMBER 71 — COMBINED CH70 SUCCESSOR + PACKAGE RELIABILITY (`freebuff/ch71-combined-ch70-1218`, from #357 CH68 `37e070bf1`)

Internal comparison candidate; no production merge, release approval, default change, owner acceptance, spending or new art. Isolated successor integrating pinned #358 CH70 `19a50c7c9` (Chamber A/B, History A/B) into CH68. CH70 standalone output is isolated to `dist/ChamberV846-CH70` (PR #358 collided with CH67 standalone V846); CH71 builds `dist/ChamberV848`. All 21 CH68 modes are preserved plus four CH70 alternatives and the provisional full-play combination Chamber B + History A + Laws A + Stories B (26 modes, default all-off). CH70 CSS/JS load after CH63/CH67 and before CH61-R1/CH65-R1. Package reliability: `tools/qa/ch71/pin-preflight.js` verifies pinned commits/blobs with `GIT_NO_LAZY_FETCH=1` and explicitly fetches missing objects with bounded non-interactive retries (90s × 2), exit-classifying infra vs source errors; workflow `.github/workflows/ch71-combined-ch70.yml` runs it before builds. Save-integrity evidence genuinely regenerated by `node tools/qa/save/gov-integrity.js` for the CH66-changed `src/sim.js` (0 rejects, sim.js blob `df523f45c8a0d48fce62fdcb5783d1ed547c87c5`); prior receipt preserved in `docs/ch71/historical/`. Evidence: `docs/ch71/verify.json` (integration), `docs/ch71/ch70-verify.json` (CH70 layout/action parity on V847 vs V848), `docs/ch71/ch67-verify.json` (law status/decision purity on V848), focused tests, ZIP `dist/Republic-CH71-Combined-CH70-1218.zip` 18,815,862 bytes SHA-256 `f215b48279fda16c6f511c7856b43ecb7d31691794c8b3ab57df4f00865bb882` (hosted artifact adopted; local `1d434159…` differed only in 7 inherited manifest/sums files), 728 entries, 725 files verified, 0 nested ZIP. Hosted CH71 run `50413010038` (head `9bb74739`): success; preflight acquired 22 missing blobs on fresh partial checkout, build/package/upload passed, focused 125/125 pass. CH70 receipt 72 rows 0 failures; CH67 receipt 48/48 transitions 0 bad. Details `docs/ch71/README.md`; not independently reviewed.

## Dec 18 CHAMBER 68 — COMBINED SUCCESSOR INTEGRATION (`freebuff/ch68-combined-successor-1218`, from #353 CH65 `453430689`)

Internal comparison candidate; no production merge, release approval, default change, owner acceptance, spending or new art. Isolated successor integrating pinned #354 CH67 `54a32f6c8` (Stories/Laws workspaces A/B; Laws A / Stories B preferred provisionally, all variants retained) and #355 CH66 `a0131f989` (election lifecycle mechanics as an intentional production source delta in `calendar/candidacy/econui/grassroots/help/hq/sim`) into the rebuilt CH65 layer. CH67's colliding standalone output is isolated to `dist/ChamberV846`; CH68 builds `dist/ChamberV847`, preserves all 16 CH65 modes and adds 5 alternatives (21 total, default all-off). CH67 CSS/JS load after CH63 and before CH61-R1/CH65-R1. CH68 package-only corrections: CH19 lost-campaign next year uses `nextBallotYr` (2030 after a 2028 loss), CH19/CH56 primary ballot and poll labels are phase-accurate (guarded when no campaign exists), production layer sources and earlier pins unchanged. Evidence: `docs/ch68/verify.json` 0 failures (60 tab captures default+combined × dense+sparse, 0 page/console errors, 0 overflow, CH67 off text parity 2/2, state/RNG 5/5, quarter q10→11, save export/import exact hash, CH19/CH56 phase labels 12/12); `docs/ch68/receipts-ch66.json` real-click audit seeds 101/202/303 + old save + 8 modes 0 errors; focused 11-file tests 106/106 pass; `career-holdout` 4/4 locally (hosted base shard failure unchanged/not waived); ZIP `dist/Republic-CH68-Combined-Successor-1218.zip` 18,766,454 bytes SHA-256 `52ac0ff5b14485e2eaa512df45095e5db14ae537539fb58b2393cf689a31cf2a` (hosted artifact adopted; local pre-adoption `5aac6bdb…` differed only in 7 inherited manifest/sums files), 723 entries, 720 files verified, 0 nested ZIP; index SHA-256 `04cbc1a8b4779a0eef89eb33954eb9142952651a297caeb52fc2d727497b17ba`. CH67 checks on combined candidate 0 failures / 48 transitions. Hosted CH68 run `50398571575` built/uploaded artifact and failed only CH66-transferred `career-coverage` line 41 'held the State Senate' on Linux/Node 22 (passes locally 106/106 on Windows/Node 26); reported, not weakened. Details `docs/ch68/README.md`; not independently reviewed.

## Dec 18 CHAMBER 65 — CONSOLIDATED DESKTOP COMPARISON (`freebuff/consolidated-desktop-comparison-1218`, from #349 CH61-R1 `bcaaafd0`)

Internal comparison package; no production merge, release approval, default change, owner acceptance or spending. Integrates corrected pinned #350 CH63-R1 `1a05550fe7d56157602e775a67295b3f81260a7a` (CH59-R2 `ccd4c8ee`, CH52 `ba6473c4`, provenance-based law status) over V8.4.2/CH61-R1, preserving CH56/CH57/CH58/CH51 layers, 16-mode `LAUNCH.html` and all-off default parity. CH65-R1 package-only overlay (`src/ch65-r1.css`, `src/ch65-r1.js`) fixes the #65 addendum Elections selected-card defect: foundation dark-gradient selected `.cdc.on` cards now use light inks (foundation selected title 8.46:1; original gold card 7.29:1; Chamber A/B 10.74:1; 24 theme×variant rows 0 failures, real click passes) and routes `Alt+Shift+G` to CH59 instead of the V8.4 `install.js` design preview (real shortcuts P/F/G/H/L/K pass, preview stays closed). Evidence: `docs/ch65/verify.json` 0 failures, 114 captures (15 tabs × 4 sizes dense 60 + sparse 15 + citizen 15 + variants 24), 0 page errors, 0 clipped/overflow; parity 30/30 vs V8.4.2 and 12/12 vs V8.4.4; state/RNG 17/17 modes; axe 38 rows 0 violations; zoom 30/30 rows; journeys (wizard, nav 15 tabs, keyboard, draft file bill, quarter, CH56 clicks, save/reload/export/import, save compat) and contracts pass; clean extraction 718 files/no nested ZIP. ZIP `dist/Republic-Consolidated-Desktop-Internal-1218.zip` — 18,681,062 bytes, SHA-256 `3b45743ea6df62fd509290e56abdd523aa3bf2667f4c7dd33d68aaae6564b1e1`, manifest `f51a5627…`, focused test 7/7 pass. Remaining: default People 4/3 shared portrait assets and 45% initials, People A tall default, repeated hero/sparse dead space, CH59 History A empty band, rough Economy ticks, sparse Legislature/Laws gaps, author-collected only, hosted gates reported on the draft PR. Details `docs/ch65/README.md`.

## Dec 17 CHAMBER 51 — V8.4.1 ACCESSIBILITY CLOSURE (`freebuff/chamber-v84-accessibility-closure-1217`, from V8.4 base `08f66e3f02497f8b4f6b5b552387d9db3cb3c309`)

Internal incremental review package; no merge, owner acceptance, production security clearance, release approval or spending. Separate V8.4.1 comparison package (`tools/qa/comparison-v8_4_1/`, schema `republic-graphics-comparison-v8_4_1`, root `dist/ChamberV841/Game`, name Chamber Consolidated V8.4.1) preserves V8.4 tooling, ZIP, all overlays byte-exact, production source, approved art, national default and unique Legislature guidance. One new overlay script `chamber-v84-a11y.js` (SHA-256 `1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca`) sets `tabindex="0"` on a genuinely scrollable region with no focusable content only while it scrolls, and removes it otherwise. Baseline V8.4 default-off creator selected portrait at 1440×900@200% emulation: axe `scrollable-region-focusable:1` on `#pv`; candidate: 0 violations, no extra tab stop when not scrollable, keyboard focus ring and PageDown scroll verified. Evidence: focused 11-file tests 72 (63 pass, 9 skipped, 0 fail); shard verify 239 files; `docs/chamber-v841/a11y.json` 0 failures/0 errors (creator candidate 126 rows, baseline 105, keyboard 2, screens 36, modals 36, accessibility tree 2; baseline defect 1 recorded separately); real browser zoom 36 rows/0 axe violations; decoded-pixel equality 12/12 pairs; labeled contact sheet `docs/chamber-v841/contact-sheet.jpg` (913,590 bytes, 31 captures). Remaining issues: inherited shell `button.dec` label mismatch, inherited Designs dialog preset contrast 1.37:1, no human screen-reader session, Firefox/Safari not tested. V8.4.1 ZIP `dist/Republic-Chamber-V8.4.1-1217.zip` — 39,658,945 bytes, SHA-256 `9f604565437d590733ee4f9684449a65046f1efe968fa50a8d1877a60185fa03`, manifest revision `0d8c0848dd53b40a151dd2c652e2b3b45f61decd`, 802 entries, fresh-extraction verify 801 hashes OK. Details: `docs/chamber-v841/README.md`; raw evidence in `docs/chamber-v841/`.

## Dec 17 CHAMBER 47 — V8.4 CREATOR AND INFORMATION INTEGRATION (`freebuff/chamber-v84-creator-integration-1217`, from V8.3 base `a123fd90a5824280687cce33259e7b43e8d21651`)

Internal incremental review package; no merge, owner acceptance, production security clearance, release approval or spending. Package-only V8.4 overlay over V8.3 integrates exact #326 CH42 creator A/B and R information overlays plus exact #321 CH40 dependency, wired byte-exact and default off (`?ch42=A|B|off`, Alt+Shift+C; `?ch42i=R`; `?ch40=A|B|off`, Alt+Shift+K); #325 is excluded. Production source, approved assets, original national default, unique Legislature guidance and V7/V8/V8.1/V8.2/V8.3 packages and ZIPs are untouched (`src/natview.js` `3adbc395…`, `src/natview.css` `9014e9a9…`). Evidence: focused 10-file tests 67 pass; audit-m16 clean; shard verify 238 files; matched 160-shot comparison 0 failures (default-off creator pixel-equal in 4/4 sizes, default-off info matches baseline 24/24, R retains every baseline line 24/24); audit 0 failures/0 errors (creator 126 rows, functional 18, info 72, finish/save 3, platform chips 8, contrast 160 samples minimum 11.75:1; two inherited off-only 200% emulated `scrollable-region-focusable` rows recorded separately); keyboard 4 sizes 0 failures; real browser zoom 120 rows/40 axe scans 0 violations; CH43 regression keyboard 353/353 focusable controls per size and real browser zoom 84 rows/28 axe scans 0 violations; V8.4 ZIP `dist/Republic-Chamber-V8.4-1217.zip` — 39,655,398 bytes, SHA-256 `a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2`, manifest revision `b440d6eb09a516d827931b0f24efff3bda9fa6e1`, 801 entries, fresh extraction verify 800 hashes OK. Details: `docs/chamber-v84/README.md`; raw evidence in `docs/chamber-v84/`.

## Dec 17 CHAMBER 43 — V8.3 CHARTS AND ACCESSIBILITY (`freebuff/chamber-v83-chart-accessibility-1217`, from V8.2 base `1c7f21ccc2cf7673ad13c6965641998ad5b1553c`)

Internal incremental review package; no merge, owner acceptance, production security clearance, release approval or spending. Package-only V8.3 overlay over V8.2 corrects six demonstrated defects: Office carry-pledge contrast false negative from the inherited `.it` opacity fade (foundation `.it{animation:none}`); National A rank-strip accessible name missing its visible state abbreviation; Energy legend clipping and heading edge contact (viewBox gutter 560→584, heading y=12→16); History timeline quarter-label bottom clipping (viewBox height +6); Nation rank-strip abbreviation bottom clipping (viewBox height +4); and the History "Your career" voting-record filter select overflowing at 1280×720 with 200% real browser zoom (wraps search input below 700 CSS px and lets select shrink). All five National A screens and National B were audited at four desktop sizes; no other chart clipping, missing unit or legend defect was demonstrated. Production source, approved assets, original national default, unique Legislature guidance and V7/V8/V8.1/V8.2 packages/ZIPs are untouched (`src/natview.js` `3adbc395…`, `src/natview.css` `9014e9a9…`). Evidence: focused 9-file tests 62 pass; audit-m16 clean; shard verify 237 files; browser 4 sizes/84 shots/71 axe scans/0 violations; matched 64-shot V8.2→V8.3 comparison 0 failures (Office axe 1→0 at 1920/2560, Energy overflow 1–2→0, History 13→0, rank mismatch 1→0); contrast 88 screens 0 failures; 200% emulated zoom 60 screens 0 failures; actual browser zoom 84/84 rows with 28 axe scans 0 violations; keyboard/focus 4 sizes/6 screens 24 axe scans 0 violations, 353 focusable controls tested per size all focus-visible, rank-strip, Energy tabs and History timeline keyboard journeys pass; expanded P1 benchmark 2 source-identified packages × 3 runs × 8 screens × 4 actions (no regression, no speedup claimed; RSS and screen-reader AT not available). **Verified V8.3 ZIP:** `D:\Documents\Republic\Republic-worktrees\chamber-v83-chart-accessibility\dist\Republic-Chamber-V8.3-1217.zip` — 38,307,403 bytes, SHA-256 `c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5`, manifest revision `a590114d95f8aa10d86bd2da77cf1063d362c894`, 788 entries, fresh extraction verify 787 hashes OK. V8.2 ZIP preserved at `..\chamber-v82-coherence\dist\Republic-Chamber-V8.2-1217.zip` (38,302,489 bytes, SHA-256 `01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385`). Details: `docs/chamber-v83/README.md`; raw evidence in `docs/chamber-v83/`.

## Dec 16 CHAMBER 15 — PREMIUM V7 INTEGRATION (`freebuff/chamber-v7-1216`, from V6 `a7886c038996f8bf8387b0b150f49980ef3cb253`)

Internal consolidated review package; no merge, owner acceptance, production security clearance, release approval or spending. Integrates #294/#297 shared interface shell A/B (A · Ledger, B · Dispatch) with Settings sync and preserved slate/top-nav prototypes, #293 career tab-switch scroll reset and #296 Executive evidence closure in one 13-field Designs preview (`republic.compare11`), preserving Opening C (#266 reference lock), Election Night, prior alternatives, compare05–compare10 imports and normal saves. #295/#299 experimental rulesets not imported. V6 tooling/ZIP and V5 ZIP preserved unchanged (V6 `dist/Republic-Chamber-V6-1216.zip` 35,054,547 bytes SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2`; V5 `dist/Republic-Chamber-Foundation-1215.zip` 31,500,938 bytes SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`).

**Review fixes.** Excluded `.xg` workspace from generic Foundation button rules (Executive tab/agency/switch hierarchy restored; computed styles distinct); integrated #297 `officeDeskColH` wrapper and `.office-deskcol` grid pin (People/Office overlap removed); limited Dispatch non-hover rail expansion to `:focus-visible` and blurred pointer-activated rail buttons (rail stays 60 px after Designs apply and pointer navigation); set `.rail-pin` accessible name from its visible label (axe 0); capped Designs dialog by root `--z` so auto zoom at 2560×1600 keeps Apply/Cancel inside the visual viewport.

**Evidence.** Browser `docs/chamber-v7/browser.json`: 4 desktop runs (1280×720 dusk, 1440×900 studio, 1920×1080 ink, 2560×1600 DPR1.25 original), 75 captures per run (150 images: 148 required + portrait extra), 78 unique capture names, 65 axe scans / 0 violations, 0 page/console/request errors; shells A/B + proto sync, rail 60 px after Designs apply/pointer nav, Executive hierarchy checks true, Opening C lock, prior lanes, real carry/Sign/Veto/quarter journeys. Actual-pixel contrast `docs/chamber-v7/contrast.json`: 76 screens, 0 failures/errors, minimum 5.56:1 (9,473 text nodes / 12.6M glyph samples). Review captures `docs/chamber-v7/review/` (14, Executive B cabinet/orders and People A inspected). Focused tests 50 pass; desktop-design 9 pass; shell browser 27 pass; office-tab-scroll probe `ok:true`; six career scenarios accepted 6/6; shell QA capture 34 frames 0 overlaps/0 blocked, matrix 60 rows 0 overflow/overlap/nav clip, perf medians 3.1–3.4 ms render. Limits: shell contrast tool needs local python3+PIL (V7 contrast ran instead); hosted CI not awaited; #297 pinned at qualified draft head `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` with no release marker; known frozen `tests/career-holdout.test.js:43` Node 22 failure disclosed. **Verified V7 ZIP:** `dist/Republic-Chamber-V7-1216.zip` — 36,438,747 bytes, SHA-256 `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e`, manifest revision `05e6089ce4b47c0442fee91643a3963030562df1`, extracted to `qa-report/chamber-v7-extract`; verify passed 769 hashes, 154 images, 13 fields, Opening C lock, V6 preserved, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting + refinement interactions OK. Details: `docs/chamber-v7/README.md`.

## Dec 16 CHAMBER 07 — CONSOLIDATED V6 INTEGRATION (`freebuff/chamber-v6-1216`, from V5 `db53b58f72a5ec0a0b09a1e314c99d9ba6044775`)

Internal consolidated review package; no merge, owner acceptance, production security clearance, release approval or spending. Integrates released #288 People/Courts (`eed83de2`), CH05 Stories/Laws/Drafting (`b488f1a9`), and #291 Legislature/Executive refinements (`86cba824`) into one 13-field Designs preview (`republic.compare10`), preserving Opening C (#266 reference lock), Election Night, prior alternatives, `compare09`–`compare05` imports and normal saves. V5 ZIP preserved unchanged at `dist/Republic-Chamber-Foundation-1215.zip` (31,500,938 bytes, SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`).

**Evidence.** Browser `docs/chamber-v6/browser.json`: 4 desktop sizes (1280×720 dusk, 1440×900 studio, 1920×1080 ink, 2560×1600 DPR1.25 original), 72 captures/run (144 files, 142 required + extra), 75 unique shots, 62 axe scans / 0 violations, 0 page/console/request errors; real People/Courts/Stories/Laws/Draft interactions, refined/classic Legislature/Executive, project-vote click, carry click, Sign/Veto, theme reversibility and compare05–09 imports. Actual-pixel contrast `docs/chamber-v6/contrast.json`: 76 screens, 0 failures/errors, lowest 5.56:1 (9,485 nodes / 12.6M glyph samples). Lane medians 2.0–16.1 ms at 1280 (max median 19.0 ms across sizes). Focused tests: 54 pass, 0 fail.

**Independent review fixes.** Excluded Foundation paper-context dark-ink rules under Stories/Laws lanes (fixed dark-on-dark, now 6.19:1 minimum); People B selected-tab inverse ink; Courts A marker spacing under counts; People card and project-vote accessible names; tab-change scroll reset; neutral pointer in contrast/review harnesses to avoid stale tooltip artifacts. Remaining observations: 31 unique faces across 36 People cards (existing pface compatible looks, 0 broken), repeated lead summary across Stories B outlet cards (story data), Courts A bench below fold at 1280/1440, Draft A/B same released paper by design. #293/#294 and FB2 career-correction families not imported; hosted CI not awaited. **Verified V6 ZIP:** `dist/Republic-Chamber-V6-1216.zip` — 35,054,547 bytes, SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2`, manifest revision `78ce3221e1cee3e610e86d0c01a428110d0dec5d`, extracted to `qa-report/chamber-v6-extract`; `verify.cjs` passed 763 hashes, 142 images, 13 fields, Opening C lock, V5 preserved, People/Courts/Stories/Laws/Drafting + refinement interactions OK. Details: `docs/chamber-v6/README.md`.

## Dec 15 CHAMBER 03 — CHAMBER INTEGRATION FOUNDATION V5 (`freebuff/chamber-integration-foundation-1215`, from released V4 #286 `d8ba3037`)

Internal visual review package; no merge, owner acceptance, production security clearance, release approval or spending. Branch integrates #284's three-file security closure and #285's carry-decision fix, refreshes stale `QA/screenshots/save-integrity/gov.json` (39 cases, maxDiff 0), and builds the shared Chamber comparison foundation while preserving Opening C. Root cause of the failing `tests/chamber-foundation.test.js:226` assertion was the missing `.paper:not(.press-edition)` selector in the foundation CSS contract; the test now checks the real selector and explicit Press/A-B exclusions, not a weaker match.

**Transferred lanes.** Released #287 `529e9109adaa7ffd057e1694889d9330bdd1f69c` (Chamber 01) is integrated through the theme adapter as `chamber-a` (Institutional) and `chamber-b` (Command desk), with byte-exact `chamber.css` copied as `src/chamber01.css` and no standalone pill/shortcut/storage; Designs remains the switch and preview storage stays `republic.compare09`. Released #289 `839fbfa1567f5dee7275219ed57f3c6d14489b67` (Chamber 02) is transferred with deterministic `--ca-*` → shared `--ch-*` token reconciliation, scoped `.ca-el`/`.ca-press`, as Elections D/E, Press C/D and real Poll Watch C/D. `campaign-hq.webp` stays excluded. Owner choices A/B, D/E, C/D are not inferred. Integration fix: `install.js` suppresses older `html.proto`/`proto-a`/`proto-b` `!important` shell rules while Chamber 01 is active so byte-exact Office A/B renders as designed; adapter restore re-adds only `ch-/chv-` classes. Chamber 01 CSS stays byte-exact. Opening C is reference-locked to #266 `9c2b61e0`: `opening.css` and the plate are byte-exact; `opening.js` keeps the exact #266 source plus only the reversible V4 preview dispatcher (source pin and built `previewSha256` verified in `SOURCES.json`).

**Evidence.** Browser run `docs/chamber-1215/browser.json`: 4 desktop sizes, 60 captures each (120 files, 118 required), 50 axe scans, 0 violations, 0 page/console/request errors; Opening C identical under foundation/chamber-a/chamber-b/original. Actual-pixel contrast `docs/chamber-1215/contrast.json`: 52 screens, 0 failures/errors, minimum 5.56 (Office A/B 7.0:1). Real #285 carry click recorded in `docs/chamber-1215/carry-decision.json`. Focused tests (`tests/chamber-foundation.test.js`, `chamber-follows-office.test.js`, `courts-judicial-classification.test.js`, `desktop-security-closure.test.js`, `save-gov-integrity.test.js`, `ui-action-parity.test.js`): **34 pass, 0 fail**. Screenshots reviewed for 1440 Office A/B and 1280 Elections D/E, Press C/D, Poll C/D.

**Verified ZIP.** `dist/Republic-Chamber-Foundation-1215.zip`, **31,500,938 bytes**, SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`, manifest revision `a30da0c654fb332e9a03e1e5e001f1f330068288`. Extracted to `qa-report/chamber-v5-extract`; `node tools/qa/comparison-v5/verify.cjs qa-report/chamber-v5-extract` passed with 735 hashes, 118 images, 4 presets + foundation, Opening C lock, integrated Chamber 01/02 lanes, theme reversibility, carry click and live switches OK. Hosted CI not yet awaited; no production merge or production security clearance. Details: `docs/chamber-1215/README.md`.

## Dec 15 FINAL CONSOLIDATED DESKTOP CANDIDATE (`freebuff/desktop-final-candidate-1215`, from #263 `5685250e1`)

One reviewable candidate on isolated branch `freebuff/desktop-final-candidate-1215` from released #263
`5685250e132dd8b98d6ec16c6dc2ff556f64780a`. It selectively integrates #262's corrected desktop graphics and
evidence, keeps every #263 security, campaign, regression and simulation correction, closes Claude's remaining
W1–W5 security-test gaps, and keeps the playtest kit development-only. No merge, release approval, spending,
mobile work, engine migration, approved-art replacement or PCX enablement.

**Graphics and evidence.** Six source/style files from #262's corrected delta (`src/menu.js`, `src/pollwatch.js`,
`src/scenes.js`, `src/screens.js`, `src/ui.js`, `src/ui3.css`) and its evidence/docs/attributes were integrated;
its ledger edits were not taken. Design lock **6/6 ok**, design preservation **5/5**, opt-in and resilience
evidence refreshed on work commit `80afdf30a` with **0 rejects/errors** and **22/22** evidence tests.

**Security-test gaps.** W1 durable-store sentinels and fail-closed flags (`indexedDB`, `caches`,
`navigator.storage`, cookie isolation); W2 exact single `sandbox="allow-scripts"` with no `allow-same-origin`;
W3 code-point-clipped, entity-encoded benchmark cells in `tools/dev/bench-brief.js` with new
`tests/bench-brief.test.js`; W4 function replacers so `$&` is literal; W5 the isolation flag is part of the
core decision. Five mutations are killed; the targeted security tests pass **22/22**.

**Checks.** Full tracked suite `node --test $(git ls-files 'tests/*.test.js')`: **1,731 tests, 1,721 pass, 10
skipped, 0 fail** (186.5 s, exit 0); the 10 skips are Pillow pixel-fault tests because Pillow is absent locally.
Focused regression set **164/164**; opt-in/resilience evidence **22/22**; simulation plan **8/8** with the exact
133-case profile (digest `1d37a2b1…`, six shards, 815 s model vs 1,186 s on four) and 218 files each in exactly
one of four test shards; `audit-m16` **0 errors, 0 defects, 0 overflow**; repository audit **0 high**; secret
scan **0 findings** (tracked tree and full history); package **588 entries, 14,622,432 bytes**, SHA-256
`bbb3053c74b2d0244657b69682d7af90e1aeca95a66fcd7a9610869269572b04`, **0 development entries**, **7/7**
acceptance steps (Chromium offline open and byte-identical eight-quarter save reload). Save version stays 11;
old saves 7–10 load; `assets/`, `index.html` and `src/contest.js` unchanged; PCX remains off. Playtest kit is
only `docs/playtest-kit/` (patch applies cleanly and **16/16** tests pass in an isolated worktree; 0 tracked
`QA/playtest/` files). Hosted CI not awaited or polled. Details:
`docs/dev-toolkit/desktop-final-candidate-1215.md`.

## Dec 15 DESKTOP RELEASE CLOSURE (`freebuff/desktop-release-closure-1215`, from #259 `6856d2a7`)

One candidate for the next desktop release. It integrates the hosted simulation-plan repair (`4447f299`), Work's
security correction (`8fcfdfaf`) and #260's campaign lifecycle runtime and tests (`dafb5d28`), refreshes the 133-case
timing profile from completed run `49414184399`, and keeps #261 out. No merge, spending, mobile work or engine change.

**Simulation plan.** The fixture now runs `contract()` with its own revision and proves a wrong revision and a dirty
checkout still fail. The completed 133-case run's six shard artifacts were ingested with `--plan=full`; the committed
profile covers all 133 cases exactly (digest `1d37a2b1…`, 13,947.71 s of measured work). The exact model predicts
815 s on six shards × 3 workers against 1,186 s on four; the six-shard matrix is unchanged. The hosted run itself
used the older partial weights and took 1,027 s, so the test checks the exact model against that measured wall and
its own ideal bound rather than claiming the old run used the new schedule.

**Campaign lifecycle.** The run-again prompt goes through `setRun`: a held nomination is not replaced, a post-deadline
accept is refused, a stale decline cannot sit an officeholder out, and a prompt left open past the deadline expires.
The 8 tests pass; 7 of them fail on base `6856d2a7`. PCX stays off and no election weight changed.

**Security.** Work's correction matches the loopback URL literally, asserts the exact served wrapper before the shim
runs, and clips and encodes benchmark table cells before Markdown.

**Checks.** Full suite **1,726 tests, 1,714 pass, 12 skipped, 0 fail** (273.7 s); the 10 Pillow fault tests **10/10**
and the gallery/nominee browser tests **24/24** pass separately; focused package/save/shard/integration set **36/36**;
`audit-m16` **0 errors, 0 defects, 0 overflow**; secret scan **906 files, 0 findings**, full history **0 findings**;
repository audit **0 high** (35 review items);
package **588 entries, 14,620,727 bytes**, SHA-256 `241980733401cf71ee3fee1ba313cbac7c58c184cc69809872fb83194ce00ea1`,
6/6 package acceptance steps (Chromium opens offline and reloads an identical eight-quarter save), 0 development entries. Save shape and approved artwork are unchanged. Details:
`docs/dev-toolkit/desktop-release-closure-1215.md`.

## Dec 14 CONSOLIDATED REGRESSION REPAIR (`freebuff/consolidated-regression-1214`, from #259 `6856d2a7`)

Test-infrastructure repair only. No runtime source, save shape, package input, PCX, or ChatGPT Work file changed.

**The hosted failure.** `tests/ci-simulation-plan.test.js:51` built a clean temporary Git repository and called the
production `contract()`. On a hosted runner the process inherited the outer workflow's `GITHUB_SHA`, so the
revision check compared the fixture commit with the PR commit and failed with `Checkout differs from workflow
revision`. The production check was correct; the test environment was not. The failure was reproduced locally with
`GITHUB_ACTIONS=true` and the workflow SHA before the fix.

**Repair.** The test now reads the fixture commit and tree, runs `contract()` with a scoped environment that names
that fixture revision, restores the environment in `finally`, and asserts the proof names the fixture. Negative
controls prove the same check still rejects a wrong revision and a dirty checkout. The check is not skipped,
suppressed, or made optional.

**Verification.** Focused file under hosted variables **7/7**; full suite **1,717 tests, 1,705 pass, 12 skipped, 0
fail** (198.1 s); the 10 Pillow fault tests **10/10** and gallery/nominee browser tests **24/24** pass separately;
focused package/save/shard/integration set **61/61**; integration evidence **25/25**; package **588 entries,
14,620,388 bytes**, SHA-256 `238167538b4de461c35560bb59646adb07f07eca1a4940c82ac40ff70c0a377f`, 0 development
entries, 3/3 structure steps. The package is byte-identical to #259. The 133-case inventory and six-shard schedule
are preserved. The 109-case timing profile stays partial because the only 133-case hosted run was still in progress
with no simulation artifacts; no workload was repeated. Details: `docs/dev-toolkit/consolidated-regression-1214.md`.

## Dec 14 CONSOLIDATED DESKTOP CANDIDATE (`freebuff/desktop-consolidated-1214`, from #256 `1acf8d39`)

One candidate for owner review. It combines the released #256 readiness work with #255's graphical delta; it does not
merge either, and it keeps #257 and PCX out.

**#255 applied by file.** Only the 18 non-screenshot paths of #255's true delta (`7759153bb..f23b1ea0d`) were taken:
the plate keeps the approved picture's own width (`src/scenes.js`, `src/ui3.css`), the Executive band does not paint the
same room twice, portraits follow the 4:5 source, and the Visual Studio tools, tests, fault detectors, workflow and
evidence are present. #255's `DEVELOPMENT.md` and `docs/CHECKPOINT.*` were not taken because they would revert #256.
`src/office.js`, the ladder strategies, career coverage, the runtime profile/budget, election-integrity tests, package
guards and the six-shard schedule remain exactly as #256 released them. `assets/`, `index.html`, the save shape
(`SAVE_VER` 11) and `src/contest.js` are untouched; PCX is absent.

**The 133-case inventory is explicit.** #253's four ladder strategies added 24 cases to the full simulation (109 →
133), so the committed timing profile no longer covers the plan. `tools/qa/lab/case-plan.js` is now the single case
inventory for `qa.js` and the schedule test. The runner reuses the 109 measured case weights, estimates the 24 new
cases from the cold-start family weight, records `timing:"partial"` and `timingCases:109` in the proof, and still
runs every case. `tests/ci-simulation-plan.test.js` proves the 133 cases, the partial profile, one-shard membership
and the contract in a clean temporary repository. No shard was added.

**Verification on this tree.** Full suite **1,717 tests, 1,707 pass, 10 skipped, 0 fail** (exit 0, 518.6 s); the 10
skips are the in-game fault tests, run separately with Pillow 12.3.0 and NumPy 2.2.6: **10/10**, plus **18/18**
Python detector tests. Studio tests 42/43 (one Windows symlink skip), save compatibility 12/12 including a 200-quarter
career, accessibility/editorial/runtime 40/40, `audit-m16` 0 errors/defects/overflow, twelve real Chromium captures with
0 defects and 0 page errors (`docs/dev-toolkit/consolidated-captures.json`, revision `8ac08632`). Secret scan: 895 tracked files and full history, 0 findings, 3 recorded test fixtures.
Repository audit: 0 high, 35 classified review items. Package: **588 files, 14,620,388 bytes**, SHA-256
`238167538b4de461c35560bb59646adb07f07eca1a4940c82ac40ff70c0a377f`, only `Republic/`, 0 development entries.

**Gates.** `visual-studio` runs on the PR/push; `integrated-qa` enables the full simulation and browser jobs;
`desktop-head-security` now covers the `work/desktop-next-1214` base; `alpha-endurance` now covers this branch. Hosted
CI was not awaited or polled. A person has not judged the screens as paintings; that remains #255's open item. The
full 133-case timing profile needs a complete hosted run. Details: `docs/dev-toolkit/consolidated-1214.md`.

## Dec 14 DESKTOP READINESS (`freebuff/desktop-readiness-1214`, from #250 `759eed2d`)

Selective integration of #253 plus runtime measurement. No balance weight, save shape, artwork, spending or merge change.

**Integrated from #253 (by file, not by tree).** The post-defeat campaign fix in `src/office.js` (one line), its
regression test `tests/career-coverage.test.js`, the ladder strategies in `tools/qa/play/strategies.js`, the career
instruments `tools/qa/career/{coverage,summarize}.js`, `docs/research/career-coverage-audit.md` and its raw data under
`qa/career-audit-1214/`. Re-checked here: the regression fails on the unfixed `src/office.js` (1 fail of 4) and passes
with it. #253 was based on `10baa5e5`, an earlier #250 commit, so its copy of `tests/ci-simulation-plan.test.js` would
have reverted the measured shard-count test to a hard-coded six, and its `DEVELOPMENT.md`/`docs/dev-toolkit/phase3.md`
would have restored pre-measurement text. Those files are kept from #250 as published.

**Runtime profile of actual gameplay** (`docs/dev-toolkit/runtime-profile.md`, instruments in `tools/dev/`). 240
quarters (60 years), seed 9001: in Chromium the heap stays flat (23.4 MB after a forced collection), a quarter costs
7-18 ms, every screen builds in 2-12.5 ms, and the once-per-advance autosave costs 80 ms at 50 quarters and 149 ms at
200. Nothing about play gets slower with age; what grows is the saved world, and every collection that could leak is
already trimmed (inbox 60, news 70, digest 40, obligations 80, history 60 per state, memories 100 per person). The
pool is 43% of a 60-year save and is bounded per person by design (one id for life, never deleted). Three candidate
changes were measured and rejected: a cheaper packer match chain (8% faster, 38% larger, no faster load), trimming
retired officials' records (2-7%, shortens a visible record), and removing the layout `snap()` forces (it is the cost
of keeping scroll and focus). Shipping instead: `tests/runtime-budget.test.js`, a deterministic guard on state size,
pools and every self-trimming queue at 15 years.

**Targeted mutation testing of the critical systems.** Seven new mutants in `src/contest.js` (a vote share outside
0.5-99.5%, a Democrat who never wins), `src/congress.js` (suspension on a simple majority, suspension without a
quorum, the suspension path opened to bills at 50%) and the save format (`src/pack.js` checksum, `src/sim.js` shape
check). The first run killed 5 of 7: nothing asserted that a leading Democrat wins or that a share is clamped, so
`tests/election-integrity.test.js` was added; the rerun kills 7 of 7. `node tools/dev/mutations.js --group=systems`.

## Dec 14 TOOLKIT INTEGRATION AND CI ACCELERATION (`freebuff/desktop-toolkit-integration-1214`, from #246 `137ccd6c`)

Development-only; no `src/` change, save shape, package, dependency or merge. Details: `docs/dev-toolkit/phase3.md`;
research: `docs/research/ci-shallow-checkout.md`.

**Integration.** The phase-2 work commit was cherry-picked onto the #246 head, not merged: a whole-tree merge would have
deleted #246's law-review work and its measured simulation schedule. 33 files, one conflict in the section that commit
adds to this file.

**The hosted failure is fixed without weakening it.** Run 49362840230 failed shard 1 because `actions/checkout` uses
`fetch-depth: 1` there, so `git show fcbb53a67` had no object. The 24 historical file lists are now committed in
`tools/dev/eval/provenance.json` with a digest. A full clone re-reads git and requires an exact match; a shallow
checkout verifies the record and reports that it did; a strict git request names the missing commits. A CI step
re-derives the record from 24 commit-metadata requests (no clone, no fetch). A negative control builds a two-commit
repository, clones it with `--depth 1` and proves both paths.

**CI measured from existing evidence.** On #246 the pull-request critical path was the full-simulation gate: shard jobs
12:29 / 14:14 / 14:16 / 17:25 plus 2:36 assembly. The case artifacts of that run give the real per-case durations
(109 cases, 11,524 s) and show the old profile was 27% imbalanced. A refreshed profile plus `tools/ci/plan-simulation.js`
predict 987 s for four shards and 670 s for six. Both schedules then ran here: six shards finished 1,066 s end to end
(worst shard 935 s + 131 s assembly), four shards with the same profile 1,208 s, and the original four-shard run on the
stale profile 1,181 s. Six shards is kept: 10-12% shorter, about 17% more runner minutes, measured once. The model is
optimistic at six (935 s measured against 670 s predicted) because per-case cost rises with runner load, and the plan
was balanced while the runners were not: planned work per shard was equal (~1,920 s) and measured work ranged
1,428-2,687 s.

**Contention, measured.** 24 jobs of 300 MB: fixed width 8 held about 2,726 MB at peak (2,236 ms); the scheduler at
budget 4 held 1,363 MB (3,299 ms). The cap halves memory and costs 1.48x wall time.

**Mutation and memory.** The first mutation run killed 3 of 6 mutants in the evidence module: an unguarded commit
reference, record coverage and path shape. Three tests were added; the rerun kills 6 of 6. Memory profile (forced GC):
depmap +5.2 MB / 214 ms, scope-aware +4.8 MB / 392 ms, repository index +3.8 MB / 262 ms, 500-job queue +0.6 MB, peak
RSS 125 MB. Development tools stay out of the playable archive, now asserted for the new paths and for `tools/`,
`tests/`, `docs/` and `qa-report/` entry prefixes.

## Dec 14 DEVELOPMENT TOOLKIT PHASE 2: INDEPENDENT ACCURACY, SCOPE-AWARE CALLERS, A REAL CORPUS AND ONE WORK QUEUE (`freebuff/toolkit-resource-replay-1214`, from `f26cc9467`)

Development-only; no `src/` change, save shape, package, dependency or CI policy. Details and limits:
`docs/dev-toolkit/phase2.md`; research: `docs/research/dev-toolkit-phase2.md`; raw evidence: `docs/dev-toolkit/bench-*`,
`corpus.*`.

**Briefing accuracy, measured on other authors' tasks.** The phase-1 task set was written by the author of the tool, so
it could not show a gain. The new set has 24 tasks whose text is another author's commit subject and whose expected
files are the `src/` files that commit changed; the test re-verifies every SHA. Paired result: depmap recall@4 37.5%
(before this phase 32.6%), text search 29.9%, `intel.js` 26.4%; top-1 12.5% against 16.7%, the difference being one
bookkeeping commit whose subject names no module. Query clean-up drops English process words and stems plurals/past
tense only; a symbol query keeps every term. Caller expansion now fills the lower briefing slots with the files that
call the best match, marked `— calls <file>`.

**Scope-aware callers.** `tools/dev/scope.js` builds block and function scopes, parameters (including destructuring),
`const`/`let`, hoisted `var` and `catch` bindings, and `build(root, {scoped:true})` drops a call site shadowed by a local
binding. On 12 sampled symbols the lexical map counted 1,223 call sites; 159 (13%) were local. `add` kept 25 of its 178
callers, because `beliefs.js` declares `add` locally and called it 153 times. Tree-wide cross-file references fall from
49,023 to 38,936; symbol ranking is identical; index 597 → 889 ms, +41 MB heap on a shared machine. The default map is
unchanged.

**A corpus of real gameplay failures.** Five defects that happened in this repository, each on the revision that had it,
with the revision that fixed it, a committed sequence, a stable signature and a negative control: federal statute counted
as state law (`e496023aa`, 4 → 2 steps), capped evidence weight (`e496023aa`, 4 → 2), twelve-quarter check missing
(`cf181b79b`, 1 → 0, control at another lane's fix), governor approval against a fixed anchor (`f96da5f1f^`, 3 → 3) and a
save load re-deriving the district (`9639505b0^`, 4 → 4). 5 of 5 reproduce and are clean on the control; 3 reduce. The
synthetic injection is excluded from the rate.

**One bounded queue.** `tools/qa/lab/scheduler.js` and `queue-cli.js` extend the existing resource governor for tests,
browser automation, Ollama and ComfyUI: an image job runs alone, one browser job, local model work never beside image
work, a worker budget from measured CPU/RAM/GPU state (the owner's portrait job still wins), an atomic journal after
each job, duplicate suppression by key and input hash, one recovery after an interruption and no retry after a second,
priority with queue order, deferred work when the budget stays paused, and a class cap that falls on failure and rises
on success. Measured with 24 jobs: 24 duplicate submissions executed 8, a repeated plan executed 0, a 24-job plan at
budget 4 never exceeded 4 concurrent jobs (fixed width 8 reached 8, in less wall time — this is a safety trade, not a
speed-up). No resident process, no service start, no dependency.

**Toolkit defects corrected while measuring** (each with a regression test): caller expansion that never added a file;
Windows shell argument splitting on `C:\Program Files\...`; `record` wrongly listed as a process word; paused work
dropped instead of deferred; a second interruption retried forever; priority tie-breaking overtaking an earlier job.

## Dec 14 DEVELOPMENT TOOLKIT: A REAL DEPENDENCY MAP AND A WORKING REPLAY (`freebuff/toolkit-intelligence-replay-1214`, from #243 `8172feb76`)

Development-only tools; no player-facing code, save shape, package, dependency or CI policy changed. Details and limits:
`docs/dev-toolkit/second-tranche.md`, `docs/research/dev-toolkit.md`.

**Repository intelligence.** `tools/dev/depmap.js` maps 61 source files: load order from `index.html`, definitions with
lines, call sites (a declaration is not a call), callers, cross-file references in load order, reverse-dependency
impact, duplicate names across files (27) and possible tests per symbol. `tools/dev/brief.js` turns a task into a bounded
briefing with the files to read, their callers, dependencies, tests, flags and the project rule that binds them.
Measured on the same tree (`docs/dev-toolkit/bench-intel.md`): 15 sampled symbols resolve to their declaring file at
rank 1 (100%, same as #243's locator; text search 46.7%); 8 author-written task briefs 37.5% top-1 and 56% expected-file
coverage against 37.5% / 38% for the locator. Index 412 ms, 0.14 ms per query, ~6 MB retained heap. Two ranking defects
found while measuring: locals counted as global definitions (symbol top-1 93.3% -> 100%) and single-term matches beating
files that answer more of the request (task top-1 25% -> 37.5%).

**Automatic debugging.** `tools/dev/replay.js` boots the game's own scripts from its own `index.html` in an isolated
context, one fresh context per run, and reduces a failure to a stable signature; `replay-capture.js` records revision,
Node version, source hash, boot time and stability; `materialize()` replays an older revision's sources; the minimiser
from #243 is wired to real gameplay steps. Three historical defects reproduced on the sources that had them and pass on
the control: the federal statute counted as a competing state law (`e496023aa`, 4 -> 2 steps), the evidence weight capped
at four competitors (`e496023aa`, 4 -> 2), and the twelve-quarter check promised but never made (`cf181b79b`, 1 -> 0,
control at the fix commit on another lane). A synthetic fault injection proves the crash path (`ERR:Error:...`, 4 -> 3
steps). `tests/dev-toolkit-intel.test.js` (7) and `tests/dev-toolkit-replay.test.js` (8) cover the scanner traps, the
map, deterministic replay, defect and negative control, capture stability and minimisation; all 15 fail on `8172feb76`
because the modules do not exist there.

**Not claimed.** No independent benchmark, no measurement of developer time saved, no corpus of captured failures, so
the registry's "90% replay success" and "30% less discovery time" exit criteria are not met. Minimisation is
single-deletion under the observed oracle, not globally minimal. Tree-sitter was researched, not installed: adding a
parser would be a dependency change, which the lane forbids.

## Dec 14 WHAT A LAW CAN BE CREDITED WITH, AND WHAT THE RECORD SAYS WHEN IT CANNOT (`freebuff/desktop-experience-233`, PR #237)

**The defect.** The previous cycle gave every state law the player did not carry a measured six-quarter record. In
nine natural careers 76 of 99 reviewed laws then said nothing at all: no verdict, no consequence, no press, no line
in the sponsor's dossier. The player could read "Inconclusive" and learn nothing about why, and the member who
carried the law answered for nothing.

**The investigation.** `tools/qa/lab/npc-law-why.js` replays nine careers and records, for each reviewed law, the
verdict, the evidence score and every reason the ledger gave. In 96 of 99 windows **four to nine other state laws
took effect in the same period**, and the evidence grade loses two of its three points at three or more
("4 other laws took effect in the same period"). A legislature that enacts about one law a quarter therefore made the
deduction a constant: it distinguished nothing, and the review returned before it could say anything. A second
error counted **federal** statutes as competing state laws, though a federal statute binds the comparison states too
and cancels in the comparison. `tools/qa/lab/npc-law-score.js` measured that error: it accounted for 22 laws graded
thin that were not crowded by their own state's laws.

**The change** (`src/office.js` `lgContext`/`lawLedger`/`lgConf`/`npcLawReview`, `src/help.js`; no save change, no
new randomness):

- **Federal statutes are not competing state laws.** They move both sides of the difference-in-differences, so they
  cannot explain this state's difference from the others; counting them charged every state law for a national
  policy. Only state laws enacted in the window are counted.
- **The whole window is counted.** `cx.ovn` is the full count (the record names four); `lgConf` shares credit over
  the whole window rather than the four it can name. The ledger also reports the law's share of the window's
  provisions ("this law is about 11% of the measures that took effect in that period"), because that share, not the
  count alone, is what makes one law unattributable.
- **The evidence grade is not relaxed.** Three or more competing state laws still mean thin evidence: the measured
  change belongs to the bundle and the model cannot split it. Nothing here turns a crowded window into proof.
- **A review that cannot support a consequence is written down.** `npcLawReview` now records it instead of
  returning, whether the verdict is thin (64), one unsettled signal (12), flat (9) or mixed (1): the world history
  names the law, its sponsor and the measures it cannot be separated from; the press carries one line that says
  plainly that nothing shows the law failed; the sponsor's dossier keeps a note; the diary records it. No standing
  change, no blame on the issue, and **no judgement of the player's recorded vote**: "no verdict" is a fact about
  the record, not a claim about the law.
- **The note is information, not a favour:** it carries weight 0, so it cannot move a relationship.

**Measured** (nine natural careers: legislator, cautious, statesman x seeds 3, 8, 12 x 40 quarters; identical
seeds, base `e496023aa` against the candidate; `qa-report/npc-6q-base.txt`, `npc-6q-candidate.txt`). The verdict is
read from the **six-quarter** entry the review actually read; the older audit read the twelve-quarter entry, which
is a different reading, and that is corrected here.

| | base `e496023aa` | candidate |
|---|---|---|
| reviewed laws | 99 | 99 |
| working / backfiring / mixed | 1 / 1 / 0 | 6 / 7 / 1 |
| one signal / no visible effect / inconclusive | 12 / 9 / 76 | 12 / 9 / 64 |
| reviews without a consequence that leave a durable record | 0 | 86 (84 history entries, 82 sponsor notes) |
| sponsors moved / judgements of the player's vote | 2 / 0 | 15 / 6 |
| follow-up stories / history entries | 1 / 66 | 6 / 82 |
| letters naming a law | 21 of 31 | 25 of 33 |

The two runs diverge after the first inconclusive record (104 against 105 laws, 31 against 33 letters) because a
record changes what colleagues and voters do; every figure above is counted inside its own run.

**Tests.** `tests/office-law-evidence.test.js` (6): a federal law is not counted as a competing state law; the
whole window is counted and named; an inconclusive review writes the record with no standing change, no blame and no
judgement of the vote; a flat review says "no measure moved" without blame; a first signal with no usable evidence is
named as a first signal and moves nothing; the path draws no random numbers. Five of the six fail on `e496023aa` (the
sixth is the seed guard, which must pass everywhere). `tests/lawreact.test.js`
still passes its placebo: an inert law is rarely decisive.

**What is still not possible.** A measured bundle cannot be split between the laws that made it up, and the audit
shows why the honest answer is often "no verdict": the median reviewed law holds 11% of its window's provisions. The
next improvement is a design change, not a threshold: a comparison that varies one law against the others across
quarters, or a per-provision measure where the model can identify it.

## Dec 14 LAWS THE PLAYER DID NOT CARRY (`freebuff/desktop-experience-233`, PR #237)

**The defect.** The game measured the player's own laws at 2, 6 and 12 quarters, and made interest groups, voters,
colleagues and constituents react to the result. Every other law the same chamber passed became a real law with
real effects and no record at all: no measured outcome, no reaction from residents or groups, no cost or credit
for the member who carried it, no follow-up in the press, and no change in what the state was arguing about. In
ordinary play most laws that changed the state belonged to somebody else and left no trace a player could see.

**The change** (`src/congress.js` `lawOf`, `src/office.js` `npcLawReview`/`conLaw`/`conLawQ`, `src/almanac.js`
`lgFollow`, `src/ui.js` `npcLawsH`; save version stays 11 — `G.nlaws` is an optional list, and an older save simply
starts collecting it):

- **One record, one method.** A state law the player did not sponsor is recorded with the same fields as the
  player's own (`G.nlaws`): what it was for, the starting economy, the industry snapshot, reserves, the five income
  fifths, the state's pre-enactment trend and the placebo snapshot. `npcLawReview` runs the existing `lawLedger` at
  2, 6 and 12 quarters, so the verdict uses the same difference-in-differences against the other states, the same
  `±` normal-swing band and the same evidence grade. Federal laws stay out: a nationwide change moves the
  comparison states too.
- **The sponsor answers.** A clear verdict moves the carrying member's standing by 2.5 × the evidence weight (down
  for a failure, up for a success) and is written to their career timeline and to the world history with their name,
  so their dossier explains it. One signal with nothing contradicting it moves them at 1.1 and is described as an
  early sign. Anything else leaves the record inconclusive.
- **The player's own vote is judged.** If the player's recorded vote on the bill was Yea, the measured result
  enters their public record (`pub`, weighted by evidence), interest groups judge the law as they judge the
  player's own, and the diary names the vote. A Nay on a law that failed works in the player's favor; not voting
  carries nothing. No flat bonus, no new currency.
- **The issue stays alive.** A clear failure raises that issue's salience (`G.sal`), which the vote model already
  reads as public pressure, which shapes which concerns future letters raise, and which weighs new constituency
  mail — so a law passed by somebody else changes what the player is asked about for several quarters.
- **Constituents answer it.** `conLaw` now looks at the player's own laws and at the laws the legislature passed;
  `conLawQ` writes the resident's words for a law the player did not carry (a working law thanked, a failing law
  named with "Whoever wrote it should answer for it"), and, when there is no verdict, states what the resident can
  see and says plainly that nobody can tell whether the two are connected. The three no-verdict phrasings rotate by
  the number of earlier letters about that law, so a career never repeats one paragraph. A failing law still offers
  *Pledge to amend the …*, which opens the drafting desk on that law (`lgFollow` searches both records).
- **The screen shows it.** The Laws tab lists the latest four under *Laws the legislature passed without you*, with
  the same checkpoints (2Q/6Q/12Q), the same measured figures and the same "adjusted comparisons, not proof" note.
- **Seed preservation:** the record, the review and all wording draw nothing from the seeded stream. Existing saves
  and seeds replay exactly as before.

**Research:** `docs/research/npc-sponsored-laws.md` (PSRM 2023 on constituents and effectiveness; JEPOP 2024 on
productivity and accountability; Journal of Politics 2022 on effectiveness and primaries; APSR 2025 state
legislative effectiveness scores; PLOS One 2020 on majority-party blame; PNAS 2023 on voters rewarding
grandstanding). The rules follow the research: opinion moves only where a measured result and moderate evidence
exist, blame attaches to the sponsor, and nothing is credited to a law the comparison cannot isolate.

**Evidence, measured on real play** (9 careers: legislator, cautious and statesman strategies × seeds 3/8/12 × 40
quarters; `tools/qa/lab/npc-law-audit.js` and `tools/qa/lab/constituent-audit.js`, no state edited):

| | NPC state laws recorded | reviewed at 6 quarters | letters about some law (of 31) | letters about a law the player did not carry | errors |
|---|---|---|---|---|---|
| before (`a53a468c3`) | 0 | 0 | 8 (26%) | 0 | 0 |
| after | 104 | 99 | **22 (71%)** | **21** | 0 |

The 99 reviews produced 1 backfiring law, 0 working, 0 mixed and 80 inconclusive: in these careers ten laws or more
were in force in the same window, the ledger's evidence model counts each as a possible cause, and the record says
so instead of inventing one. 40 records carry a recorded player vote, 2 sponsors' timelines moved, 1 follow-up
story was printed and 66 history entries were written; 0 errors in both audits. A sample from the run: *"The
Minimum Wage Act was supposed to fix welfare, and it did not: unemployment rose 0.4 points more than the national
trend. Whoever wrote it should answer for it. I voted for you. What is the plan?"*

**Browser:** `node tools/qa/qa-npc-laws.js` — the Laws screen shows the new section and the measured card
(`qa-report/npc-laws/laws-screen.png`), the letter names the law, *Pledge to amend the Fair Wages Act* opens the
drafting desk with *Amend the Fair Wages Act:* written (`npc-letter.png`, `npc-draft.png`), 0 page errors.

**Regression:** `tests/office-npc-laws.test.js` (8 tests) fails 8/8 on `a53a468c3` and passes here: the record of
a carried law, the player's own bill excluded, the verdict moving the sponsor and the timeline, a Yea and a Nay
judged by the result, a resident naming a law the player did not carry, the no-verdict wording making no causal
claim, the pledge opening the desk, and the no-random-number guarantee.

**Known limits (not hidden, not fixed here):** most six-quarter verdicts are inconclusive in busy legislatures, so
the sponsor consequence fires rarely; federal laws are not measured this way; district-level figures are not used;
and no human-length session was played.

## Dec 14 CONSTITUENTS ANSWER THE RECORD (`freebuff/desktop-experience-233`, PR #237)

**The defect.** The law ledger measured what each enacted law did at 2, 6 and 12 quarters, and interest groups and
voters reacted to it. Constituent letters did not: `genCon` read only the current economy, so a resident never
mentioned the law the player had passed. A law judged to be failing produced no reaction from the people it was
meant to help, and the only follow-up on the Laws screen was a button. The legislative and constituency systems
were disconnected in the place where a player would most expect to feel the connection.

**The change** (`src/office.js`, `src/help.js`, no save-shape change; `lawId` on an inbox item is optional):

- `conLaw(c)` finds the player's enacted law on the resident's concern with a six-quarter ledger verdict;
  `conLawQ(c,L)` writes the resident's words from that verdict: a working law is thanked ("The … was meant to
  help … housing costs eased 0.6 points"), a failing law is named as a failure ("Instead housing costs climbed
  0.4 points"), and an early, mixed or thin verdict produces "cannot tell yet" with no causal claim.
- A failing law changes the pledge to *Pledge to amend the law*. Taking it records a six-quarter promise and opens
  the drafting desk with `Amend the <law>:` written; the player still analyzes and files it like any other bill
  (`lgFollow`). The Desk, the promise ledger and the drafting desk are the game's existing ones.
- A resident whose concern has a judged law is more likely to be the next to write (a weight in the existing
  weighted draw). The draw itself is unchanged.
- **Seed preservation:** the new functions read `G.snap` and `lgStory` and choose words with `hn`; they draw no
  random numbers. Existing seeds and saves play out exactly as before, and loading never re-words a letter.

**Research:** `docs/research/constituency-response.md` (Grimmer/Westwood/Messing APSR 2012 on credit claiming;
Journal of Politics 2022 on contextual benchmarks; POPVOX 2026 and ACUS 2024 on casework; Judge-Lord AJPS 2026;
PNAS 2024 on the limits of economic voting).

**Evidence, measured on real play** (`node tools/qa/lab/constituent-audit.js`, 9 careers: legislator, cautious and
statesman strategies × seeds 3/8/12 × 40 quarters, no state edited):

| | letters | distinct paragraphs | consecutive repeats | about a law | answered | errors |
|---|---|---|---|---|---|---|
| before (6 careers) | 22 | 22 | 0 | 0 | 19 | 0 |
| after (9 careers) | 31 | 31 | 0 | **8 (26%)** | 28 | 0 |

The eight law letters name a real enacted law ("The Housing Supply Act passed, but I cannot tell yet whether it
reached Cedarford"), so the connection now appears in ordinary play, not only in a fixture.

**Regression:** `tests/office-record-letters.test.js` (5 tests) fails 5/5 on `fd7bdd486` and passes here. It covers
a working law, a failing law and its amendment option, the pledge opening the drafting desk, the no-verdict case,
and the no-random-number guarantee.

**Browser:** `node tools/qa/qa-record-letter.js` (controlled scenario, labelled) renders the letter and presses its
own button: the desk shows "Pledge to amend the Tenant Relief Act", and the press lands on the Drafting desk with
"Tenant Relief Act Amendments" and `Amend the Tenant Relief Act:` in the text area, inbox item `done`, 0 page
errors. Captures in `qa-report/record-letter/`.

**Gates on this tree:** `npm test` **1572/1572 pass, 0 fail, 0 skipped** (was 1566); `node tools/audit-m16.js`
errors none, defects none, overflow none (a first run hit a transient Playwright font timeout); desktop acceptance
`128/128` at 1920×1080 and 2560×1440; secret scan 775 tracked files, 0 findings; repository audit 0 high; installed
dependency inventory writes `qa-report/dependencies/installed.json`.

**Open:** the letter uses state aggregates; district-level figures would need per-district measures. Only laws the
player sponsored have ledger snapshots, so an NPC law still produces no letter. No new mechanics were added.

## Dec 14 CHECKPOINT PUBLICATION RECOVERED (`freebuff/desktop-experience-233`)

The lane had published all seven revisions and left a clean worktree, yet the checkpoint history ended at another
lane's row and neither ledger carried an entry: recovery started from `f6b75f5c3` with nothing to resume from.
Cause, in order: `--claim` was refused because the clone was shallow; the refusal was written down as a finding
and the retry after `git fetch --unshallow` never happened; the lane then published with a plain `git push`,
which the protocol cannot see and which creates no claim, receipt or row. The local branch name also differed
from the PR branch, so `--push` would have created a second remote branch instead of updating the PR.

Corrected: `--status` now names this branch's own checkpoint and counts the commits that row does not cover
(`tools/checkpoint.js`), with a fixture test for all three states — recorded, unrecorded, no row for the branch
(`tests/checkpoint.test.js`). The worktree is on the published branch name; claim, verify, checkpoint and release
run against it. The case and the four rules that follow from it are written down in `docs/branch-owner.md`.

**Gates on `f6b75f5c3`, re-run here.** Full suite **1,566/1,566**, 0 fail, 0 skipped. No game code changed by
the recovery, so the measured gates of `c4b821938` stand (six careers `accepted:true` CA 4/4/4, OH 1/1/1;
desktop 128/128; `audit-m16` 0/0/0; 200-quarter endurance; package **PASS 8/8**, `sha256 c2eb0382…`; recovery
old → new package). Published revision and evidence: PR #237, `docs/desktop-consolidation-234/`.

## Dec 13 DESKTOP CONSOLIDATION AND PLAYTEST READINESS (`freebuff/desktop-consolidation-234`)

Continues #237 at `d3eab075`. Source revision `1c311c5bb`; pinned evidence re-measured at `310625249`.
#234's accepted corrections are integrated from source, not from its regenerated captures: a metadata-only
quota failure keeps the committed save and drops the stale label, a quota refusal keeps the pending import
with an alert, dialogs inert the page and keep focus through the last election report, the winner is a
labelled landmark, and slot labels read the loaded game's office. #235's single-writer checkpoint guard was
evaluated: it correctly refused this shallow workspace ("Ownership requires full branch history"),
so the claim → verify → checkpoint → release sequence ran in its disposable full-history fixtures
(12/12). `git fetch --unshallow` is the prerequisite. It is cooperative and changes no permission.

The 37 story expiries now name the file and the world's own default result instead of "You let it pass",
and a file closed by events states its outcome. The investigation also found that a closed decision
left the desk and its outcome was never rendered again: the Office **Recently** panel now shows the
latest closed decisions with the real result, read at 1440px in Chromium. The 25×
`<state>: <bill title>` headline repeat is gone: state law signings rotate four forms by lawbook id,
and plant milestones rotate three. Eight careers over 336 quarters keep 0 errors and 0 unstated
expires. Annual reviews and distinct retirements remain by design.

**Gates at `c4b821938`.** Full suite **1,566/1,566**; six-career interface `accepted:true` (CA 4/4/4, OH
1/1/1); desktop **128/128** at 1920×1080 and 2560×1440; `audit-m16` 0 errors, 0 defects, 0 overflow;
200-quarter endurance pass; offline package **PASS 8/8** with a Chromium restart; save recovery from
the old package to the new one pass (upgrade, restart, damaged import, quota, broadcast focus);
exact-blob evidence 32/32. Playable ZIP: 588 files, 14,613,890 bytes,
`sha256 c2eb0382f263ffc1a1f5801f5d04e66968c4b01a5034edde6338d28f7545acab`. `Play Republic.cmd` builds
and opens the spoiler-free package. `ELX` stays 0; #236 was not integrated. Evidence:
`docs/desktop-consolidation-234/`.

## Dec 13 INDEPENDENT #230 REVIEW, NEBRASKA BUDGET FIX AND 200-QUARTER ENDURANCE (`freebuff/desktop-integration-230`)

ChatGPT Work's #230 (`18ef015d`, based on `e6448746`) was reviewed on the latest #229 successor `cdfa8183`.
Every correction was reproduced before acceptance: Nebraska confirms in its 49-member legislature; a tied chamber
keeps its organized leadership's party on the consensus nominee; 14 malformed optional obligation ledgers cannot
replace a career; the four-signature cap and the sponsor/supporter wording hold; accessible names match visible
labels; manual slot 1 restores exactly; fractional hiring charges are exact; ZIP names, browser selection and
LF/CRLF builds are guarded. Ten independent tests are in `tests/desktop-audit-integration.test.js`.

**Why #230's hosted run was red.** Shard 3 failed because the branch changed `src/sim.js` without regenerating
the hash-pinned `QA/screenshots/save-integrity/gov.json`. The evidence was regenerated on the integrated tree
(`rejects: []`, `maxDiff: 0`); nothing in the guard was loosened.

**New defect found and fixed.** A second Nebraska defect sat next to the first: `bTally()` still voted the
state budget in `[lowerOf, upperOf]`, and Nebraska's `SS` has 0 members, so every Nebraska budget failed or
shut down. `bTally()` now votes in `chs()`, which is Nebraska's one chamber, both chambers elsewhere, and both
federal chambers. The Nebraska confirmation and budget paths are both covered.

**200 quarters.** `tests/career-endurance-200.test.js` plays a real 50-year career and holds live bills,
finished bills, the archive, news, the people pool, save size and a byte-identical reload to explicit bounds.
`tools/career-bench.js` now records stored size and pool at every horizon and can measure that reload. Measured:
tick p50 37.3 → 23.7 → 17.7 ms at q20/q100/q200 (no late-game slowdown); `procTick` 31.5% of tick, elections
38 ms each, `worldTick` 14%, `sxTick` 8.9%; save text 2.2 → 5.9 MB and pool 303 → 2,824 people, all capped by
the new gate. Splits and limits are in `docs/desktop-audit-230/`.

**Gates on `b569785e`.** Full suite **1526/1526** pass, 0 fail, 0 skipped; six mandatory careers
**`accepted:true`** (CA 4/4/4, OH 1/1/1); desktop acceptance 64/64 at 1920x1080; `audit-m16` 0 defects and 0
overflow; package acceptance PASS 6/6 with an offline Chromium restart (1,451,192 characters identical). The
playable ZIP is 588 files, 14,607,768 bytes, `sha256 7d4ee6f4bb2a1f7dd109d4ed1527e10255431769825b021a342af81376f04c4f`.
`SAVE_VER` stays 11; no asset, portrait or artwork file changed; #231's gameplay changes were not integrated.
Evidence: `docs/desktop-audit-230/`.

## Dec 13 DESKTOP SUCCESSOR: #228 obligations accepted, Courts defect corrected (`freebuff/desktop-successor-228`)

Claude's recovery candidate #228 (`be99989c`) was replayed independently on #227 (`d3a74d64`). Its co-sponsorship
ledger (`G.ob`: `world.js`, `office.js`, `alliance.js`, optional saved field, `SAVE_VER` unchanged) is accepted; the
rest of #228 was based on the older `37c3186b` and would have reverted the desktop records and two QA-instrument
corrections, so only those source/test/research files were applied.

**The Courts failures were three, not two, and only one was a defect.** The trial ruling hard-coded "measure upheld"
when the judge struck the measure (wrong assumption); the unanswered orphan's 7/9 bench was two retirements in the
final quarter; the answered orphan's next-quarter shortfall was a rejected nominee (`f=1`). Stepping further found
the real defect: an NPC chief always named their own party's closest nominee, so a divided Senate could leave two
seats empty for years (`q=208` to `q=224`, five rejections). After two rejections the third nominee is now a
consensus pick from the confirming chamber's majority and the NPC chooses by actual confirmation outlook; first and
second attempts are unchanged, which keeps the six-career contract (`accepted:true`, CA 4/4/4, OH 1/1/1) and the
career-progression distribution intact. Orphan seats fill inside six quarters.

**Polish and tooling.** All eight low GUI notes are fixed (11 px labels on Stories/Courts/Justice/Office, menu chapters
and election night; 32 px age slider) and the sweep now reports 0 findings. The advisor prompt is compact again
(1,864 → 1,764 characters) after the changed world exposed more live items. The profile now warns on packed storage
(424 Ki/100 q against 1,200) instead of reconstructed JSON; retained history is 3,268 KB/100 q by design. Added
`tools/checkpoint.js` + `docs/CHECKPOINT.md`/`CHECKPOINT.json` + tests: durable notes with branch/HEAD/dirty state,
`--all --push`, read-only `--recover`, and refusal of blank or detached checkpoints. The rebuilt spoiler-free ZIP is
588 files, 14,606,329 bytes, `sha256 139f7e7b980b…`; package acceptance passes 9/9, including offline Edge/Chromium
restart with 1,451,192 saved characters identical, and the archive is copied to `dist/Republic-successor-228.zip`.
Evidence: `docs/desktop-successor-228/`.

## Dec 13 DESKTOP INTEGRATION CLOSURE: one verified candidate and one playable ZIP (`freebuff/desktop-integration-candidate`)

Frozen #223 (`b01b24f7`) plus accepted measurement-only #225 (`37c3186b`, code `5d00ff17`) now sit on one isolated
candidate. The application tree is byte-identical to `5d00ff17`; only two stale QA instruments changed. `SAVE_VER`
stays 11, and the rebuilt ZIP is byte-identical to the frozen one: 588 files, 14,603,972 bytes,
`sha256 7c35d3d681abbc8231b08fa25b4edd2a0a3fb743fe2967d6163fe9cfa0ba7e52`. Package acceptance passed 10/10,
including OS extraction and offline Edge/Chromium restart with 1,449,937 saved characters identical.

**Gates on the candidate.** Full suite 1480/1480, 0 fail, 0 skipped; six mandatory careers `accepted:true` (CA
4/4/4, OH 1/1/1); desktop acceptance 252/252 across 1280, 1440, 1920 and 2560; keyboard/dialog accessibility 10/10;
interface-design 75 checks with no page errors; `audit-m16` 0 defects and 0 overflow; long-career 9/9; 120-quarter
browser profile with 14.6 ms worst render, 27 ms save, 33-57 ms cold load and 0 long tasks; 120-quarter strategist
reload exact. The GUI sweep found eight low-severity typography/touch notes and no high or medium defect; they are
listed, not hidden.

**Instrument defects corrected, not waived.** `playtest-a11y.js` still expected the pre-gallery wizard, and
`interface-design.js` measured only the scroll column's 16 px padding while ignoring the view's 118 px, producing a
false command-bar clearance failure against a 71.5 px bar. Both instruments were fixed and rerun; no CSS or game
logic was changed to obtain a pass. Evidence: `docs/desktop-integration-225/`. Superseded queue entries (#207,
#217, #219, #220, #221) are retired with pointers; #223, #225 and the candidate retain the evidence chain.

## Dec 13 POLITICAL INTELLIGENCE #221: measurement accepted, gameplay held back (`freebuff/political-intelligence-223`)

#221's minority-party candidate (`creditCost`, `agendaBar` in `src/congress.js`) was reviewed against frozen #223 at
`b01b24f7`. Its two measurement commits are integrated here: the political-intelligence baseline note and
`tools/qa/political/benchmark.js`. The gameplay delta is **not** integrated.

**Blocker.** On #223 plus all three #221 commits, the six mandatory careers fail. CA seed 12 modes 0-2 still reach the
legislative slice with four agreements each; OH seed 8 modes 0-2 are all `political-defeat`, stalled in the Education
Committee for two years. The hardened gate correctly returns `accepted: false`; no acceptance rule was relaxed. The
political-intelligence strategist career on OH D seed 8 enacts one law against a required two (seven as R), and the
failure is not caused by the review's cache fix (it enacts zero with the fix).

**Additional defects found.** `creditCost` caches popularity by `bill.id + chamber`; every hypothetical bill in
`intel.SCAN()` and the drafting desk has `id: -1`, so they share one `-1SH` slot, and the module cache survives
`newGame` because the quarter restarts. A smaller NPC reproduction shows the federal majority rate 26.1% to 18.2%
while the state majority is unchanged (24.7% to 25.5%), consistent with a real federal-specific restriction from the
0.125 majority agenda bar. The PR's two D-to-R fixture changes are disclosed; a third D case fails undisclosed.

**Review evidence.** `docs/political-intelligence-223/` (career gate output, focused tests, cache probe, NPC before/after
JSON, exact revisions). No `src/`, `assets/` or `index.html` change; `SAVE_VER` stays 11, so saves, graphics and the
six-career contract are unchanged. A revised #221 needs the cache fix, the missing test, and a defensible federal
majority bar.

## Dec 13 DESKTOP CONSOLIDATION: verified political acceptance and native packaging on #216 (`freebuff/desktop-consolidation-220`)

#219 and #220 each built on accepted #216, but no revision had ever run both. This branch is that revision: the
political acceptance hardening verified through #217/#219, plus #220's distribution work at `c6e6ae5d`. `src/`,
`assets/` and `index.html` are byte-identical to `44290682`; `SAVE_VER` stays 11. The four commits keep their
original authorship so each reviewer's part stays attributable.

**Composition.** The two deltas touch disjoint files, so the stack applied without conflict and every carried file is
byte-identical to its origin. `tools/qa/gui/career-contract.js` is still the #216 gate blob `49ee215f`. #219's one-line
change to `tests/career-gate.test.js` re-points the legacy suite at the frozen contract rather than relaxing it; the
hardened gate calls `contract.judge` and `contract.accept` on top of `measure()`, so both requirements stand.

**Verified on the consolidation head (Windows, Node 26, Chromium 159, Edge 159).** Focused political suite 80/80;
damaged-evidence controls 81/81 rejected byte-identical to the published set (35 false successes and 13 false defeats
eliminated); six mandatory careers `accepted: true`, all `legislative-slice-reached` (CA 4/4/4 agreements, OH 1/1/1),
and the hardened gate accepts those same six rows; #220's gates 7/7 including the new vacancy controls and the
PATH-free ZIP test; full suite 1480/1480 with 0 failures and 0 skipped.

**Distribution.** `tools/package.js` builds a real ZIP32 without `tar.exe` or `zip` (588 files, sha256 `7c35d3d6…`,
identical on rebuild). `package-acceptance --build --os-extract --browsers=msedge,chromium` passes 10/10: structural
check, OS extraction byte-identical, both browsers open the build offline with no errors, and a full browser restart
reloads the same quarter with 1,449,937 saved characters identical.

**Graphics.** No rendering input changed and `gameplay-art-preview.js` exits 0 on both trees with 50/50 structural
records identical. 118 of 136 PNGs are byte-identical; two runs of unmodified #216 already differ in 20 of the same
files, so the capture set is not byte-stable here and pixel equality is not claimed.

**Limitation.** The preregistered holdout names base `53d2620b`, so its `git diff --exit-code` guard refuses to run on
#216 gameplay; the registration was not edited and no substitute cohort was invented. Evidence:
`docs/desktop-consolidation-220/`.

## Dec 12 EXECUTIVE REVIEW CORRECTIONS: the fold is measured inside the dock (`freebuff/executive-combined-polish`)

Claude's independent review of #196 (`ddc9e013`) confirmed three defects, and one of them was in our own evidence.

**F-2, the instrument.** `executive-parity.js` anchored every rectangle at the top of `main.view` (94px below the
scroller's top, where the sticky ribbon ends) but took the fold as `main.clientHeight` from the scroller's top. Every
"in the fold" figure was therefore overstated by the ribbon: at 1440 the desk really had one option row above the
dock, not two, and the second memo's buttons straddled it. The fold is now the dock's own edge minus the ribbon, in
the same coordinates as the rectangles; the measure uses layout pixels (the shell scales itself at 2560×1440, which
had reported a 34em document as 99 characters). A comparison invariant re-derives the fold from the dock and ribbon
at every view, and `tests/executive-polish.test.js` fails if they disagree.

**F-1, authority visibility.** An emergency in force (`G.ex.em`) was drawn after section 08 — y≈2,700 of a 2,825px
board — and named nowhere at the top. It is now a strip directly under the masthead: the kind, the quarter it runs
to, what it changes about the pen, a link to the orders it governs, its `id` as the anchor, and a row in "On the
record". The separate declaration panel duplicated the same sentence and cost 100px, so it was merged into the strip.

**F-3, 1280×720.** The Governor's first option row sat half under the dock (628–664 against a dock at 649). A
`@media(max-height:800px)` composition (72px plate, tighter strip and memorandum) clears it at 1280 as well as at
1440, 1920 and 2560.

Re-measured with the corrected instrument at four desktop sizes, for President, Governor, observer and a President
with an emergency in force: **343/343 goals**. First option 664→414 (President 1280) 644→472 (1440) 557→413 (1920)
746→553 (2560); Governor 662→444, 642→478, 685→419, 917→561. First option fully above the dock in all eight office
views, and the candidate's own 1280 views did not clear it. Matters named above the dock 1→2 at 1280/1440 and 2→3 at
1920/2560. Column 17–27% shorter. Emergency strip above the dock at every size, the declaration before section 01.
All 16 view captures changed. One trade-off is stated rather than hidden: the candidate packed four Governor option
rows at 1920 by squeezing memo bodies to 151px; the corrected page fits two readable ones.

Evidence, the corrected table and the list of what the first pass overstated: `QA/screenshots/art-executive-polish/report.md`.
Preview gates re-run on these files (`integration-optin.js` rejects `[]`, `optin-resilience.js` rejects `[]`), 35/35
executive tests. Not merged; the setting still defaults off.

## Dec 12 EXECUTIVE COMBINED POLISH: the desk reaches its first decision (`freebuff/executive-combined-polish`)

The accepted L2 preview (`b52bbe90`, PR #192) was measured before it was changed, and the measurement is the brief:
the first decision's options sat **644px** down the column at 1440 (557 at 1920) because a 134px banner was followed by
a second title block repeating the office line; only **one** option row was above the fold in either office at 1440;
each section printed a kicker above its title and "The pen" labelled two different instruments; the Governor's memo
body was **151px** wide at 1920 (23 estimated characters) because the two-column memo stack kept the 232px
consequence column; two signature sheets sat stacked with a pool of blank paper under them; the observer's dossier was
a flat slate. The column was 5,461–5,569px tall.

The polish is compositional, not a reskin: one masthead (the painted room carries the paper's name, holder, office and
date, then a single ruled strip with the office line and five instruments); section heads are a number on the rule and
the section's own name; the Governor's document is the President's width (1240px) with a document measure (34em,
72–74 estimated characters) and a state letterhead; the pen is a two-up spread from 1500px; the cabinet is two-up from
1300px with its measurements under each name; paper grain, lamp glow, brass paper rules and an observer band supply
the atmosphere without new assets. No option, count or recommendation was invented.

Measured on one harness for both sides (`tools/qa/art-director/executive-parity.js`, baseline in a worktree with
`EX_TREE` + `EX_BASELINE=1`), judged by `executive-polish.js`: **108/108 goals**. First option 644→472 (−26.7%) and
557→413 (−25.9%) for the President, 642→478 (−25.5%) and 685→419 (−38.8%) for the Governor; option rows above the
fold 1→2 at 1440 in both offices; matters named above the fold up by one at three of four views; column 19–26%
shorter; measure 72–74 characters, both documents 1220px at 1920; 0 repeated section names or labels; 0 low-contrast
nodes, 0 overflow, 0 unnamed controls, 0 missing handlers; buttons = the model's options. All 6 view captures changed.
`tests/executive-polish.test.js` (11 tests) includes a negative control that must fail when the evidence is compared
with itself.

The preview's own gates were re-run on the polished files: `integration-optin.js` rejects `[]` (default off, switch
persists, all three roles, handlers act, focus/scroll restored, save round-trips byte-identically, fallback immediate)
and `optin-resilience.js` rejects `[]` (5/5 injected failures restored, 27/27 matrix, 0 contrast failures, keyboard,
signed and vetoed legislation, saves identical). 33/33 tests across the three executive test files. Evidence, captures
and the full list of goals: `QA/screenshots/art-executive-polish/report.md`, `polish.md`, `evidence*.json`.

Open: independent acceptance of the polish is Freebuff 2's; the setting still defaults off; the comparison uses one
seed and state per role (the resilience matrix covers the interaction gates).

## Dec 10 GOVERNOR SAVE INTEGRITY: loading never rewrites the constituency (`freebuff/governor-save-integrity`, BL-047)

The Executive resilience run found a governor save whose district name, district lean and archetype all changed when it
was loaded. It was not the preview: the same rewrite happened with the preview off. It is now fixed and measured.

**Symptom.** `newGame` → `G.off=1;setExec('gov',G.me)` (the QA fixture path, which skips `syncSeat`) → `tick(3)` →
`saveText()` → `loadText()`: 24–30 stored fields changed. `G.me.dst` went from "Maple Heights" (a State House ward) to
"all of Ohio"; `G.me.dl` from -0.67 to the state's -8; `G.me.ar` from `inner` to `outer`; the district gained `sw:1` and
`lv:1`. With the game's own path (`G.off=1;syncSeat();setExec`) the round trip changed nothing, which is why the defect
only surfaced in the fixture.

**Root cause.** `loadText` calls `refreshDist(1)`, whose `keep` guard only recognised a stored district whose `lv`
matched the held office (`G.off==0 ? !me.dst.lv : me.dst.lv==G.off`). A governor save whose record had no level — any
save written where the office changed outside `syncSeat`/`refreshDist`, an older save, a tool — failed the guard and was
fully re-derived *during the load*. Two consequences, the second much worse than the first:

- the player's political identity was rewritten without an action: `me.dl` and `me.ar` feed `recruitSeat`, `raceSeat`
  sorting, `buildContest('seat').dl` and which State House seat a returning governor takes (measured: index 26 vs 46 in
the same save), and the constituency panel changed from a district to the state;
- the rebuilt record carries `sw` (statewide), and `driftDist()` skips statewide records — so the live game drew one
  random number for the player each election and the reloaded game did not. Every later draw was shifted: after 20
  quarters the two games differed in 400+ fields, including state economies, enacted laws (20 vs 17 in TX) and news.

**Correction.** (a) `refreshDist(keep)` keeps whatever district the save holds (`if(keep&&me.dst)return;`) and builds one
only when the save has none, so loading is a faithful read again. (b) `setExec` refreshes the constituency when it
installs the player into an office `G.off` already names, so the fixture path and any future caller store a consistent
record and never read a district panel as governor. (c) a new `distSync()` runs at the top of `tick`, before anything is
simulated and before any random number is drawn, and reconciles a stored district whose level does not match the held
office — in the live game and in the reloaded one at the same moment, so a legacy save is repaired without forking.

The one test whose premise was the defect (M12 "loading a stale congressional save repairs the constituency") now
asserts the stronger contract: the load changes no stored field, and the next quarter derives the district.

**Evidence** (`node tools/qa/save/gov-integrity.js`, exit 0, `rejects []`, `maxDiff 0`; evidence in
`QA/screenshots/save-integrity/gov.json` and `governor-office.png`):

- promotion matrix, OH/TX/NE/CA/PA × 2 paths: every governor save stores `lv:1`/`sw:1` and loads to 0 differing fields,
  random-generator state included;
- the defect's own save (a governor with an "Old Ward" district): loads byte-identically, is reconciled to `lv:1` by the
  next quarter in both games, and twelve quarters later the live and reloaded careers are identical — same news, same
  laws;
- 18 five-cycle matrices (six office levels × OH/D, TX/R, NE/D): 90 save/load cycles, no stored field changes, the
  constituency of every office level preserved;
- three governorships saved at quarter 9, 25 and 33 and replayed 12 quarters: identical state, news, laws and approval
  arithmetic;
- an older save with no district at all still loads, derives one, invents no people and spends no random numbers;
- the real page: load round-trips exactly, a stale district is preserved, repaired by the next quarter, the save then
  round-trips, and the Office screen reads "Your constituency: all of Ohio", with no page errors.

Negative control: the same runner on a8cf33f5 (before the change) reports the rewrite, the missing statewide
constituency and the forked careers, so the checks can fail. `tests/save-gov-integrity.test.js` (10 tests) re-reads the
evidence against the exact blobs it names and re-checks the invariant in process. A save written by the pre-fix build
itself (`node tools/qa/save/old-save.js a8cf33f5`, a throwaway worktree of that revision) also loads here with 0 bytes
changed and replays twelve quarters identically, both with the game's promotion path and with the setExec-only path that
stored the defective district.

Limitations: PR #190 is untouched (its runner's governor fixture promotes without `syncSeat`; it produced a consistent
save before and after this change, and its paired-control line will report `true` when that evidence is next
regenerated). No merge, no default activation, no spending.
## Dec 10 EXECUTIVE OPT-IN RESILIENCE: failure recovery, a seed/state/role matrix and real law (`freebuff/u1-u2-152`)

The opt-in Executive desk is now proven against the ways it can fail, not just against the fixture it was built on.
Nothing is default-on and nothing is merged.

**Recovery.** `src/exview.js` now snapshots the shipped markup that was just rendered, builds the preview off the page,
swaps it in, and checks that a preview root actually arrived. If the build throws, produces nothing, produces
markup without its root, or anything after the swap fails, the snapshot goes back verbatim and `data-exp` and
`--exl2-top` are cleared: a player gets the shipped Executive screen, never half a desk. Counters (`mounts`,
`refusals`, `restores`, `errors`, `lastFailure`) are visible in `EXVIEW.state()`, and no-op hooks
(`EXVIEW.hooks.before/after`) let the runner inject failures without a test-only backdoor in the game.

**Measured, not asserted** (`node tools/qa/art-director/optin-resilience.js`, exit 0, `rejects []`):

- Five injected failures (throw before the build, empty markup, markup with no root, a throw during the swap, a
  throw after a successful swap) all end on the shipped screen with both preview flags cleared, its controls present
  and 0 undefined handlers; the desk comes back once the injection is removed.
- 27 combinations — seeds 21/7/55 × Ohio/Texas/Nebraska × President/Governor/out of office — all mount the right
  page with 0 px overflow, 0 boxless controls and 0 undefined handlers.
- Signing and vetoing are exercised by pressing the desk's own papers, then advancing a quarter: the signed bill is
  `law` in the law book, the vetoed bill is `dead` with a `veto` entry in its history (President and Governor).
- Contrast is measured from pixels, not stylesheets: the ink is made transparent, each box is scrolled to the middle
  of the screen and photographed, and the median plate behind it is compared with the CSS ink. 42–44 boxes per frame
  at 1440 and 1920 for both offices; worst 4.96:1, 0 nodes below AA.
- Keyboard: Tab walks into the desk (6 controls, all with a visible focus ring), Enter changes a budget step and
  follows a queue entry to its target anchor; the Settings switch turns the preview off and back on; the setting and
  the career survive a reload; a save made after a law is enacted reloads and re-saves identically.

7 captures and `resilience.json` in `QA/screenshots/art-executive-optin/`; `tests/executive-optin-resilience.test.js`
re-reads that evidence against the exact blobs it names. Runner and test together:
`node tools/qa/art-director/optin-resilience.js && node --test tests/executive-optin-resilience.test.js`.

**Open:** the Governor fixture's save reshapes district data on load on this base *with the preview on or off* (both
reported `false`; not caused by the preview, tracked separately); a veto overridden by the chamber is asserted by the
runner's branch but no fixture produced one; the observer dossier still describes the state administration; the
preview still covers the Executive tab only. Independent acceptance of the integration remains Freebuff 2's.

## Dec 10 EXECUTIVE L2 OPT-IN: the accepted desk shipped behind a setting (`freebuff/executive-l2-optin`)

The accepted L2 Executive desk is now playable in the shipped game as a preview, on the current integrated-alpha
revision (`f933a28c`). Nothing is default-on: the shipped Executive screen is what a player sees, and the switch
returns to it in one frame.

**How to use it.** Settings → Display → *Executive desk (preview)*. It persists in the browser like every other
setting. Turn it off to go back to the current screen.

**What was reconciled.** The L2 direction was accepted on the `8cb41169` line, whose Executive desk is the newer
`vX` (masthead plates, cabinet wall, signature rows) — a screen the integrated game does not have. The preview
therefore ports the direction, not the screen: `src/exdesk.js` draws its own page over the shipped render, and
`src/govui.js` is untouched. Two L2-lineage helpers do not exist on this base: the signature row (`sigRowH`) is
carried as `xpSigRow` with the same markup and the real Sign/Veto handlers, and the pen is the base's own
`setAct`, which records the decision for the quarter to carry out.

**The four critic refinements are in.** The desk index includes 04 · Appointments; the Governor's queue sits beside
the first sheets from 1200 px; a short signature sheet no longer stretches to the taller one; queue titles wrap in
full instead of ending in an ellipsis.

**Measured, not asserted** (`node tools/qa/art-director/integration-optin.js`, exit 0, `rejects []`): default screen
is production; enabling by a real click persists the setting and mounts the desk; President, Governor and the
observer dossier at 1440×900 and 1920×1080 with 0 px overflow, 0 low-contrast text, 0 undefined handlers and 0
boxless controls; budget, signature, decision, queue and courts controls all act on the model; focus and the
column's scroll survive a re-render; tabs and quarters keep the mount; leaving office hands the tab to the dossier
and taking office brings the desk back; the setting survives a reload and a save round-trips byte-identically
(1,233,490 characters); the fallback restores the shipped screen and clears the preview's header offset. 13 captures
in `QA/screenshots/art-executive-optin/` with `evidence.json` and `report.md`.

**Checks:** `node --test tests/executive-optin.test.js` 11/11. `src/exdesk.js` and `src/exview.js` are listed in
`tests/harness.js` `ORDER` like every other module, so the static module check passes; both return early when there is
no `window`, so the headless simulation harness loads them without a DOM.

**Open:** preview covers the Executive tab only; one seed/state per role; the observer dossier describes the state
administration; text over the scene plate is not contrast-sampled; independent acceptance of this integration
remains Freebuff 2's, and nothing is merged.

# Development log

## Dec 8 the 232 contrast review samples: SVG text and a collapsed card (`freebuff/svg-contrast-160`, from #160 head `5e23e13f`)

The alpha candidate's strict desktop audit reached 66/66 views with 0 findings but 232 review items, which the acceptance procedure holds as a promotion block because a person has to dispose of them. They were two detector defects, and measuring honestly showed they were standing over a third:

- **231 SVG samples = one hole.** `hideText()` hid glyphs with `color: transparent` only. SVG lettering is painted by `fill`/`stroke`, so map, seating-plan and chart labels stayed painted in the "no text" frame; the frames were identical, `paintedShare` was 0, and every label was reported as *not painted* (44 distinct labels: 43 state abbreviations, the seat count, "State House"). The mask now also hides `svg text`/`tspan` fills and strokes.
- **Ink.** With the glyphs hidden, the text fact still used the computed CSS `color`, which says nothing about SVG text. The ink is now the computed `fill` (falling back to `stroke`), with `fill-opacity` folded into the alpha; a fill that is not a solid colour (gradient/pattern) keeps the item in review, which is the only thing `t.svg` means now.
- **Size.** An SVG label is judged at its painted size (font size × viewBox scale). The narrow Electoral College map draws 12.5-unit labels at ~8 px; the stylesheet number would have granted it the 3:1 large-text rule.
- **Halo.** With the labels measured, 84 findings appeared (12 AA failures, worst 1.17:1, all map abbreviations). The crop attached to the 1.17:1 sample is the label as a person sees it — dark ink in a cream halo over a salmon state — and the dark pixels in the sample are the state border and the sea at the corner of the line box. A label with an opaque halo (`paint-order:stroke`, solid stroke ≥ 1 painted px) is now judged against the halo (18.09:1 / 12.86:1), reported as `basis:"halo"` with the halo hex; nothing else changes, and a dark halo under dark ink still fails. `scenarios[].contrastBasis {halo,glyph,box}` records how each view's text was measured (final run: 228 halo, 6180 glyph-pixel, 0 line-box of 7281 text facts).
- **The last sample, a collapsed card.** `History (3 events)` sat in a card `<details>` that was itself collapsed. `inClosed()` only tested the nearest closed details, and a closed details hides its content with `content-visibility` rather than `display:none`, so the summary kept a rect and was collected while nothing of the card was painted. Every closed-details ancestor is now checked; controls use the same predicate.
- **Evidence.** `QA/screenshots/a160-svg-contrast/` (4 captures + provenance), `docs/VISUAL-CHANGELOG.md` § Dec 8, `tools/qa/visual/fixtures` + labels: new `L15` is an unhaloed SVG label at 1.1:1 the detector must find (recall would drop without the mask fix), the clean twin carries the same label legibly and a collapsed card with dark-on-dark text that must stay silent, and `--calibrate` gains `collapsedCardSummaryNotCollected` / `openCardSummaryStillCollected`.
- **Gates on the correction.** 66/66 views, 0 findings, 0 review (was 232); `--calibrate` PASS, precision 1, recall 1, 0 false positives, 15/15 located; full regression 1299/1299; `tools/audit-m16.js` no errors, defects or overflow; `tools/qa/probe-desktop-acceptance.js` 126/126 at 1920×1080 and 2560×1440. No game pixel, save, artwork, scanner or workflow file is touched.

## Dec 8 save/load seat aliasing (`claude/save-seat-alias-fix`, from #152 head `8712d1d`)

Replays of the career-progression tree found stored-state divergences after save and load (`G.USH.234.car` NE/D/135, `G.USS.33.acc` KY/R/213 family, CA/R/148). One cause for all of them:

- **Cause.** `seatPlayer()` builds the higher-office seat with `{...me}`, so every object the player owns (chronicle `car`, accomplishments `acc`, `eff`, `fld`, `crew`, `dst`, `dst0`, `vr/vs/vu/sv/al/oo`, `app`, `gr`, ...) is the same array or object in the player and the seat. JSON writes that twice. `relinkSeatCareer()` restored the sharing for only six fields, so after a load `pchron()` and new laws reached `G.me` but not the seat, and the two stored copies drifted apart (visible in the next save, first seen 1 to 7 quarters after a load). Nothing a player can see was found to differ; the seat copy is read by member-keyed code.
- **Fix.** `relinkSeatCareer()` now shares every player-owned object whose seat copy is identical, except `mem` (the seat's memory list is deliberately its own). Load-time only: no new state, `SAVE_VER` stays 11, no `rnd()`, no person created. Unequal copies in an older save are two histories and are kept untouched.
- **Evidence.** `tests/seat-alias.test.js` (9 tests) and `tests/leadership-reload.test.js` (13: chair, ranking member, chamber leader and minority leader in each chamber, plus the office ladder state house, state senate, U.S. House, U.S. Senate, governor, president and back); mutation-checked, 6 and 8 of them fail on the old code. Full regression 1269/1269 before the leadership file was added, 22/22 for both new files after. Reload comparison (`lab/reload.js`, 10 and 8 quarters ahead, stored state compared field by field): the old build shows 9 divergences in 56 checkpoints (`G.USH.234.car`, `G.USH.169.car`, `G.USH.61.car`, `G.USS.84.acc`); the fixed build shows 0 in those 56 and 0 in 80 more across 16 other careers (every office from state house to president), 30 careers in all. Saves written by the old build (fresh and written after a reload) load with 0 changed fields and the same generator state.
- **Audited, not changed.** The only other shared objects lost across a load are `G.ex.nom[].cands[]` = the seated nominee in `G.pool`, and `G.leg[].try.p[].cats` = a done bill's provision categories. Both are read-only after the sharing starts, so they cannot diverge.

## Dec 8 U1 and U2: the command bar leaves the content plane, and the last reading samples (`freebuff/visual-u1-u2`, stacked on consolidated #152)

Closes the two findings the independent review left open on the visual lane (coordination ledger #65, comment 7501056132).
Only presentation, the visual audit and its tests changed: no simulation, storage, scanner, workflow or asset file is touched.

- **U1, the real defect.** The bar was a fixed overlay, so it *painted over* content: on the Stories petition decision at
  1920×1080 the bar's top sat at y=1009 while the decision block ran from y=724 to y=1494, and the row of outreach buttons
  at y=959-1052 was 47 % covered at every probe point (42 % of one label at 2560). Bottom padding cannot move content that
  is drawn over, so the shell is now a frame: `body:has(.shell)` is a 100vh column, `#bar` is `position:relative` with the
  rail offset, and `.shell > .main` is the scroll region that ends exactly at the bar's top edge (1008.5 px at 1920,
  1345.72 px at 2560; measured, no sub-pixel overlap). The desktop zoom (`body.style.zoom` 1.333 at 2560) is divided back
  out of the frame height, or the frame would be 4/3 too tall and push the bar off-screen.
- **Scroll plumbing.** The window no longer scrolls, so the four places that moved it move the column instead: `appMain()`
  (`ui.js`, guarded because the test harness has no `querySelector`), the render snapshot/restore in `menu.js`, a finished
  conversation returning to the top (`office.js`), and the skip link.
- **The audit follows the same region.** `pageRoom`/`pageTo`/`pageEnd` read the column (inlined, since Playwright serialises
  the function source), the end-of-page view scrolls it, `reach()` steps the nearest scrollable ancestor, the page's own
  column is left out of the pane walk (it is measured by the page pass), and horizontal overflow is read from the column's
  `scrollWidth` so a clipped body cannot hide a reflow defect. Label probes keep the 1 px inset the hit grid already had: the
  single surviving label finding was a probe 0.07 px above the seam on a control that was 35/35 reachable.
- **U2, measured inks.** The muted ramp was raised at the token (`--mut` `#c6d1de`→`#dbe2eb`, `--clarity-muted`
  `#c0c7d0`→`#d5dce5`), and seven individual pairs were fixed where they were read: press mast labels 5.39-6.05→7.1-10:1,
  the case-file kind label 5.06-5.19→9-10:1 (mixed towards white so each case keeps its hue), the decision slot price
  6.57→7.7:1, the candidacy status 6.66→8.4:1, negative differences 5.87-6.39→7.3:1 (also `--no`), trail coverage
  5.67→7.4:1, and the election-cycle labels that inherited `opacity:.8` from `style.css` (6.40-6.53→9.1:1). The record
  disclosure under a case was an 11 px-tall click target and is now 25 px.
- **Result, same command both sides** (`node tools/qa/visual-audit.js --game --views=desktop`, 11 scenarios × 6 views,
  0 page errors, coverage complete): **186 → 9 findings**; high 4 → 0, medium 2 → 0; `occlusion.hit-test` 26 → 0,
  `occlusion.edge-strip` 9 → 0, `occlusion.label` 3 → 0, `contrast.comfort` 137 → 0, `target.small` 11 → 9. The nine
  left are one advisory family: the 84 × 8 focusable trust bar (`span.rb2`, `role="img"`) is measured as a small pointer
  target although it is a focusable indicator, not a button; it stays in the report rather than being filtered.
- **Tests.** Five new pins in `tests/sprint-visual.test.js` (frame rules, scroll plumbing, audit region, seam tolerance,
  measured inks). Full suite **1253/1253**.

## Dec 7 Freebuff desktop sprint reconciliation
## Dec 7 scrolled coverage, reading target and scanner reconciliation (`freebuff/visual-sprint-2`, base `freebuff/visual-sprint` @ `5d38e56`)

Second pass on the desktop visual lane, on top of PR #147 rather than beside it.

- **Scrolled panel testing.** The desktop views only ever judged the first screenful: `collect()` skips text parked outside
  a scrollable box, and nothing scrolled the document. The `panes` view now walks the document to 50 % and 100 % and each
  scrollable pane to its top, middle and bottom, scoped to the pane. **100 -> 120 views, 39 scroll positions, 0 page errors.**
  `--views=panes` runs the walk alone, and a misspelled `--scenarios` is now an error instead of an empty document that
  claimed complete coverage.
- **Findings.** 182 -> 52 with the new coverage; on the identical 100 views **108 -> 50**, `contrast.comfort` 63 -> 6 (
  worst reading 5.14:1 -> 6.07:1 across all 120), `target.small` 1 -> 0, AA contrast and clipping failures 0 throughout.
  The 44 remaining occlusion findings all name the fixed `#bar` and every one is `trapped=false` with `focus.obscured` 0:
  verified and documented in `docs/VISUAL-CHANGELOG.md`, not hidden by a rule change.
- **Root causes fixed.** Party-badge fills (`#35629f`/`#a8403a` -> `#2f5891`/`#963630`, 24 readings); the 2026 clarity rule
  that painted candidacy cards with a neutral `#39434e` plate (5.19:1) now scopes itself away from `.cdc`; the muted
  secondary ink ramp; the hero scrim under scene art; the Yea/Nay inks in voting records; the "You" link's missing 0.2 px.
- **Collector rule after reconciliation.** #149 was written against the older `parked` rule (text not fully inside a scroll pane is neither clipped nor sampled). #148 had already replaced it: contrast is sampled only on lines fully inside the scroll pane, while clipping is still checked on every intersecting line. This tree keeps #148's rule (the stricter one: nothing that was clipped is lost) and #149's pane walk on top of it; the source test was retargeted accordingly and the browser calibration (`visual-audit.js --calibrate`, including its four scroll controls) passes.
- **Scanner: not part of this reconciliation.** Commit `6c55c61d` (a blanket history exception for the `2e781a1342` coordination fixture)
  is deliberately not imported: the integrated candidate (#145) already carries the stricter exception pinned to the exact added line
  (`lineSha256`) with the verified-fixture report, and `tools/qa/data/secret-scan-allow.json` and `tools/qa/secret-scan.js` are unchanged here.
- **Interaction.** Desktop acceptance now signs an executive order from the Executive tab (asserting the order is recorded
  and the quoted slot is spent), opens the U.S. House from the chamber tabs, and opens and closes a member's dossier:
  **126/126 checks** at 1920x1080 and 2560x1440, 0 console errors (was 110/110).
- Details, matched before/after pairs and the collector note for Claude 2: `docs/VISUAL-CHANGELOG.md`.

## Dec 7 desktop visual quality sprint (`freebuff/visual-sprint`, base `9660308`)

Ported the visual and desktop QA changes from `5d38e565` onto `96603085`. The candidacy card keeps the combined
candidate's eligibility messages and ballot-access actions while requiring an active campaign for the selected office
before it shows Running. Scroll-pane calibration now checks genuine nested clipping and text revealed by scrolling.
The sprint report includes a view of the bottom of Settings. See [the sprint notes](docs/VISUAL-SPRINT.md).

## Dec 8 career progression: governor and president (lane `claude/career-progression`, base candidate `966030850394`)

Research and measurements: `docs/research/career-progression.md`. Tool: `node tools/career-bench.js run --seeds=12 --q=200 --races` (48 natural careers, snapshots at 64/120/200 quarters, per-race terms).

- **Confirmed defects**: age had no electoral effect and the player never aged out (median age at first presidency 75, maximum 101); the candidacy readiness checklist was cosmetic (a State House member with six years and no record won the presidency 23 quarters in); committee chairs and chamber leaders gained nothing; the QA `strategist` bot never climbed (guard bug, patch in `qa-review/patches/`).
- **Changes** (`contest.js`, `candidacy.js`, `career.js`, `help.js`; no save change, no new randomness): a public "Age and stamina" election term and the same doubt in party primaries; a "Qualifications" primary term for governor, U.S. Senate and President taken from the readiness checklist (capped at the weakest requirement, never a lock); institutional leadership counts for recognition, standing with party leaders and fundraising; a pure Outlook line on the candidacy screen. House and State Senate primaries carry no qualifications term because it cut the owner's 40-quarter metric from 8/18 to 5/18.
- **Result**: fastest presidency 55 quarters instead of 23, maximum age at first presidency 82 instead of 101, governor and president still reached naturally (12/48 and 9/48 by 120 quarters, 14/48 and 16/48 by 200); the owner's 40-quarter 6-career metric unchanged (2,3,3). Tests: `tests/career-progression.test.js`. Full suite 1246/1246.
- **Open**: no player mortality or retirement; thin presidential primary field; home-state presidential poll share; QA bot guards (QA lane).

## Dec 7 desktop alpha integration verification (branch `freebuff/visual-alpha-verify`, base `5bc628c`)

Integration trial: staging candidate `5bc628c` (PR #145 head) plus the visual pass, built on a local branch and verified as one tree. The only conflicts were in Claude 2's audit tooling, which staging already ships in a newer form; theirs was kept unchanged and only the source changes were applied.

- **Desktop acceptance** (`tools/qa/probe-desktop-acceptance.js`, real controls, 1920x1080 and 2560x1440): navigation across all 15 workspaces, drafting a bill and reading its analysis, declaring a campaign, raising money and hiring with exact charge arithmetic, and a save/reload round-trip. **90/90 checks**, no console or page errors. Evidence: `qa/screenshots/alpha-verify/`.
- **GUI acceptance** (`tools/qa/gui/gui.js`, full mode, four widths): 5 low advisories only (tiny text, small targets); 24 coverage items; contrast is measured by the visual audit instead.
- **Visual audit** (Claude 2's engine, 21 screens x 4 views = 84 views): 0 medium, 0 page errors; 5 high are the atlas focus bounding-box artifact, verified point by point. Fixed two low classes found here: the bar's shortened next-event line now carries a title (21 clipped-text advisories to 0) and the current tab now carries weight and an underline below the 1000 px desktop stylesheet (4 colour-only advisories to 0).
- **Preservation**: `assets/`, portraits, scenes and `src/mapdata.js` are byte-identical to `5bc628c`; save version and storage code untouched; the save reload returned the same career at the same quarter.
- **Checks**: `npm test` 1230/1231 (the one failure is the repository-wide historical `2e781a1342` `credential-url` fixture, absent from the candidate's own ancestry); `audit-m16` no errors, defects or overflow; visual calibration passes.

## Dec 7 visual intelligence pass II (base `05aa01d`, staging `5bc628c` unchanged)

Claude 2's deterministic audit is reused unchanged (imported from `origin/claude/elegant-johnson-wlx0tc`; its newer collector removed 18 partial-coverage artifacts). Two probes were added on top of it, not beside it: `tools/qa/probe-svg-labels.js` (pixel contrast for SVG text, which the collector can only mark for review) and `tools/qa/probe-visual-sweep.js` (the audit's engine over the ten workspaces it did not cover).

**The 98 SVG review items are settled by measurement.** Across 21 screens × 3 views: 338 labels, 190 pass, 0 fail, 0 unmeasurable, 0 collisions, 148 excluded because another surface covers them. Four were genuine failures: white state abbreviations on the pale Republican fill of the Electoral College card read 1.88–2.2:1. The map now chooses ink per fill (`mapInk` in `src/art.js`: white or near-black, both with the existing halo), and maps drawn in a narrow card declare `sm-map`, so their labels paint at 8.2 px instead of 5.4 px (`src/ui3.css`). The 8.2 px figure is the rendered size after the 975-unit viewBox is drawn 410 px wide; the type is not removed.

**Coverage went from 11 scenarios (44 views) to 21 screens (40 new views)**: Draft, Laws, Executive, Courts, Justice, Nation, Economy, Energy, Press, History. Findings in those ten workspaces fell 88 → 58; `contrast.text` 18 → 0, `clip.text` 1 → 0, `heading.duplicate` 2 → 1, and the atlas focus indicator went from 2.28:1 to a pass. Fixed there: the Courts bench repeated the masthead title, budget legend keys were coloured `■` glyphs (2.75:1 / 3.37:1) now drawn as swatches, the energy chart caption was clipped 3.2 px, and keyboard focus on a state was invisible (a `paint-order:stroke` ring behind the fill, and a rule outranked by the shell's border ink).

**Open, measured:** five `focus.obscured` on the atlas — the audit's nine-point focus test samples the corners of an irregular state's bounding box, which lie outside the state (verified point by point; not a visual defect). One `heading.duplicate` on the History tiles — two statistics both read 100% and the heuristic treats short bold lines as titles. Both are proposed as rule refinements to Claude 2 in #65 rather than worked around in the UI. 10 `clip.truncated` advisories remain on the command bar at 720 px.

Checks: calibration precision 1 / recall 1 / 12 of 12 localised, 21 rule tests pass; `npm test` 1228/1229 (the one failure is the recorded `2e781a1342` `credential-url` fixture); `node tools/audit-m16.js` no errors, defects or overflow. Before/after captures at 1920×1080 and 2560×1440 are in `docs/VISUAL-CHANGELOG.md`.

## Dec 7 visual intelligence pass (base `a3e304c`)

Measured with Claude 2's deterministic audit (`30e6d14`, `tools/qa/visual-audit.js`) against this tree as `--root`: calibration still scores precision 1, recall 1, 12/12 localised, 0 false positives; the game run covers 11 scenarios × 4 views (initial, end of page, 200 % zoom, 200 % text), 44/44 views, 0 page errors. Findings went from 192 (35 high, 16 medium) to 152 (3 high, 10 medium); every remaining high/medium is one class explained below.

Fixed (each is pinned by `tests/visual-intelligence.test.js`, mutation-checked):
- **Dossier figures met their own meters.** The 22 px value used 1.05 leading, so its 30 px glyph box reached into the 3 px gap and the gold track began directly under the ink ("4 / 4" 1.92:1, "48%" 1.55:1, 10 + 7 findings). The leading is now 1.34 in `src/ui3.css`; the number keeps its own line box and the meter sits clear.
- **The guide `?` was pale ink over whatever card it sat in** (1.07:1 beside a badge, 2.37–3.3:1 on office cards). It is now an opaque 18 px plate with its own ink, and paper contexts get a light plate with dark ink.
- **The rail count badge painted outside its pill** (1.07:1, five findings): 11 px ink in a 13 px pill. It is an 18 px inline-flex pill that contains its digit (`src/style.css`).
- **The Elections banner caption sat on the bright part of the painting** (3.21–3.49:1 at 200 % zoom). The editorial-hero scrim now stays ~85 % dark under the text column and fades only after it (`src/ui3.css`); the approved art is untouched.
- **The compact dossier name was clipped 3.6 px** at 200 % zoom (11 `clip.text` findings). The ≤760 px ellipsis now carries 1.4 leading.
- **The bar's next-event line was ellipsized under the primary key** at 200 % zoom. The quarter already carries the year, so the visible label drops the repeated date ("Next: General election · Q4 2028") and the full wording stays in `data-t` (`src/ui.js`).

Open, not fixed (measured, one class): the footer bar is fixed and 95 % opaque, so text at rest behind it is sampled against the gold key underneath — 2 press headlines and 11 clipped next-event labels, all at `high`/`medium` by measurement only: the visible glyphs end 14 px before the key (rect right 336.5, key left 350.5). The remedy belongs in the collector (clip text line boxes to their clipping ancestor and treat text under a fixed bar as below-the-fold), proposed to Claude 2 rather than patched here.

Checks: `npm test` 1218/1219 (the one failure is the pre-existing history finding on `2e781a1342`, `tests/coordination-store.test.js`, already recorded in #65); `audit-m16` no errors, defects or overflow. 34 low advisories remain (comfort contrast, 16 px help targets, small metadata) and are listed in the findings document.

## Dec 7 Windows alpha integration

- Staging brings together targeted Claude 1 simulation fixes, Claude 2 QA and parser repairs, and Freebuff Office decisions and story briefings. Save migration and approved art stay on the existing staging lineage.
- The QA dashboard reads all 68 audit requirements and can display a GitHub evidence snapshot with exact heads. The release collector verifies the revision and the package digest. Targeted local QA measures electoral and legislative outcomes through the existing interface.
- Painted portraits are resolved once per render. In the matched desktop benchmark 80 portraits took 80 lookups, down from 160, with identical markup and save bytes. See the [implementation ledger](docs/MASTER-AUDIT-IMPLEMENTATION.md) for benchmarks and release gates.

## Done (Milestone 0: foundation)
- Original game backed up in `legacy/`.
- Split single 36 KB HTML file into `src/` modules + `style.css`; still runs offline from `index.html`.
- Automated tests (`npm test`, Node 18+, no dependencies) + free GitHub Actions CI.
- Fixed: HTML injection via player name / bill text; stale bill projection after loading a save; bill title cut at decimals (e.g. "$2.50").

## Done (Milestone 1: bill parser v2) — `src/parser.js`
- Multiple independent provisions per bill (sentences, `;`, "and", commas); several taxes in one sentence ("cut income and sales tax by 1 point") — fixes the old tax-parsing bug.
- Number reading: decimals, thousands commas, $/million/billion/trillion/k, per-person amounts, "by N percent" (relative) vs "N points" (absolute), "to N" levels, small number words.
- Validation (rejected with a reason, never silently clamped): tax ranges (inc 0–20, sales 0–12, corp 0–15, prop 0–4, max ±10 pts/bill), minimum wage $7.25–$30 (max ±$15), regulation ±5, spending ≤3× original level and cuts ≤ current funding, no negatives, max 12 provisions, 2000 chars. Checked cumulatively across the bill.
- Funding: "funded by …" provisions (tagged), "from the reserve"; warnings for unfunded costs or funding shortfalls; net cost shown in analysis.
- Eligibility: means-testing, income cutoffs ("earning under $30,000"); group restrictions (seniors, veterans…) produce a visible warning that they are not modeled.
- Effective dates per provision: "in 2 years", "after 6 months", "starting 2029", "effective Q3 2028", "next year", "immediately", or a trailing date sentence. Delayed provisions enter the 2-year projection and the law queue at the right quarter.
- Unsupported items (tax brackets/credits, capital gains/other taxes, wage indexing, other policy areas) are listed as "Rejected" with reasons.
- Keyword matching now uses word boundaries (no more "current" → rent).
- Save format v2 (`{v,G,R}`) with a migration chain; v1 saves still load; damaged or newer-version saves are refused without losing the running game.
- 19 automated tests (`tests/parser.test.js` added).

## Done (Milestone 2: policy mechanisms) — `src/policy.js`
Bugs fixed (each has a regression test): "ban rent increases above 3%" no longer becomes housing spending; sequential "to" levels now use the running value; the per-bill tax/wage/regulation limits are cumulative; income-specific taxes are real brackets (or rejected), never universal; group eligibility is real or rejected; the whip count uses the same bill id as the real vote.
- **Provision registry (`PROV`)**: every provision type declares parse hooks, validation, description, cost (`stat`), ideology (`lean`), per-quarter `tk`, `on/off` hooks, and a support level. Add a mechanism = add one `PROV.x` entry + a `PARSERS` function.
- **Enacted laws persist** (`state.laws`): each law has items that are pending → active → ended, with start/end quarters. Laws can be **repealed** ("Repeal the X Act", by title or type, optionally delayed), **amended** ("Amend the X Act to …" = repeal + replacement), and **expire** ("for 3 years", "expires in 5 years", "until 2032"). Undoing a provision reverses its effect (e.g. repealing a rent cap releases suppressed pressure). Optional "Title: …" first line names a bill. New **Laws** tab shows status and measured outcomes.
- **Mechanisms**: rent cap (limits rent growth, builds pent-up pressure, weakens supply), housing construction (build rate, 1-year lag, cost/speed depend on regulation, lowers housing costs), income-tax brackets (above/below thresholds via a lognormal income model, investment response), tax credits and exemptions (groups, income cutoffs, categories like groceries), targeted programs (benefits per recipient or total budget; groups seniors/veterans/children/students/disabled or income cutoffs; take-up ramps up; poverty relief counts only poor recipients), grants (term-limited spending plus a decaying capital asset).
- **Administration & outcomes**: programs carry admin overhead (counted in the budget); each item records spent, admin, revenue/forgone revenue, eligible vs enrolled, homes started/completed, suppressed rent pressure.
- **Support labels**: every provision is ● fully supported, ◐ partially supported (with a note), or listed as "Rejected" with a reason. Unsupported groups (farmers, women, immigrants, rural, teachers, small business…), deductions, rebates, phase-ins ("over N years" outside housing/grants), non-income thresholds are rejected.
- **Save files**: Export/Import buttons (JSON, works offline); save version 3 migrates v1/v2 saves (old scheduled provisions become a law).
- 39 automated tests.

## Done (Milestone 3: legislatures and Congress) — `src/congress.js`
- **Bugs fixed (with regression tests in `tests/regress3.test.js`)**: "Prohibit/Do not/Never…" negations are rejected instead of executed; monthly benefits are annualized; grocery exemptions naming income tax are rejected; income ranges ("between $X and $Y") are two-sided brackets; multiple eligibility groups are a union; zero-unit housing is rejected; expiring temporary tax changes restore the correct permanent rate.
- **Chambers**: state House and state Senate (independent members, leaders, committees, elections; Nebraska is unicameral), U.S. House (435, Huntington–Hill apportionment of the 2020 populations), U.S. Senate (100, two per state, three staggered classes). Electoral College is 538 including DC.
- **Persistent politicians** (id, party, ideology, ambition, loyalty, integrity, risk, years, cash, relationship with you, memory) with districts; leaders and six committees per chamber (chairs from the majority, ranking members from the minority; you can request seats).
- **Procedure** (one engine for state and federal bills): introduction and referral → hearing (chair can refuse) → markup (amendments, strikes, committee vote) → calendar (leader schedules; discharge petition) → floor roll call → other chamber → conference when versions differ → governor/President sign or veto → 2/3 override. U.S. Senate: filibuster, cloture (60), budget reconciliation with the Byrd rule (one per 4 quarters), VP tie-break.
- **Powers**: state officials (member, senator, governor) can only act in state chambers; U.S. Representatives/Senators only in their own federal chamber; governor and President send bills "by request" through a party leader. Federal laws apply to every state's economy; state laws to your state.
- **Careers**: federal elections on the real cycles (USH every 2 yrs, USS by class, state senate every 4); win a seat to move into Congress (your home-seat record stays).
- **History**: each bill keeps a dated event log and roll-call summaries explaining why it passed, stalled or died; the UI shows them with rebels per party.
- **Saves**: version 4 (v3 saves are migrated and get a fresh Congress).
- 66 automated tests (`tests/congress.test.js` covers the institutions).

## Done (Milestone 4: gameplay and immersion) — `src/office.js`, `src/screens.js`
- **Bugs fixed (regression tests in `tests/office.test.js`)**: resigning no longer leaves you voting in the State House (`seatSH`/`syncSeat`); "not running" ends your term instead of keeping the seat; state chambers use real sizes (`SIZES`, e.g. OH 99/33, CA 80/40, NH 400/24, NE unicameral 49); politicians keep a long decaying memory instead of three events; the old `meet()` trust button is gone (talking is a costed conversation with no automatic trust); bills cannot be enacted just by advancing time (hearing → markup → floor all need momentum, allies or votes); amendments change individual provisions (means test, audits, sunset, delay, strike, tax offset, earmark) instead of scaling numbers; resolved bills are archived (`G.done` + compact `G.arch`), not discarded; player/bill text in the Office screens is escaped.
- **Office tab**: inbox ("Needs your attention") with why-it-matters and options, calendar, constituent letters, interest-group asks, colleague requests, career/story items; routine business is handled automatically and never forces a click.
- **Relationships**: each politician has dated memories (`mem`: helped, betrayed, voted with/against you…) that decay; promises/commitments are tracked as deals (`G.dl`); kept words build your reputation, broken ones are remembered, gossip spreads to ~12% of members and groups.
- **Voting model** (`V`): ideology, party/faction (`FACS`), interest-group ties (`GROUPS`), district concerns, salience, authorship, trust, commitments, hearing testimony, rivalry and your public record, so every vote can be explained ("what it would take").
- **Conversations and negotiation**: talk to a swing member (1 capital) → they state objections, you can offer a fix amendment, a trade, a pledge, an endorsement or ask for a commitment; they can counter.
- **Hearings**: choose up to three witnesses (experts, affected groups, opponents); evidence comes from the projection model; testimony tilts members and raises objections that later conversations reference.
- **Stories**: scandals, rivals and leadership challenges grow from simulation events and persist across quarters; career moves (ambitious state legislators run for flipped seats).
- **Consequences**: failed bills hurt your record and can be refiled; enacted laws get a 6-quarter review against projections; unpopular policies and broken commitments move approval and endorsements.
- `SAVE_VER` 5 (v4 saves migrate; string memories become records). 86 automated tests.

## Done (Milestone 5: presentation, refinement and living world) — `src/art.js`, `src/world.js`, `src/mapdata.js`, rewritten `ui.js`/`screens.js`/`style.css`
- **Fixes (tests in `tests/m5.test.js`)**: toggling witnesses no longer raises momentum; negotiated fixes must improve the very term the politician objected to (audits no longer "fix" an unfunded-spending objection); `esc()` is idempotent; the 15-year simulation test is split into two parallel files (`sim15d/sim15r`), full suite ~25 s (was ~47 s) and the vote model `V` no longer builds explanation strings unless asked.
- **Political capital is gone.** Replaced by: a *schedule* of meeting slots (strangers cost a slot, people who trust you take your call, one meeting per member per quarter), an *office budget* (counsel fees for amendments, staff salaries, income by office), *staff* (more slots and more bills per quarter, paid from the budget), a *filing limit*, and *relationships* (a discharge petition costs the leader's goodwill). Saves are v6; v5 saves migrate.
- **Identity**: "Capitol dossier" look: dark slate chrome, brass accents, paper documents, serif display type, custom SVG icons, left rail navigation, status chips, bottom command bar, subtle animations, `?` help tooltips, a How-to-play drawer, toasts. System fonts only, fully offline.
- **Map**: accurate US map from US Census boundaries via us-atlas (ISC, `docs/us-atlas-LICENSE.txt`), simplified by `tools/buildmap.js` into `src/mapdata.js`; used for character creation, the Nation tab (relative colour scales), and elections.
- **Chamber**: SVG hemicycle with every member selectable; modes: party/wing, trust in you, likely vote on a bill.
- **People**: generated portraits (deterministic from member id), dossier drawer with bio, career timeline, traits, group ties, ally/feud, recent recorded floor votes and what they remember about you.
- **Office**: briefing memo, first-day card, platform (promises checked yearly), approval gauge and chart, calendar, staff and budget, Capitol buzz.
- **Drafting desk**: template chips, per-provision financial analysis, net budget effect, two-year projection table, live whip count and legislative history.
- **Negotiation** is a chat with portrait, stance meter and spoken choices.
- **Press**: three outlets (Ledger, Herald, Dispatch) frame events differently; opinion lines, notebook, ticker.
- **Opening**: map-based state choice, seven backgrounds with real effects (group standing and issue credibility in the vote model).
- **Living world** (`worldTick`): NPCs trade votes and owe favors that are repaid on later bills, the opposition whips against your bills (and you hear about it), rival members feud and vote against each other, all visible in the buzz and press.
- `tools/playtest.js` + `qa/screenshots/` + `qa/qa/screenshots/PLAYTEST_REPORT.md`. 102 tests.

## Done (Milestone 6: living careers, elections and campaigns) — `src/campaign.js`, `src/contest.js`, `src/career.js`, `src/hq.js`
- **Critical bug fixed:** presidential results used fixed spending (`sD:100,sR:100`), so money never changed any state. Every race (president included) now runs through one contest engine; money only matters through activities. Test: same seed, $0 vs $1M changes all 51 states, and a targeted state ad buy beats the same money spread nationally.
- **Persistent identities** (`campaign.js`): a politician keeps one id for life. Newcomers get new ids (seat ids are no longer reused). Defeated/retired people move to `G.pool` (resolved by `who()`), keeping memories, career log (`car`), rivalries and ambitions; they can return as comebacks, challenge incumbents, run for higher office. Governor and President are real people too (term limits, a governor who wins the presidency is replaced).
- **NPC elections** (`chamberRace`): incumbents retire, face named challengers (some are comebacks), open seats are decided in primaries that favour committed partisans; state legislators move up to Senate/House seats and are replaced by fresh appointees; news reports notable defeats, retirements and comebacks.
- **Contests** (`contest.js`): named candidates with strategy (attack / grassroots / front-runner / air war), strengths and weaknesses, per-contest campaign state (recognition, favorability, ad exposure, ground game, local presence by voter bloc, endorsements, debate). Vote model terms: name recognition, favorability, advertising, ground game, local presence, endorsements, local issues (record-based), debate, plus hidden late-decider/turnout/noise terms that are never shown in polls. Party primaries (presidential primaries run in three rounds with withdrawals); independents/third parties split the vote by ideology; a defeated primary candidate can petition as an independent.
- **Campaign HQ** (Elections tab, `hq.js`): fundraising, record ads vs contrast ads (backfire when the target has no real weakness), field work, appearances by voter bloc (cost schedule slots and count as missed days that opponents attack), town halls (reveal opponents and local issues), debate prep, endorsements (asked of real people, accepted or refused by relationship), hired staff with salaries (manager, pollster, field director, communications director), targeted battleground ad buys for the presidency. Exposure fades each quarter; recognition lasts. Opponents raise and spend on their own and attack. Polls carry a margin of error; the "what moved" list explains changes without revealing hidden terms.
- **Career ladder**: higher offices are gated by years served, laws actually enacted, colleagues in your party, standing with party leaders, a statewide/national profile (`ready()`); the HQ lists exactly what is missing. Accomplishments (`me.acc`, enacted laws) are kept apart from effort (`me.eff`, bills filed); ad credibility and platform promises use the difference. Leadership ranking inside your chamber is shown.
- **Election night**: precinct/state reporting animation, running totals, map for presidential nights, consequences, other results of the night. Losing office keeps your record; the winner is a named person who remembers you; `lost` counter and a comeback milestone.
- Calendar: filing deadline, primary, debate, election. Save version 7 (`MIGR[6]`); loading rebinds campaign candidates to canonical people.
- `tools/playtest-m6.js`, `qa/screenshots/m6/`, `qa/screenshots/m6/PLAYTEST_REPORT.md`. 126 tests.

## Done (Milestone 7: audit fixes, executive government, courts) — `src/exec.js`, `src/courts.js`, `src/govui.js`
**Audit fixes (all regression-tested in `tests/m7.test.js`, Part A):** NPC-only gov/pres races never include the player; ad stock decays once per quarter; vote shares are clamped and always sum to 100% (independents included); re-selecting the current campaign keeps progress and nominations; independents are persistent identities with caucus relationships (no forced D/R conversion); the Electoral College needs 270 and falls to contingent elections (House by state delegation); term limits, eligibility (age/office), incumbency and vacancy handling audited; weak assertions strengthened.
- **Executive** (`G.ex`, Executive tab): agencies with leaders, budgets, staffing, performance (performance changes program effectiveness in the economy); cabinet nominations → Senate hearings/confirmation, resignations, dismissals (all remembered by `remember()`); executive orders as enacted law items with legal authority from statutes / emergency powers / notice-and-comment / precedent; budget proposals, negotiation, continuing resolutions; disasters and emergencies (emergency powers lapse); oversight probes; state–federal disputes; briefings with real decisions. Distinct governor and president views (mansion / Oval Office).
- **Courts** (`G.ct`, Courts tab): state and federal benches, Supreme Court justices with persistent identities, philosophies and appointment histories; nominations and confirmation; cases arise from actually enacted laws and executive orders; injunction → trial → appeal → Supreme Court; each justice's vote is an explainable score (claim strength, ideology, deference, doctrine, precedent, argument fit); upholds, strikes or partly strikes specific provisions; precedent log; struck orders have consequences.
- Save version 8 (`MIGR[7]`), `exInit()/ctInit()` rebuild on load.
- **Natural playtest** (`tools/playtest-m7.js`, `qa/screenshots/m7/`, `qa/screenshots/m7/PLAYTEST_REPORT.md`): a bot plays through on-screen controls only (no injected state). Findings fixed: (1) nobody ever became a "friendly" colleague, so the ladder was unreachable by play — enacting your bill now warms its supporters and the ladder counts colleagues with relationship ≥ 8; (2) see report for the rest.

## Done (Milestone 8: interconnected economy and government finance) — `src/econ.js`, `src/macro.js`, `src/fiscal.js`, `src/econui.js`
**Bugs fixed first (regression tests in `tests/m8.test.js`):** (1) contractor wage orders no longer raise the universal minimum wage (separate `cmw`, only for ~public-contract workers); (2) repealing a law while it is enjoined cannot reactivate it; (3) overlapping injunctions are tracked per law and lift independently; (4) one budget per fiscal year (new proposals replace/close the open one); (5) expired orders stop applying; (6) shutdowns now cut staffing, build backlogs, lower agency performance, hit contractor/housing demand and cost back pay once they end (not just morale).
- **Cohort engine** (`econ.js`): 9 industries, 5 income fifths, 3 age groups, housing stock/rents/vacancy, poverty and hardship measures, migration, wages, labour supply, per-state unemployment with a NAIRU, taxes actually paid by households and firms (`ec.ft` is the exact per-capita federal tax by type: no double counting with the federal ledger).
- **National economy** (`macro.js`): demand gap, inflation, supply/financial/global shocks, an independent **Federal Reserve** (persistent chair with hawk/dove lean and a 4-year term; the President only nominates), Taylor-type rule, mortgage rate = policy rate + 2.2 + term premium, bank capital → credit, tariffs with partner retaliation, recessions/recoveries.
- **Federal finances** (`fiscal.js`, `G.F`): revenue by type from real tax bases + customs; outlays Social Security, Medicare, grants, defense, other mandatory (incl. unemployment insurance), nondefense, interest, policy items, shutdown back pay; debt, average interest, term premium feeding mortgage rates; NPC politics (stopgaps, shutdowns under divided government, deficit-reduction deals, tax cuts when debt is low); NPC bills are braked when deficits are large.
- **Federal laws**: bills titled "[Federal]" route taxes to `ftx`, spending to grants `fg`, per-capita costs to `fx`; tariffs are a federal-only provision/executive order. The bill analyser shows effects by income fifth and industry, a federal cost line and an **uncertainty range** (cheaper/dearer case); the budget screen shows the federal or state fiscal consequence of your requests.
- **Economy tab** (Nation / State / Federal sub-views): charts of growth, unemployment, inflation, rates, deficit/debt, income fifths, industries, hardship map; a quarterly briefing; **news and inbox items generated from real developments** (layoffs, booms, housing surge, tariff retaliation, shutdowns, Fed moves, deficit/debt milestones, jobless claims, real pay); constituents lobby you with pledges/visits.
- Save version 9 (`MIGR[8]` initialises macro/fiscal/engine state on load).
- **Tests** (171 pass): bug regressions, federal routing, accounting identities, 10/30/50-year stability on OH/CA/TX/NY, extreme policies, same-seed counterfactuals (tariffs, Fed lean, tax cuts), v8 save migration, UI render. Playtest: `tools/playtest-m8*.js`, `qa/screenshots/m8/`.
- **Assumptions.** *Real baseline (rounded ~2025):* federal revenue ~17% of GDP, outlays ~23%, deficit ~6%, debt ~97% of GDP, average interest ~3%, Social Security/Medicare/defense shares, mortgage spread ~2.2 pts. *Fictional/tuned:* Fed rule coefficients, shock frequency/size, tariff pass-through and retaliation, Laffer base erosion, migration and housing elasticities, industry cyclicality, all NPC budget politics, uncertainty ranges (a stylised ±).
- **Calibration results:** over 30–50 simulated years unemployment ~2.5–8%, inflation ~1–2.5%, real growth ~2%, debt ~110–145% of GDP, deficits 2–6%.

## Milestone 9 — living world, emergent stories (done)
**Bugs fixed (each with a regression test in `tests/m9.test.js`):** (1) federal grants/spending use national population, not the home state; (2) federal tax rates come from federal rates (`s.ftx`), not state rates; (3) income-specific taxes (brackets, exemptions, credits) are charged to cohorts through incidence arrays, so revenue and household burden agree; (4) tariffs and every dated provision respect effective/expiry dates in projections; (5) new careers start with a warm-started national economy and household incomes (`econBase`); (6) the first federal budget has a debt outlook (`fedSust`); (7) always-passing assertions removed; (8) federal repeals, allocations, projections and federal-vs-state jurisdiction audited (`L.fid` shared federal identity, `LIMF/LIMT`).
**New (src/story.js, stories.js, storyui.js):** an extensible story engine (`STY` templates; `G.sx`). Stories start from real conditions: employer closures, corruption/misuse of agency money, housing squeezes, agency failures, court rulings that disrupt administration, federal-grant disputes, committee chair races, press interviews. Each has persistent cast (businesses, reporters, governors, officials with memories via `remember`), a "how this started" cause built from real numbers, a log, and decisions that stay open for several actions until you stop or the deadline passes. Effects hit the real model (jobs, reserves, agency heads, grants, drafted bills, orders). Three outlets frame each story differently. Breaking stories halt multi-quarter advance. New **Stories** tab and an Office-desk panel; inbox kind "sx". Separate seeded RNG stream (`sxRng`) and id counter so older seeds are unchanged. Save version 10 (`MIGR[9]`).
**Natural playtest (`tools/playtest-m9.js`, 16-18 quarters, OH Democrat seed 7 and TX Republican seed 21, real clicks only, screenshots in `qa/screenshots/m9/`).** Findings: no page errors; decisions (13-19 per run) were genuinely different each time; the corruption case reads well (cause, cast, locked options with reasons). Problems found and fixed: a one-shot press interview let the player spend four schedule slots on the same answer (fixed + test); the "In the papers" panel repeated near-identical housing headlines for two other states (now home first, one per kind per outlet elsewhere). Still weak: corruption cases are the most frequent home story and reuse the same reporter, so years 1-4 feel repetitive; breaking banners were never triggered in these runs (consequence-triggered stories — agency failure, court, federal dispute — are rare); the inbox reaches 7-10 open items before the player clears it; promise-broken news repeats the same lines.

## Milestone 10 — refinement, exploit fixes, pacing, presentation (done)
**Fixed first (tests in `tests/m10.test.js`):** (1) every story option is single-use per stage (`sxAskOf`/`s.used`; only drafts, counted options like "work the committee" and "ignore" opt out): the unlimited "Publicly urge the company to stay" gains are gone; an audit test fires every unlocked option of every story twice across four careers (state rep and governor) and fails on any repeat. Options that cost a slot are shown locked when the schedule is full instead of silently failing. (2) Urgent stories are now flagged at their first presentation (not only in the quarter they spawned) and newly spawned stories are asked the same quarter, so an urgent closure really stops a multi-quarter advance. Housing and corruption are slow-burn and no longer stop the clock. (3) Answering a story's inbox card no longer marks it complete while decisions remain; the used option disappears from the card. (4) Jurisdiction: only a legislator of the same government can summon its officials (a state representative can no longer subpoena a federal department; Congress can); state legislators no longer get federal-agency corruption stories at all. (5) Recovered/misused federal money moves federal debt, not state reserves. (6) A finished conversation cannot be replayed for free relationship memories. (7) Weak tests rewritten so they can fail: the veto-sustained test never reached a veto (the bill died in committee), the whip test passed vacuously when the bill never reached the floor, the objection-fix test never produced a fiscal objection, the budget-negotiation test asserted `length >= 0` and the court-nominee test asserted a tautology; each now asserts the real condition (and two exposed a real UX gap: an extreme budget draws no named demands, so the message now says so).
**Gameplay:** new *constituent case* story (a persistent person with a real problem at a real agency: calling works better when the head trusts you and the backlog is small; staff time costs office money; a governor can order it done but may be accused of line-jumping; going to the press only helps if the agency is really failing; a helped constituent remembers and can come back). Reporters rotate on corruption stories instead of always using the same skeptic. A **moment card** (full-screen dossier) marks signed laws (what it does, the vote, the road, who carried it, promise kept, and whether the final text differs from your draft), committee chairs, saved jobs and landed investments. Advances now also stop for votes, hearings and priority-4+ decisions (budget deadlines, nominations, campaign moments, courts).
**Economy:** a 50-year seed (NY 54) showed a runaway federal debt-interest spiral (debt 330% of GDP, deficit 26%) because nothing in the NPC federal government ever reacted; a *debt reckoning* (`F.cons`, up to 45%) now trims defense, nondefense programs and grants as debt and deficits rise, and the Economy tab says so.
**Interface:** the Office no longer lists story decisions twice (desk + inbox), papers show one headline per story (outlet names merged), long court lists collapse ("…and N more"), grammar fix ("1 point"), clearer save-failure message when browser storage is full.
**Natural playtests (`tools/playtest-m10.js`, real clicks, no injected outcomes; screenshots in `qa/screenshots/m10-a` and `qa/screenshots/m10`):** see the findings below.

**Playtest findings (honest).** Three natural careers through the real controls (state representative each: PA Republican seed 7 for 8 years, OH Democrat seed 12, TX Republican seed 3 for 7 years; no injected outcomes). No page errors in any.
- *PA Republican:* lost 2028 and 2030 in a Democratic-leaning district, won a comeback in 2032, first law four years in (nine quarters from filing, four amendments). Found: a state legislator was handed a story about a *federal* department with only meaningless options (fixed: stories follow your level of government); three outlets printed identical text (fixed: distinct watchdog/taxpayer framing; one headline per story on the desk).
- *OH Democrat:* lost the seat four times in a row (47.9% to 52.1% the first time: state lean −2.6, economic mood −1.7 against incumbency +2.5), never passed a law, and for eight years had nothing to do. This is the weakest part of the game. Added a rebuilding story for people out of office (party colleagues, community groups on your platform, reporters; relationships only, no cash), but a coin-flip first election at 1.5 years in an unfavorable state is still harsh, and a former official has far less to do than an officeholder.
- *TX Republican:* won three races, passed laws including one over a veto, declared for the U.S. House, and saw moment cards for laws and a landed plant. Found: the moment card blocked the election-night "Skip" button (fixed: election night has priority); a story's "draft a bill" option could be used repeatedly and produced three identical $890M laws (fixed: single-use per stage); the bot kept clicking options that failed for lack of schedule slots (fixed: such options are locked).
- *Answers to the review questions:* fun in years 1-4 only when you hold a seat and a story or chair race lands; decisions are meaningful when they cost slots and carry a risk (constituent case, closure, corruption); characters are recognisable when they recur (reporters, constituents, agency heads) but dialogue is still templated; the world develops independently (other states' closures and sitings, a debt reckoning) but NPC coalition-building and intelligent legislative opposition were NOT improved this milestone; governor and Congress careers were only exercised by tests and fuzzing here, not by a graphical playthrough.

## Milestone 11 — districts, competitive politics, out-of-office careers (done)
**First fixes.** (a) Save import is transactional: `loadText` validates (`saveCore` before the init code, `saveOk` after) and restores the old game byte-for-byte on any failure. (b) `nq()` stops at an unseen election night, so a year-advance can no longer pass your own election. (c) Only one "Rebuild while out of office" situation can exist; an expired-official crash in `exAct` ("eth/fail/res") was found and fixed on the way. (d) Chambers are built from districts, not from the state lean with noise: AL House is now about 83–88% R (was 97%; the real chamber is about 73%, so it is still a little too one-sided), CA Senate is 75–85% D with a real Republican minority. (e) `tests/m11.test.js` (17 tests) covers all of this plus the features below.
**Political geography.** `distBuild` (politics.js) draws each seat from six archetypes (`DK`: urban core, inner/outer suburbs, small cities and college towns, farm country, retirement/resort) weighted by the state's urbanization (`URB`, approximate public Census figures) and spreads leans by `DSIG`. Each seat has a lean (`dl`), income index, lead industry, name and concerns; moderates win swing seats (`ideoFor`). The player picks Safe / Competitive / Uphill on the setup screen, gets an identifiable district shown on the Office tab (and in the first-day memo), and districts drift by archetype every election (`driftDist`: suburbs one way, farm country the other). **Real vs generated:** only state urbanization is real-data based; district names, boundaries, incomes and leans are generated fiction. No external data is downloaded (offline).
**Out of office.** `G.me.oo` holds organisation, banked ground-game/endorsement stock, party role, advocacy coalition and board seat. The rebuild situation (`STY.out`) now offers: work county committees, run for county party chair (needs organisation or backers; can lose), work a colleague's hard race, join an advocacy coalition (group trust + recognition, two years), lead a project on your old district's top concern (can stall), ask the governor for a board seat (success depends on governor/party/record; your standing then follows the agency's performance), write for the paper. Gains are relationships, organisation, group trust and reputation, never cash; each option is single-use per stage. **Special elections** (`STY.spe`): a House seat opens; you can seek the nomination or back someone; result from `vs()` terms (name recognition, organisation, endorsements, record), low turnout; winning puts you back in office early. Measured win rate (30 trials each, player nominated): toss-up seat 43% without organisation, 67% with; seat leaning 12 points against you 0%; 12 points for you 97%. Legislative inbox items (hearings, vote requests, platform nags) no longer pile up after you lose your seat.
**Caucuses.** Standing coalitions form on their own (`cauTick`), each with a chair and members from one or both parties. The chair reads each live bill on the subject; the stance (`b.cau`) enters members' votes only as a `caucus` term in `V()`; amendments change the chair's reading. You can ask to join (needs the chair's trust); the chair then expects you to stand with the caucus and remembers how you vote. Caucus card in the Legislature tab.
**Campaigns and early game.** Town halls take up one concern of your district in turn; the result depends on your record on it (laws passed, bills filed, broken platform promise) and a weak answer gives the opponent an opening. An optional "Your first term" card suggests five district-specific things and ticks them off itself. Save version 11 (`MIGR[10]` adds `G.cau`).
**Playtests (graphical, bot uses real buttons; `tools/playtest-m11.js`, screenshots/m11-*).** (1) Competitive Ohio D (8 yrs): won, lost once in 2030 and came back in 2032 on its own. (2) Uphill Alabama D, 12 yrs, first run: lost six times in a row and did nothing out of office. Cause 1: the bot ignored the decisions (fixed in the bot). Cause 2, a real game bug found in the screenshot: the Office still showed hearings, vote requests and platform nags for a seat that no longer existed (fixed). After both fixes the same career lost 2028, won a special election, then four general elections. (3) Uphill Ohio R comeback: lost 2028, special election, two terms, lost a House race, became county party chair, won another special election and a U.S. House seat. (4) Safe-seat Pennsylvania D, no climbing: 12 years, 46 story decisions, joined three caucuses, many bills became law.
**Honest findings / not done.** Out-of-office play is much better but each option is a menu pick; there is no ongoing dialogue with the chair or committee. NPC "intelligence" is the existing favour/whip/feud/leadership-challenge engine plus caucuses; NPCs do not yet pursue appointments or have personal agendas beyond ambition and issue. Special elections are House-only. Negotiation counteroffers are the M5 amendment system; commitments to caucuses are implicit (remembered votes), not explicit deals. A safe seat means almost no electoral tension (playtest 4 was an easy career). The bot's own bills often died in committee (laws 0 in two runs), which is a bot-skill effect but also shows that early legislation is slow. One 50-year NY seed (54) still reaches a runaway federal debt spiral because the congressional reckoning only trims 45% of non-defence spending; the debt tests use seed 55 and this is a known issue.

## Milestone 12 — UI/UX and graphical overhaul (done)
New files: `src/look.js` (procedural portraits), `src/ui2.css` (design system), `src/scenes.js` (procedural scene art), `src/menu.js` (menu, wizard, settings, shortcuts, focus-safe rendering).
- **Main menu** (Continue / New career / Load career / Settings / Exit; in-game: Resume / Save / Exit to main menu) over an animated night-Capitol scene. Load screen shows slot cards (portrait, office, date, approval) from `rpm<slot>` metadata (derived from the save for older slots).
- **Character creation**: 6 stages (Identity, Appearance, Beliefs, Background, Constituency, Summary) with a persistent live preview panel (`#pv`). Typing updates only `#pv`, so focus is never lost; option clicks toggle classes in place. Appearance: age, presentation, skin, face, eyes/eye colour, brows, nose, expression, 12 hairstyles, hair colour, facial hair, greying tendency, clothing/colour, glasses, accessories, backdrop; Randomize (keeps presentation) / Reset; a "through the years" strip shows how the face ages.
- **Portraits**: `lkSvg` draws layered SVG faces with shading, wrinkles and greying by age. The player's look is `G.me.app`, start age `me.age0` (ages one year per 4 quarters); NPC looks derive deterministically from their id (`lookOf`). Appearance rides in the save, export and import; old saves get a stable derived face. No save-version bump: new fields are optional.
- **Beliefs** replace the ideology slider: party, 5 explained identities per party + Custom, four dimensions (economy, social values, role of government, political style). They compose `me.ideo`, shift starting group goodwill (`grpOf`), and style changes loyalty/risk. **Independent affiliation is not simulated** (all seats, caucuses and primaries are two-party); the screen says so and offers "maverick" beliefs instead.
- **Constituency step**: compact map + dropdown, state economy (top industries, unemployment, poverty), urban/suburban/rural mix and the seat type; the exact district is drawn at career start (needs the seed-dependent world), stated honestly in the UI. Up to three platform promises are chosen in Background and become `G.plat`.
- **Bug fix**: the player's constituency now follows the office (`refreshDist` in congress.js): state district, congressional/senate district, statewide (governor/senator) or national; the original district is kept in `me.dst0` and restored if the player returns to the legislature; old saves are repaired on load.
- **Rendering**: `render()` snapshots and restores focus, caret, textarea text, scroll positions and window scroll; view fade only plays on tab change, drawers only slide in when newly opened. Unlabelled inputs (search boxes) are tracked by tag index.
- **Settings** (`rpsSet`): interface scale, fit large screens (auto-zoom above 1920px wide), text size, animations, reduce motion, fullscreen, pop-up notices, and what interrupts multi-quarter advances (urgent only vs any new inbox item). Audio is not implemented and says so. **Shortcuts**: 1-9/0 tabs, [ ] prev/next, N quarter, Y year, M save drawer, H help, `,` settings, F fullscreen, Esc closes panels or opens the game menu (never fires while typing).
- **Presentation**: scene banners (office window onto the Capitol, chamber, courtroom with justices, campaign HQ, press, ceremony, crisis, people wall) on Office/Chamber/Executive/Courts/Elections/Stories/People; bill-signing/achievement cards open with a ceremony/HQ/crisis scene; election night opens with a studio scene.
- Design system in `ui2.css`: tokens, buttons, inputs, custom range/select/checkbox, scrollbars, tooltips, tables, toggles, option cards, swatches, dossier card, responsive breakpoints (usable at 1280x720, comfortable at 1920x1080 and 2560x1600).
- Tests: `tests/m12.test.js` (13 tests incl. appearance persistence/aging, wizard behaviour, hostile names, menu/load/exit, settings, shortcuts, constituency regression). Tools: `tools/qa-m12.js` (23+ browser interaction checks at any resolution), `shots-wizard.js`, `shots-after.js`, `scenes-sheet.js`, `faces.js`. Before/after screenshots in `qa/screenshots/m12/`.
- Honest findings / still open: many older screens (Drafting, Laws, Economy, Nation) keep the old dense layout with only restyled controls; scene art is stylised and abstract rather than detailed; portrait aging is subtle in small thumbnails; the in-game "Main menu" exits to a menu overlay (not a separate title state); a "Fit large screens" zoom relies on CSS `zoom` (Chrome/Edge/Safari/recent Firefox).

## Done (Milestone 13: political intelligence, autonomous world, refinement)
**First fixes.** (1) A running career can no longer be replaced silently: New career, Load and Import all ask first (`MN.v="ask"`, with Save-then-continue). (2) "New career" always makes a *fresh* random character (new face, gender, name, age, seed); "Reuse last character" is an explicit second button (`rpsLast`). (3) Reset appearance keeps the gender presentation. (4) The belief sliders are gone: 14 policy areas with five explained stances each (`src/beliefs.js`), identity presets (Progressive … Libertarian), and a live "who agrees with you" summary. (5) Description pass (a/an in district names, wizard wording, QA selectors). (6) Debt: no spiral in idle runs of 30-60 years on 6 seeds (peak 197% of GDP on seed 33, stabilised by congressional reckonings; typical 105-150%). Structural deficits of 3-11% of GDP persist, so debt stays above 100%: see Known issues. `tools/debt-probe.js`, test "fiscal: thirty idle years". (7) Screenshots live in `qa/screenshots/`; `node tools/package.js` builds the playable `dist/Republic/` (+ zip) with only `index.html` and `src/`.

**Beliefs (`src/beliefs.js`).** Every person has a position (-2 activist government ... +2 market/order) and a salience on 14 areas: taxation, spending, labour, health, housing, education, criminal justice, civil liberties, immigration, foreign policy, defence, environment, regulation, role of government. They are a pure function of stored fields (id hash, ideology, district archetype, populist/libertarian streaks), so a loaded game replays identically. Bills carry a push vector (`pvOf`); `V()` gets an explainable `beliefs` term; the player's wizard positions are `G.me.pos`. Two Democrats with the same label vote and legislate differently.

**Independents.** The wizard offers Independent (caucus with a party). An independent player skips the primary, appears as the independent candidate, and independents are now electable (`indT` rises with name recognition, organisation and disliked major-party candidates).

**Almanac (`src/almanac.js`, tab "History").** `G.al` is a persistent, bounded record (elections, laws, rulings, executive changes, crises, state politics, your milestones) with people links, importance weights, filters, search (typing never re-renders), per-state view, year-by-year table. Hooks: `alLaw`, `alCourt`, `alExec`, `alElect`, stories ending, governor elections, milestones.

**Autonomous states.** Each of the 49 other states has a legislature (`G.al.lg`, re-elected every two years with the national mood and the governor's record). Governors act on their own beliefs (`alAgenda`): they pick the area that matters most to them or their state's real problem, and a friendly legislature passes it, a hostile one blocks or forces a half-sized compromise. Laws change the state's real tax/spending/wage/regulation model (via `ap`). Culture-war areas without an economic lever move approval depending on the state's lean.

**Named legislators write their own bills.** `genBill` scores bill templates by the sponsor's beliefs (`b.ag` = signature area); cosponsors line up by agreement on that area (`worldTick`). **Currents** (`alBlocs`): coalitions of members who care about the same issue and share a stance, often across party lines. **Conversations** open with the most weighty real memory between you and the member (a vote, a caucus stand, a snub) and their record on the bill's subject (`ctxLines`).

**QA.** `tools/world-probe.js` (idle 30-year world), `tools/qa-m13.js` (Playwright: beliefs step, independent option, History tab, state panel, replace-career prompt), 12 new tests in `tests/m13.test.js`. Idle 30-year runs on seeds 5/8/12: 850-990 recorded events each, state legislatures end 16D/33R, 31D/18R and 24D/25R (no one-party collapse), unemployment 4.9-6.0%, federal debt 128-137% of GDP, state minimum wages ~28-33 (the same order as before M13; see Known issues). Found and fixed while probing: federal NPC bills reacted to the home state's wage, so a home-state repeal re-opened the need and federal raises ratcheted every state upward; "Wage Uniformity" bills now set a level (an inflation-indexed floor) instead of a stale delta that could push wages to $0.

## Done (Milestone 14, phase 1: substantive justice policy, autonomous state institutions)
**First fixes (all verified by tests).** (a) Governors no longer re-enact identically named criminal-justice laws: every state law is now a *real* law (`enact`) with a persistent record in the **lawbook** (`G.al.lb[state]`: title, sponsor, governor, vote, authority, who carries it out, who is affected, status, link to the engine law); the same law cannot be passed twice while it is in force, and an opposing law in the same area is repealed (`repealLaw`) to make way. (b) Symbolic legislation no longer touches approval: laws change approval only through what they do to the economy and justice outcomes (state-level approval stays 38-58% on 30-year runs). (c) The almanac keeps landmark entries forever: when the live record fills, the oldest landmarks move to a compact archive (`G.al.arc`, one short array each, 1,500 max) that History still searches. (d) The coalition cache is keyed by chamber, so an office change cannot show the wrong chamber's members. (e) **Save/load is now deterministic**: two real causes were fixed instead of widening the test - the loaded game kept a second copy of the player in a chamber (`relinkMe`), and `exInit()` silently invented a new agency head for any vacancy on load (consuming the random stream). The m6 test is strict again. (f) Federal NPC bills no longer re-file a law that is already in force, enacted in the last three years, or already in the pipeline (`recentTitles`); 30-year idle runs end with typical state minimum wages of $15-21 (floor $15), down from $28-34. Federal debt after 40 idle years is 124-235% of GDP across eight seeds (bounded by the existing reckoning mechanism; still not fixed for good, see known issues).

**Criminal justice (`src/justice.js`, state `s.jx`, Justice tab `src/justui.js`).** A causal chain per state: offender pool (shaped by poverty, unemployment, housing stress and past releases) -> violent / property / drug offences -> police clearance (officers per 1,000, funding) -> arrests -> courts (capacity, backlog, conviction rate) -> sentencing (prison share and length per category, mandatory minimums, diversion to treatment) -> prison population against beds (crowding forces early release and raises re-offending; new beds open after two years) -> releases and recidivism (rehabilitation funding per inmate) -> back into the pool. Outputs feed state costs, victimisation losses and investment, residents' sense of safety (mood), news and history. **Prevention, enforcement, sentencing and rehabilitation are different levers.** Provisions: `jus` (police / courts / rehabilitation / prevention funding), `prison` (build or close beds), `sent` (longer or shorter sentences by category), `mand` (mandatory minimums), `decrim` (decriminalise possession), `divert` (drug courts and treatment). They parse from plain text ("Hire 1,500 police officers", "Divert non-violent drug cases to drug courts and treatment"), are validated, analysed (bill impact message), and can be challenged in court (`CLB`). Federal justice bills are rejected (police and prisons are state and local); "legalize marijuana" is rejected with a reason because legal taxed sale is not modeled. Controlled experiments in `tests/m14.test.js` (identical seeds, one structural change): more police lowers violent crime and raises drug arrests; prevention plus rehabilitation lowers re-offending; harsh sentencing fills and crowds prisons and raises re-offending; new beds ease the crowding; decriminalisation plus diversion shrinks drug cases and prison numbers.

**Autonomous state institutions (`src/almanac.js`).** Each state legislature has two persistent people, a Speaker and a minority leader (`sxPerson`, ids from 50000). When control flips the old Speaker *becomes* the minority leader; leaders sometimes step aside, usually to run for Congress (`comebacks`). In divided government the opposing Speaker may move a bill of their own; the governor signs, vetoes, or is overridden at two thirds. Governors and Speakers choose what to pass from their own beliefs and what is going wrong in the state (a crime wave, empty reserves, high rents). Bills have recorded votes (both chambers combined, by party and how moderate the bill is), a lawbook entry, and a news and history line. A legislature that has just flipped repeals the other party's laws one at a time. Areas the game has no lever for (civil liberties, immigration, foreign policy, defence, environment) become **non-binding resolutions** and are labelled so in the lawbook; they never touch approval or the economy. Background legislation in the 49 other states is now enacted through `enact` too (no more silent parameter changes). NPC bill templates for crime ("Safe Streets Act", "Justice Reinvestment Act") are chosen by the sponsor's beliefs and by real conditions (rising violent crime, crowded prisons).

**Presentation.** Justice tab: briefing (live numbers), crime and prison charts, laws in force, nine ready-to-draft levers sized for your state, and a ranked comparison of all 50 states. History > state panel: legislative leaders and the lawbook with votes and status.

## Done (Milestone 14, phase 2: electricity and the environment, institutional play)
**Fixes of the ten reproduced phase-1 issues** (each has a regression test in `tests/m14.test.js`): courts/prison admissions now come from per-category processed cases and convictions; marijuana- or cocaine-specific decriminalisation is substance-scoped; diversion targets only the named categories; city/county-targeted provisions are rejected, never silently statewide; sentences for several categories are all applied; zero-unit prison construction is rejected; mandatory-minimum repeal needs a rule that is really in force (`J.mm0`/`jxMM`); the almanac archive is durable (live 1,000, archive 6,000, then decade counts; History says so); prison capacity history is stored (`J.h` column 9); chart labels no longer overlap.

**Electricity grid (`src/energy.js`, state `s.en`, national fuel prices `G.nrg`, tab `src/energyui.js`).** Demand from households and industry (price-elastic) -> reserve margin (firm capacity vs weather-driven peak) -> dispatch (must-run nuclear/hydro, wind and solar with curtailment, coal vs gas by fuel and carbon cost, imports) -> emissions, air quality and health damage -> cost of service -> rates set through **rate cases** (the fuel clause moves at once, capital and wires only after a case) -> household bills (affordability, `X.co`), industrial margins (`ix` into econ.js), investment and outages. New plants are **projects** (permit -> build -> run) with delay, community opposition, lawsuits, cost overruns, a nuclear workforce constraint and financing that depends on the utility's credit; utility plants join the rate base, state-owned plants are paid from the state ledger (`E.dc`). Policies (`ecredit`, `ctax`, `erps`, `estd`, `epermit`, `egrid`, `eeff`, `eenv`, `erate`, `eplant`) change incentives and rules, never capacity directly. **Jurisdiction:** states authorise plants, set rates and permits; Congress can tax, subsidise, set emissions rules and speed the federal (nuclear licensing) stage; federal items act through `s.enF`. Starting mixes and prices are rounded approximations of the real ones (`EMIX`, `EPR`); costs, build times and health coefficients are documented simulation assumptions in the file header.

**Institutions and stories (`energyui.js`).** Persistent people (`E.act`: utility CEO, commission chair who changes with the governor's party, consumer advocate, environmental director) with memories. Four stories from real conditions: **rate case** (testify, lobby, draft a cap; changes what the commission grants), **grid emergency** (pause retirements, demand response, imports, hardening, order new capacity), **plant dispute** (fast-track, community agreement, side with opponents; changes opposition/permit time), **employer demanding power** (special rate paid by other customers, new firm capacity, on-site generation incentive). The Energy tab has the briefing, generation chart, pipeline, organizations, rate cases, an interactive national map (five metrics) and ready drafts; bill analysis adds price, reserve and CO2 rows and explains lags (a plant cannot lower prices before it runs).

**Autonomous world.** Energy and environment are a real lever in every state (`ALT.env`; no longer a non-binding resolution). Other states' laws can now be **challenged in court** (`alChallenge`): claim strength (`CLB`) and whether the state's courts lean against the party that passed the law decide the ruling; struck laws are really repealed and the lawbook says why.

**Presentation.** Justice tab gains a "who runs it" panel (attorney general, courts, corrections, police). Electric grid chart text and map legends added.

## Milestone 15 — professional completion initiative (in progress)
Method change: research first (`docs/research/`), edit text to `docs/STYLE.md`, finish systems tracked in `docs/COMPLETION.md` (rules added to CLAUDE.md).
- **Roll calls:** every member is recorded as Yea, Nay, Present or Not Voting (`m.v` 1/0/2/3; `m.vr` rows keep all four; old 0/1 records still read). Federal chambers pass on a quorum and Yeas over Nays, state chambers need a majority of members elected; cloture 60 Yeas; override thresholds as researched. Attendance is deterministic (`hn`), rarer on close votes. The player can vote Present. All roll-call text uses Yea/Nay/Present/Not Voting.
- **Character creation:** name suggestions follow the chosen presentation (they crashed before); feminine/neutral/masculine starting looks (four each) that never touch skin, eyes or hair color, with every feature still editable; portraits show the presentation more clearly (face shape, brows, lashes, jaw).
- Tests: `tests/m15.test.js`. QA: `tools/qa-portraits.js` → `qa/screenshots/m15/`.
- **Core legislative career pass (second half of M15):** per-state override/passage thresholds (`OVR`, `PASSP`); federal overrides need a quorum; Senate tie-break only on a tie with a quorum; Present never satisfies a Nay (or Yea) promise and Not Voting forms no memory; the player's record is kept (800 roll calls, title, result, party unity) with lifetime totals for everyone; History tab gains "Your career" (votes, laws with measured results, allies and rivals, timeline); bills are named by what they do; duplicate filing refused; portraits: unique gradient ids (aging and colors were wrong), stronger aging, tighter crop, four new hairstyles; American English sweep (spelling, apostrophes, plurals, state names).
- Known gaps (see COMPLETION.md): basis of the two-thirds override states and every state's passage rule still "to verify"; readings, motions and calendars not modeled; wider text audit.

## Known issues (M14 phase 2)
- Environment is modeled as the power sector only: no transport, buildings, industry emissions, water, land or biodiversity; no storage, demand-side pricing, regional markets or interstate transmission siting; carbon price and standards apply to power only; one dominant regulated utility per state.
- Federal-state conflict over energy exists as jurisdiction rules and federal credits/prices, not yet as a story (no EPA rule dispute); the nuclear federal licensing stage is a delay parameter, not a separate agency.
- Other-state legislatures are still two named leaders plus vote counts: no individual rank-and-file members or factions yet; court challenges there are decided by a claim-and-lean formula without named judges or opinions.
- Healthcare, education, immigration, foreign affairs and civil liberties are still unmodeled as systems (next phases).
- The Energy tab's map and charts are national summaries; there is no per-plant map and no per-utility service territories.

## Known issues (M14)
- **Not done this phase:** healthcare, education, immigration/demographics, environment/energy, defence and foreign affairs, civil liberties are still the M8-M13 treatment (economic levers where they exist, non-binding resolutions in other states). Only criminal justice has a full causal system. These are the next phases, in this order of value: environment/energy, healthcare, education, immigration, foreign affairs, civil liberties.
- Other states' laws are now challenged in court (phase 2) but only by formula; a state's laws are also pruned from the engine once repealed.
- State legislators are two named leaders plus vote counts; there are no individual rank-and-file state members, committees or hearings.
- The justice model has no police misconduct, no private prisons, no parole boards or pardons, and no federal-state prison split. Rates are scaled to plausible US values per state, not real data.
- A governor's agenda is chosen once a year per state with 60% odds; unusually busy sessions are not modeled.

## Known issues (M13)
- Other states are simulated by their governor, legislature party and margin only: no individual state legislators, no state courts, no state-level ballot measures or interstate compacts. Governors do not (yet) run for the Senate or the presidency from their own state.
- Culture-war areas (crime, civil liberties, immigration, foreign policy, defence, environment) have no economic lever in the model; they affect approval and the record, not the economy.
- Endorsements and leadership contests still use the older ideology/faction logic; beliefs enter through `V()` votes, bill writing, cosponsor deals, and conversation openers.
- (fixed in M14) A loaded game used to drift from the same game played straight through.
- The federal debt stays above 100% of GDP in most long runs (structural deficits); congressional deals trim the worst cases but entitlement growth is not reformed.
- State minimum wages still rise faster than inflation in long idle games (own-state increases are capped at $14; federal increases are not).

## Known issues
- (M11, revisited in M13) The NY seed-54 debt spiral no longer reproduces; long runs plateau at 105-197% of GDP.
- (M11) Special elections cover state House seats only; NPC appointments and agendas are not modelled beyond ambition.
- Parser is still keyword/regex based; only the listed mechanisms exist (no deductions, rebates, phase-ins, wage indexing, non-income brackets, more groups).
- Mechanisms through your bills apply to your home state; other states now legislate on their own through `alAgenda` (M13), but only by governor and party legislature. Legacy "means-tested" without a cutoff still uses the old welfare flag.
- Income distribution (lognormal), group tax-base shares and grant asset effects are approximations (marked ◐).
- Balanced-budget rationing slows programs but does not repeal them.
- Apportionment and electoral votes are fixed at game start (no census/redistricting); House districts are abstract, not mapped.
- Federal laws are applied to all 50 states; other states’ own laws are not simulated through chambers.
- Economy (M8): some states sit at the unemployment floor (~2.2%) for long spells (CA/NY); home-state NPC law spam strongly shapes the home economy; states run structural deficits from aging health costs; inflation drifts a little under 2% in long runs; federal revenue share can creep to ~22% through deficit deals; no monetary union/currency, no stock market, no household debt stock, no international partners modelled individually.
- Conference averages numeric fields; the Senate has no holds, amendments from the floor, or unanimous-consent; committees are six fixed topics.
- Executive/courts: no vice-president selection, no impeachment, no legislative term limits; the Senate appointee for a seat the player vacates is not party-adjusted; justices are replaced only by retirement/death; lower-court judges are generic benches.
- UI: charts are sparse early in a game; hemicycle spacing is approximate; portraits are stylised; the parser rejects "spend $X over N years" for ordinary spending.
- Office layer: factions/groups are fixed lists (6 factions, 8 groups); NPC-to-NPC deal-making is not simulated; inbox text is templated so long games will repeat phrasing; no Senate holds or floor amendments yet.

- Elections: other states' governors/legislatures and non-home state races are not simulated individually (presidential outsiders are generated); the player cannot yet bid explicitly for committee chair/party leader (rank is shown and decided by `organize`); debates are one event per cycle; no runoffs, ranked choice or redistricting; independents cannot be NPC incumbents' primary losers in seat races.

- Stories (M9): story variety in years 1-4 is limited (corruption/site/housing dominate); only home-state stories offer decisions; outlet coverage is templated; no multi-state coalitions among NPC governors beyond the federal-grant dispute.

- M10: not done — autonomous NPC coalitions/agendas beyond the existing world tick, smarter opposition, richer conversation/negotiation text, distinct tutorials per office, accessibility pass. Browser storage (~5 MB) can fill after ~40 simulated years (a 50-year save is ~4.5 MB); the game now warns and points to Export.

## Milestones
1. ~~Parser v2~~ (done).
2. ~~Policy mechanisms, laws, export/import~~ (done).
3. ~~Congress & Senate, committees, filibuster~~ (done).
4. ~~Courts (judicial review), agencies, executive orders~~ (done in Milestone 7).
5. ~~Politicians v2: careers, primaries~~ (done); still open: more parties, scandal depth.
6. ~~Interconnected economy v2: federal budget, debt, trade, sectors~~ (done in Milestone 8).
7. ~~Primaries, campaigns, polling, careers~~ (done in Milestone 6); still open: districts/redistricting, runoffs, ranked choice.
8. Modern graphics: SVG/canvas US map, charts, animations, themes.


## Milestone 16: interaction design (2026-12)
- Story decisions: `sxStatus(s)` is the single source of truth for every button, banner and case page (decide / read / wait / outcome). "Decide" appears only when a live ask has an available option; `sxTick` clears stale `pend`.
- Candidacy: `src/candidacy.js` replaces the run-for dropdown (office cards, `legal(k)`, `viab(k)`, `avail(k)`, dates, declaration with confirmation, `sound(k)`). `ready()` is now a readiness report only; `eligP()` (law) is the only gate in `setRun`/`ensureCamp`. `G.exp` (optional) stores the last party sounding. Save version unchanged (11).
- Header shows "Independent, caucuses with ..." for independents. Energy shows an opening grid report on day one. Voting record is searchable (`vrList`, in-place update).
- Tests: `tests/m16.test.js`, `tests/m16c.test.js`. QA: `tools/qa-candidacy.js`, `tools/audit-m16.js`.
- Known gaps: state-specific filing and resign-to-run rules are simplified; legislative readings/motions/calendars still open (see docs/COMPLETION.md).

## Milestone 17: completing the legislative, federal and fiscal systems (2026-12)
- Independent reviewer corrections integrated (candidacy previews no longer create people or consume `rnd()`; the player's real chamber, Nebraska's unicameral legislature, filing deadline on every switch). Tests in `tests/completion-review.test.js`.
- House floor: suspension of the rules vs special rule (`fpath`, `suspOK`); readings language for state chambers. Research updated.
- Immigration (`PROV.immig`, `G.F.imm`, `G.n.im`) and defense (`PROV.defense`) are federal laws; `src/foreign.js` adds readiness, allied confidence, world tension and presidential crisis stories (`STY.frc`), all driven by hashes of a per-game seed (no random-stream use).
- Fiscal robustness: 50 idle years could end at 680% debt; Congress now raises taxes further as debt grows and a crisis trims entitlements (`fedOut`, `fedPolitics`). Tests on the formerly spiraling seeds.
- Fixed: primary loss in an early round crashed; stress test corrupted the live game; Energy map before the first quarter; two narrow-screen overflows.
- Tools: `tools/soak.js` (many careers, every tab rendered, invariants), `tools/audit-m16.js`.
- Still open (see docs/COMPLETION.md): Senate unanimous-consent passage and holds, named foreign powers and war powers, federal health insurance, deeper constituent casework, party conventions, text audit of every string.
- Soak lint (`tools/soak.js`, also `CFG=ST,P,SEED` replays one career) found and fixed: a candidate seated in two seats of one chamber (player contests now substitute a newcomer when the winner already won another seat), amendments pushing a minimum-wage level below the legal floor, "1 promises/quarters" plurals (`cnt()`), a deficit printed as "$-6 each".

## UI completion pass (2026-12)
- Contrast, tooltips (`#tip`, `data-t`), grouped navigation and top-bar chips (`chip`, `slotPips`), new scene art (`sceneArt2/3`), improved portraits, labeled trust meters (`rbar`/`.rb2`), Poll Watch (`src/pollwatch.js`), a real citizen/organizer start (`citizenStart`, `vCit`, `STY.out` options door/meet/fund), a structured searchable guide (`src/help.js`), first-day checklist (`fdOK`). Styles live in `src/ui3.css` (linked last).
- Tests: `tests/ui18.test.js`. QA: `tools/qa-ui.js`, `tools/qa-citizen.js`, `tools/contrast.js`. Findings and fixes: `docs/UI-AUDIT.md`.
- Still open: a full graphical playthrough of a citizen career through election; more guide topics as systems grow; further portrait refinement.

## Citizen path, opinion model, Poll Watch, portraits, encyclopedia (2026-12)
- Opinion model (`src/polling.js`): name recognition, favorability (among those who know you), job approval (office holders only) and ballot support are separate; a citizen is no longer at 50%. Published polls carry pollster, sample, margin of error and house effect; race ratings use the two-party gap. State `G.pw` is optional (no save bump). Research: `docs/research/polling.md`.
- Citizen arc (`src/grassroots.js`): local fights, county party chair, oppo research, petition (100 signatures, `legal('seat')` reports it), forum, endorsements, `grSworn()` on taking office. Grassroots work adds to `fame()` and the Experience term in `contest.js`.
- Portraits (`src/paint.js`): new painter behind `lkSvg`; flat renderer kept as `lkSvgFlat`.
- Encyclopedia (`src/encyc.js`): new categories (citizen path, polls, procedure) and worked examples.
- Fixes: loading a save no longer overwrote `G.ex.ch` (a stale transition marker made the load/save round trip differ and could skip a change of governor); open campaign offers expire on election night; `a/an` in special-election text; reviewer corrections integrated.
- Tests: `tests/grassroots.test.js`, `tests/paint.test.js`, `tests/encyc.test.js`, `tests/review-ui19.test.js`.
- Still open: more local-fight templates; head/jaw variety and expressions in portraits; crosstabs in Poll Watch.

## Quality audit pass (2026-12)
- Drafting rewritten (`src/drafting.js`): Bill Title field, stale-analysis guard, no bid use on analysis, rejected provisions need explicit acceptance, national costing for federal bills, saved drafts, practice desk for citizens. Draft globals: `TXT, TTL, TTLX, ICH, DR, DRC, DFID`; optional save fields `G.drafts`, `G.dfi`.
- Handbook: closed by default (`GOPEN`, `GMODE`; `openGuide()` is contextual help, `openGuide("welcome",0)` is the plain index). New topics: time, walkthrough, troubleshooting; every `s-*` screen topic rewritten.
- Polling: `pwRace()` returns office, year, constituency, phase and `rk` (race key); `pwBallot().field` lists every candidate; `G.pw` entries carry `rk/yr/ph/sc/f`; `mainOpp` handles independents; the player is never their own opponent.
- Calendars: `src/calendar.js` (new module, after congress.js). `G.cal=1` for new games. Odd-year states are a documented limitation. Ballot access per state in `CAL_BAL`; community-petition names are `gr.cs`, candidate signatures `gr.sig`.
- Art: new title scene in `skySvg`; main menu button renamed "Save and quit".
- Tests: `tests/calendar.test.js`, additions to `drafting`, `grassroots`, `ui18`, `m12`, `congress`, `m14` (the justice counterfactual test pins the original calendar so its chaotic seeds stay comparable).
- Still open (carried into the next pass): verification of calendar and ballot-access tables, portrait realism, more gameplay between elections, opposition moments.

## Audit 4 (2026-12, second reviewer report)
- Drafting: `dfSplit` no longer clears a pasted "Title:" on later calls; an analysis stamps `ctx` (`dfCtx`: quarter, home state, office, bill counter, laws in force) and expires with time or law changes (`dfFresh = dfSame && dfTimeOk`); `dfReset()` runs in `newGame` and `loadText` so unsaved text, title, chamber, candidacy and story selections never leak between careers.
- Executive authority: `exCan(level, what)` guards `xOrder`, `xRevoke`, `xFire`, `xNom`, `xNomAll`, `bSet`, `bSubmit`, `bAccept`; `exAct` expires a stale inbox decision when the player no longer holds that level's office.
- Filing: `balOf(state, office)` data per office (`CAL_BA`, `CAL_BAD`), `balRoute`/`balFile` in candidacy.js; the fee is deducted from `G.cash` when a campaign is opened (`C.fee`, `C.pty` for any shortfall covered by the party committee for established candidates; first-time citizens must qualify themselves).
- Not seeking re-election: `G.me.nr = {yr, q}` names the election; `seatYr()`, `sitOut(yr)`, honored by `kindFor` and `elect`; cleared only when that election has passed or the player declares again. Optional field, no save-version change.
- Odd-year elections: `calOdd`, patterns `o`, `o3`, `o1`; `NEXTY()` returns an odd year for KY, LA, MS, NJ and VA when a state election falls in it; `elect(yr)` runs state-only elections in odd years.
- Portraits: nose modelling (bridge shadows, wings, tip highlight) and smaller, shaped lips with a cupid's bow and a teeth hint for smiles.
- Tests: `tests/audit4.test.js` (13), additions to `tests/drafting.test.js`. QA: `tools/qa-odd.js`.
- Still open: verify the placeholder ballot-access and calendar cells; hairlines and portrait anatomy are still a stylised painting, not photoreal; gameplay between elections; opposition and negotiation moments.

## Gameplay redesign: the crew (2026-12, third reviewer report)
- Problem: a six-year citizen career was the same four chores every quarter (doors, meetings, fundraisers, petitions) and lost three primaries. Routine work is now delegated and the player's slots are kept for decisions.
- `src/crew.js` (state `G.me.crew`, optional field, no save bump): named persistent **leaders** (ids from 50000, skill/loyalty/ambition/fatigue) run four standing programs (canvass, finance, press, coalition) every quarter without slots (`crewTick`, called from `sxTick0` on the story stream). Hiring is a 1-slot choice among three candidates per offer (veteran, friend, rising organizer); the number of programs follows the volunteer organization (`crewMax`). Yields feed the same `ooC/ooOrg/cash/signature` model as manual work; they fall with fatigue and when the organization is stretched. Canvass leaders also collect petition signatures.
- Decisions (`STY.crw`): burn-out, feuds, ambition (campaign manager or run for local office), poaching by the rival, a public attack by the rival, local meetings (go yourself or send a leader), and the rival's arrival. Ignored leaders lose loyalty and leave.
- The rival organizer (`crewRival`, `crewRivTick`, `crewRivalEnter` in `ensureCamp`): a persistent person who grows over time and files against the player in the primary once strong enough; meeting them early can soften the contest.
- `STY.out` no longer offers doors/house meetings when a canvass leader exists, or fundraisers when a finance leader exists. The desk shows "Your crew" (`crewH`). Guide topic `crew`.
- Balance check (`node tools/crewsim.js 8`): manual and crew careers win the same share of races (3 of 8) but the crew career involves about twice as many consequential decisions; delegation does not make elections easier.
- Tests: `tests/crew.test.js` (10).

## Corrections integration and project/story polish (2026-12)
- Independent corrections (ChatGPT zip) applied: crew productivity cannot go negative when fatigue is high (`crewQuarter`), the rival organizer is relinked to the canonical campaign identity on load (`campInit`), citizen office/banner use `pwNid()` like the header. Tests: `tests/review-crew.test.js`.
- `src/projects.js`: **sustained community projects** (`STY.prj`): permits, money, opposition, opening; each choice changes the odds (`d.q`), crew leaders do their part without slots, the incumbent can share or lose credit; success is recorded as a moment, a chronicle entry and an almanac line; failure stalls and costs a little. Replaces the one-click project. Tests: `tests/projects.test.js` (incl. a statistical check that hard work opens more projects than shortcuts).
- Objections on ideology are now direction-aware and varied (`objOf`); the canned "simply goes further" line is gone. Tests: `tests/polish20.test.js`.
- Decision cards can group options (`o.g`, `sxOptsH`); the out-of-office menu is grouped (Your base / Your crew / Your party / In the community / Rest); locked buttons keep a readable reason; the out card no longer logs "You let the moment pass" every quarter.
- Crew panel shows named offers with portraits and a Hire button (`crewHire`).
- Tools: `tools/fuzz.js` (random but legal behaviour across starts, states and parties; checks every screen each quarter), `tools/qa-crew.js`, `tools/crewsim.js`.
- Portraits: `tools/portraits/pack.py` converts renders to WebP; checkpoints in `assets/portraits_wip/` (not used by the game yet; the contact sheet has not been accepted).

### Session notes (fuzz with governors and Presidents)
- `tools/fuzz.js` now promotes some careers to governor or President, so executive, court and agency decisions are exercised. It found a crash: the "You missed the filing deadline" notice had no actions and broke the Office tab. `post()` now gives every inbox item at least one action (`Noted`) and an empty "why" is not drawn.
- The first-day briefing closes when the first quarter advances (it stayed open for years when the player skipped it).


## 2026-12-04: painted portraits integration, rivalries
- `src/pface.js` (painted portrait library: tag matching, age bands, `G.pf` for prominent people, creator picker, `ST.pf` setting), `assets/portraits/index.js` (empty until the library ships), `tools/package.js` copies `assets/`. Tests: `tests/pface.test.js`. Pipeline notes, licences and network access: `docs/research/portrait-ai.md`. Hugging Face hosts removed from the environment; generation runs offline (`HF_HUB_OFFLINE=1`).
- Rivalries (`STY.rvl`, `tests/rivalry.test.js`): replaces the old two-button rival notice (`rivalCheck` is now a no-op kept for old saves).
- Unfinished: library curation (men + `libC` bases, ageing variants, contact-sheet review), then `build_lib.py index`, screenshots of dossiers/creator at several sizes, `docs/COMPLETION.md` portrait row.

## 2026-12-04 (later): core gameplay directive, first batch
- ChatGPT findings fixed with tests: presidential results attribute each candidate's own electoral and popular votes (`ctLine`, `tests/rivalry.test.js`, `tests/m13.test.js`); duplicate bills are detected by the complete normalized provisions (`provSig`, `tests/dupbill.test.js`); a Governor's or President's request that becomes law is credited as the administration's accomplishment (`lawOf`, `tests/execcredit.test.js`); community-project memories record intentions at the decision and accomplishments only on success (`projects.js`, `tests/projectmemory.test.js`); "political capital" wording removed ("Reach out (1 slot)").
- Legislature: bills show a "Where it stands / Next step" panel (`pathOf`/`pathH`, `tests/pathh.test.js`): the blocker, the count, the objections members actually cite and the most useful move now.
- Executive distinctiveness (`tests/deskdeal.test.js`): the Executive tab opens with "Your legislative program" (`progH`: who controls each chamber, the leader and the relationship, pending requests with their blocker and next step, bills waiting for a signature). Signing or vetoing a legislator's bill is remembered by the sponsor (`deskTell`); an executive's version of a vote trade is a promise to sign (`k:"sign"` deals), kept or broken by the decision. The desk panel (`deskH`) shows the override margin per chamber, from the recorded roll calls.
- Still open in this stream: agenda setting (State of the State priorities), cabinet relevance to bills, implementation consequences, deeper coalition mechanics in committee.
- Platform for executives: `agendaOf` counts the administration's requests and the player's executive orders ("By order"), not only bills the player sponsors; orders mark the issue as attempted (`tests/execagenda.test.js`).
- Coalition view (`blocsOf`/`blocH`, `tests/blocs.test.js`) in the bill campaign panel; allies under fire (`STY.ald`, `tests/ally.test.js`), the positive counterpart of rivalries.
- Executive levers in the vote model (`tests/vetothreat.test.js`): an administration request carries an `executive` term in `V()` (the member's standing with the Governor or President); `vetoWarn` puts a veto threat on another member's bill (a slot; the executive's party weighs it through the `veto` term, the sponsor remembers it, and signing afterwards is recorded as backing down). The desk panel also reports the implementing department's performance and staffing.
- Bug found by the suite while adding these: `govTick` (other states' governors) retired a governor who had meanwhile become President, deleting the Presidency's `now` field. Fixed (`up` branch); `tests/ally.test.js` covers it. `tests/globals.test.js` now guards against two source files declaring the same global function (a `blocsOf` clash broke the contest engine).
- Annual address (`exAddress`, `tests/address.test.js`): each January an executive may name one priority (a slot). It raises `G.sal` for the issue (read by the `pressure` and `issue` vote terms) and a year later the press reports whether a request, order or law on it followed (`adrKept`).
- Portrait generation paused at the owner's request (about 60 of 100 bases made; they are in the build machine's scratch space and are not in the repository). Nothing in the game depends on them: with an empty library the drawn portraits are used. To resume, see `docs/research/portrait-ai.md`.

## Session note (Session 1, backlog pass)
- Fixed BL-001..010 and BL-018 (see `docs/BACKLOG.md` "Fixed"), plus the `elec.night` share above 100% (`shareOf` clamp). Regression tests in `tests/backlog.test.js`.
- Portrait loader: five age stages and permanent chosen identities (`src/pface.js`, `src/menu.js`, `docs/research/portrait-identity.md`). No art integrated; the SDXL review sheets on `art-review/local-gpu` are unapproved.
- Open: BL-011 (natural progression), BL-012 (repetition), BL-013..017 (accessibility, focus ring, tooltip, ticker, polish), BL-019..021.
- PR #32: all checks green on `ebc4a8f`; the merge itself was blocked by the permission classifier, so it needs the owner (or an allow rule).
- Root causes: BL-027 (rival/other-state seat mix-ups), BL-028 (`relinkMe` replaced the player's chamber-seat copy), BL-029 and BL-030 (stale-text false positives, real duplicates were already prevented) fixed with regression tests.
- NPC decision layer (`src/mind.js`): slices 1 and 2 done (ambition, plans, retirement, comebacks, rivalry-driven feuds, goal-driven favor trading). Next: scandal/vacancy/crisis reactions, governor agendas, cross-caucus coalitions.

## Session note (Session 1, engine integrity and political intelligence, 2026-12-05)
- QA run 47467074424 findings fixed at the root: `save.roundtrip` (the state-senate seat record was replaced by the live player object on load; `relinkMe` now keeps seats that carry `dist` or `cls`), duplicate NPC bills (`billDup` covers bills waiting for the executive and amended versions; a bill sent over is set aside when an identical bill already passed both chambers), governor term limits (per-state rule table in `campaign.js`: 13 none, nine lifetime, Virginia one, the rest two; `m.gn` counts wins; same rule for player, home governor, other states' governors), BL-026 (election prompts carry `yr` and expire with their election), BL-031/032. The QA check `pos.eligible` now asks the game for each state's cap.
- NPC decision layer slice 3: strategic challengers (`mdVuln`, `mdChallenger`), national mood in ambition, comebacks cached per quarter. Interest groups answer enacted laws (`grpLaw`, `grpJudge`). One autosave per advance (`nq`), a measured 18 % of tick time. Game state after 60 quarters is byte-identical before and after the speedups (checked with md5 of `G` on two seeds).
- Tests that depended on chance were made controlled experiments (price comparison at 24 quarters; first seed that loses a House race; more seeds for grid stories; pooled governor approval).
- Open: BL-011 natural progression, BL-012 repetition remainder, BL-015, BL-017, BL-019, BL-020, BL-025; slice 4 of the decision layer (scandal and vacancy reactions, governor agendas, cross-caucus coalitions); a law-consequence ledger with unintended effects (docs/research/benchmarks.md).

## Session note (Session 1, continued, 2026-12-05)
- Owner directive adopted: `docs/OWNER-DIRECTIVE.md` on branch `chatgpt/permanent-project-handbook` (read, not copied, to avoid touching that branch). It makes owner approval of merges mandatory, so earlier "merge when green" practice is superseded: PRs are left open for the owner.
- BL-031b: NPC bills that committees amend into the same text are merged (`mergeTwins`); the last three `leg.duplicate-bills` repros are clean.
- Governors: Indiana, Oregon, Kentucky (one term out) and Montana, Wyoming (two terms out) are modeled with `GVGAP`/`m.gz`, for the player and every NPC (docs/research/candidacy.md has the sources).
- Decision layer slice 4: scandal vacancies are filled by appointment or promotion (`mdSucceed`); NPC governors' agendas respond to their own election prospects (`alMood`).
- Law-consequence ledger (History tab): jobs, poverty, housing, treasury, industries, groups and the voters' verdict at 2, 6 and 12 quarters.
- Open: crisis reactions and cross-caucus coalitions for NPCs; player-governor appointment decision; per-state governor-limit text for the remaining states; BL-011/012/015/017/019/020/025.

## Session note (Session 1, ledger and learning, branch `claude/ledger-gameplay`, 2026-12-05)
- PR #42 (`claude/engine-integrity-2`): CI green on `4a66ea7`, 687 of 687 tests pass locally; held for the owner's merge decision (OWNER-DIRECTIVE.md).
- Law ledger as a game system: verdict, gained/lost lists, household income fifths against other states, follow-up drafts (amend or repeal), colleagues' memories of the outcome. Guide text added (help.js).
- NPC sponsors remember failed bills and bring back narrower versions (about 11 % of NPC bills); tests in tests/mind.test.js.
- Open: crisis reactions, cross-caucus coalitions, player governor appointment decision, ledger for NPC-enacted laws, opponents using a backfiring law in campaigns.

- Core loop (priority 4, first slice): opposition whipping on a bill is now one open inbox item per bill that counts the pressure (instead of one new prompt per quarter) and offers 'Talk to <target>' (opens the negotiation conversation). Tests in tests/mind.test.js. Still repetitive and to be reworked: federal-dispute prompts ('Dispute with Washington over housing grants'), failed-bill prompts, group asks.
- Core loop slice 2: story 'Wait' mutes the same stage for three quarters (`sxMuted`, `s.mute`); whip notices are not re-posted for a bill within eight quarters of an answered one. 40-quarter legislator career inbox: 57 → 34 items. Verified: npm test 701/701, qa quick 0 findings, CI green on cb9e88b.

- BL-100 relationships (PR on `claude/careers-relationships`): `src/alliance.js` adds the cumulative/consecutive service record (`svTick`; `me.sv`), co-sponsorship (`b.cos`, V term `cosTerm`), mentorship/protégés (`me.al`), cross-party record and defeat fade as contest terms, and the endorsement slate (`wrSlate`, now from every chamber and the governors). Measured cause of the 84 -> 5 -> 0 ally collapse in the governor career: votes and favors have half-lives of 10-12 quarters and a governor has no chamber to renew them. Fix: leaving a chamber converts working ties into `bond` memories (half-life 80 quarters); `wrTies/wrReach/wrRound` keep the national network warm for a slot; executives receive summit, delegation and campaign-appearance asks (`wrAsk`). Tests in `tests/alliance.test.js`.
- BL-036/037: evidence gates reactions. `lgStory` returns an "Inconclusive" verdict when evidence is thin; `lgRemember`/`mdVuln`/`grpJudge`/`lawReview` scale by `lgConf`; this also clears `law.ledger-null`. Failed NPC bills are refiled by identified cause (`failCause`/`refiles`).
- Executive relinking: after a governor's election `setExec` now installs the player object itself; the earlier partial copy diverged from a reload in term-gap marks (`gz`), a latent term-limit difference, so the 33 save/load field differences were not all harmless. Regression test in `tests/alliance.test.js`.

## Session note (Freebuff, integrated candidate: packed saves restored, honest benchmark, 2026-12-05)
Benchmarked this branch against the pinned baselines `7615eed` and `a1d5240` with the same harness (`tools/perf-browser.js`, 200 quarters, OH/D/42), two interleaved passes. The first result looked like a 65 ms/quarter win (55-59 ms). It was not: `index.html` no longer loaded `src/pack.js`, `sv()` wrote plain JSON, and the q200 save (6.19 MB) was refused by localStorage - `rpsA` held 0 characters and `SVWARN` had fired. The "gain" was a save that fails immediately; a long career could no longer autosave in the default configuration.
Fixed on this branch:
- `src/pack.js` restored and loaded after `util.js`; `sv()` stores packed text from `SAVE_PACK_AT` up; `ld()`, `mnLoad()` and `slotMeta()` read through `slotRaw`/`slotText`; plain JSON still loads.
- `tests/pack.test.js` and `tests/packhard.test.js` restored, with the autosave test ported to this branch's `SVWARN`/`SVFAIL` contract.
- `tools/qa/lab/longcareer.js` reports the bytes actually stored, and the quota test sizes its simulated quota below the packed save so the failure path is still exercised.
Measured after the fix (interleaved, same harness): quarter p50 106.5-112.9 ms vs 120.9-122.4 (`7615eed`) and 115.5-121.6 (`a1d5240`); `render` 5.3-5.5 ms vs 17.4-19.3 ms (the painted Office banner is 663 DOM nodes instead of 3,795); `save` 85.5-93.0 ms and `tick` 14.5-15.1 ms, unchanged. q200 autosave is 984,880 characters and round-trips with no warning. p95 is worse (239-240 ms vs 159-209 ms): the first packed save at the 1.5 MB threshold is the spike, not investigated further.
No duplicate rendering: 17 player actions each call `render()` exactly once (same on `7615eed`). Dead declarations verified with a substring scan but not deleted, because this branch is under active edit: `profileOf`, `posGap`, `posDist`, `balNeed`, `balOk`, `campCal`, `me0`, `ctMootAll`, `sceneSvg`, `grDone`, `chambersMine`, `isPacked`, `pwJobTxt`, `gameplayStageH`. `swp()` (switch party) has no control anywhere - that is missing functionality, not dead code.
Pre-existing and not introduced here: `tests/review-crew.test.js` "citizen office, banner and active campaign use the same recognition value" and `tests/ui18.test.js` "the desk of a citizen renders..." fail on a clean `fb9ff15` checkout (both assert Office banner markup the visual pass replaced). This branch: 795 of 797 pass.

### Rebased onto `50dfb7b` (current `chatgpt/integrated-alpha`), branch `freebuff/alpha-storage-pack-v2`
The integration branch moved seven commits while this was measured; the missing codec is still missing on its head, so the fix was replayed there. Conflicts: `src/menu.js` only.
Same harness, 200 quarters OH/D/42, one interleaved pass of each tree (the machine was busy, so these are ranges, not a ranking): head `50dfb7b` p50 62.5/78.6 ms with `save` 37.2/48.6 (the refused write), head + fix p50 138.6/152.3 with `save` 113.0/120.8, `a1d5240` p50 120.0/166.0 with `save` 86.6/119.3, `7615eed` p50 128.8/115.8 with `save` 93.8/84.3.
What survives the noise: `render` is 6.8-7.3 ms on the head against 17.3-23.5 ms on the baselines (the painted banner), `tick` is 2-4 ms slower on the head (its newer systems), and the end-to-end quarter is inside the noise band against `a1d5240` once the save actually writes. Payload is comparable (`a1d5240` q200: 6,400,498 plain / 994,045 packed; head: 6,193,649 / 984,880), so the saved state did not grow. The head's own q200 autosave is 984,880 characters, 16% of a 5 MB quota, and reloads.
Full suite on this rebased branch: 797 of 797, including the two Office-banner tests that fail on `fb9ff15` (their newer commits fixed them).

## Session note (Freebuff, political intelligence, branch `freebuff/political-intelligence`, 2026-12-06)
- Audited why the automated career's legislation failed. Two causes, one agent one game. Agent: the script filed bills
  whose committee chair would never schedule a hearing and then refiled the same text (dominant `b.why` = `stall`). Game:
  the calendar gate read momentum, which decays 40% a quarter, so a bill its committee had just reported 32-1 with 74 of
  99 members leaning Yea was called abandoned two quarters later.
- `src/congress.js` / `src/office.js`: pressing a bill (meeting the chair, amendment, public campaign, reintroduction) sets
  `b.pressed`, which does not decay; the leader's urgency test and the chair's "not pressed lately" gate use it. The idle
  bill still dies (`tests/office.test.js` invariant preserved; new test in `tests/political-intelligence.test.js`).
- `src/sim.js`: `ideo` falls back to 0 when a config omits `ix` instead of becoming NaN (it silently poisoned polls and
  every election for a whole career). Regression test added.
- `src/drafting.js`: "Before you file" panel on the drafting desk — committee, chair, whether that chair would schedule a
  hearing today, members leaning Yea vs needed. Read-only, uses `chairOK`/`V`, consumes nothing.
- New QA tooling (no game state edits): `tools/qa/lab/intel.js` (reads the chamber model before filing, targets persuadable
  members, learns from `b.why`), `career-audit.js`, `npc-audit.js`, `tools/qa/play/career-browser.js` (whole careers through
  the real interface), plus `strategist`/`strategist-citizen` in `tools/qa/play/strategies.js`.
- Measured (OH/D, seeds 3/8/12, 40 quarters): `strategist` 15 laws of 23 filed, 12/15 elections vs `legislator` 1 of 42,
  9/15; campaign cash 18-57 instead of 0. Browser: 24-quarter natural career, 2 laws, 3 wins, 332 actions, 0 errors; labelled
  controlled U.S. House career, 2 federal laws, 0 errors.
- NPC autonomy (48 quarters, player idle): 161 new NPC bills, 13 laws, 121 sponsors, 56 NPC-to-NPC deals. Open: NPC output in
  the U.S. House (1-2 laws per 12 years), favors almost never repaid (0 of 97), browser citizen start lost four races.
- Fixed a pre-existing test-harness bug: `tools/qa/lab/provenance.js` glued an absolute temp path onto ROOT (only failed when
  the temp directory was on another drive).
- Verified: `node --test tests/` 841/841; `node --test tests/political-intelligence.test.js` 10/10.

### Session note (Freebuff, political intelligence, second pass, 2026-12-06)
- Pressing a bill is now a two-quarter window (`b.pq`), not a permanent flag: a press buys the quarters in which a
  hearing or floor slot can be arranged, then it lapses. Older saves that carry only `b.pressed` keep the old behavior.
- NPC favors were keyed backwards (`{c: debtor, d: creditor}` searched as the mirror image), so 0 of 97 autonomous
  favors were ever repaid. Now: correct lookup, the sponsor's whip round starts with a debtor, a collection pass calls
  debts in on bills the creditor supports, and the roll call settles them (`favSettle`). A broken debt makes rivals,
  costs integrity and reaches the press. Measured: 381 debts made, 64 collected (17%), 5 broken over 3 seeds/48q;
  seed 8 NPC audit 34 repayments where it was 0.
- A bill that passed one chamber now gets a named carrier there (`carryPick`): a member who supports it, committee
  membership first, with a player choice among up to three. A committee carrier can talk a hostile chair into a
  hearing (`carryVouch`); one who is not on the committee cannot.
- The executive now names its price for a signature (`signAsk`/`signAct`): the cheapest amendment that moves the bill
  toward the executive, paid for in policy, honored by `execStep`, voided if the bill is rewritten. No conditional
  signature; a veto can still be overridden.
- Browser citizen career now wins office: the driver never bought field organization and never started community
  projects (its story choices matched prose, not actions). Seed 12: lost 2028, elected county party chair, lost 2030,
  won the seat 2032, re-elected 2034, 427 actions, 0 errors.
- New QA: `tools/qa/lab/favor-audit.js` (debt creation, collection, breakage per seed). Full suite 846/846.

## Political intelligence, session 3: congressional productivity (2026-12-06)

- Found the cause with a new probe, `tools/qa/lab/congress-funnel.js` (stages per chamber plus a cause for every
  death). Over two 10-year careers the U.S. House introduced 105 NPC bills and passed only 7 into law; the queue was
  never full, but 41% of filings were skipped because the same thirteen bill templates were already law or moving.
- Thirteen more bills (broadband, community schools, child care, small-business and sales-tax relief, rent
  stabilization, public-housing renewal, regulatory relief, border security, defense readiness, trade enforcement,
  open markets, legal immigration), each scored by the problem it answers in the real model. They form a **reservoir**:
  the original thirteen keep first claim and every shared random draw, so no seeded outcome elsewhere shifts; the wider
  set is used once the standing titles are all in force or moving. `genBill` also enforces jurisdiction (the `hard` set
  and a per-template federal/state tag) instead of only receiving it, which also closes the old fallback that could file
  a justice bill in Congress.
- The majority leader can now place the majority's own bill directly on the calendar after a chair refuses it twice,
  when a majority of the chamber supports it (Senate Rule XIV in practice; sources in the research note). The bill still
  has to win the floor and the leader still decides when it is called up. A minority bill is unaffected.
- Measured after: three 12-year careers produce 31 U.S. House laws (was 3.5 per 10-year career), 30 State House and 33
  State Senate laws; the Senate still kills House bills in committee or by filibuster under divided government.
- Full suite 850/850. Stored reference careers regenerated. One energy test's price comparison moved from 24 to 20
  quarters because the two seeded worlds were diverging through endogenous local legislation, not through the cap.
- Every bill that crosses chambers now gets a floor manager there, not only the player's: an NPC bill arriving in the
  Senate is taken up by its best-placed supporter (committee membership first), whose standing is what can win a hearing
  from a hostile chair. Seeds 8/12 over 12 years: Senate laws 7 → 12, with the full suite still green.
- Obstruction has a cost: a majority-party committee chair that holds up a bill most of the chamber supports loses
  standing with colleagues on its own side, and the chamber hears about it. One refusal costs nothing; a second does.

## Political intelligence, session 4: whipping the second chamber (2026-12-06)

- The floor manager now whips the chamber the bill passed into (`carryWhip`). Each quarter, before the leaders count, the
  member carrying a bill on the calendar asks up to two colleagues within reach of a yes, starting with anyone who owes
  them a favor. A commitment is stored in `b.cmt`, where every other vote commitment lives, so `V()` reads it like any
  other deal; a collected favor is marked and settled by the roll call itself (`favSettle`), and a member who refuses the
  ask keeps the debt. Deterministic (`hs`/`hn`), bounded to two asks per bill per quarter.
- The first version whipped at the floor vote and changed nothing: the leader had already decided the bill had the votes
  when it was scheduled. It now runs at the start of `procTick`, so the manager's commitments are in the tally the leader
  reads. A/B on the same seeds, 48 quarters, player idle:

  | seed | NPC laws without the whip | with the whip | of which U.S. House |
  |---|---|---|---|
  | 3 | 28 | 32 | 3 → 7 |
  | 8 | 42 | 39 | 13 → 16 |
  | 12 | 31 | 34 | 8 → 9 |

  Across the three careers: 101 → 105 laws, the U.S. House 24 → 32, the State Senate 33 → 36; the U.S. Senate moved
  against the trend (15 → 11) because its bottleneck is the filibuster and the companion rule, not floor whipping.
- Fixed a real attribution bug from the previous session: the obstruction record was written with `remember()`, which
  stores a member's memory of *the player*. Colleagues were therefore losing standing with the player because a committee
  chair had blocked a bill. The record now belongs to the chair (`m.bot`), the sore colleagues carry it in their own
  career record (`chron`), and `leadSc` and committee assignment weigh it (−2 per record for leadership, −2.5 for a
  chair), so a serial bottler can lose the leadership or the committee at the next election. Nothing is written to any
  member's memory of the player.
- Full suite 854/854, including two new tests (the whip round and its favor, and the obstruction record costing a
  leader the job) and a rewritten obstruction test that now asserts the player's standing is untouched.


## Simulation lane review 1 (Claude 1, 2026-12-06) — see `docs/research/sim-fiscal-fed-review.md`
- Fixed: Fed chair is read after the handover (`macro.js`); state balanced-budget shortfall no longer erased (`economy.js`: cut booked in-quarter, capped at 25%, residue stays as arrears retired over four quarters; `exec.js`/`courts.js` draws no longer clamp the reserve at 0); dead `||true` removed from `recentTitles` (`fiscal.js`, behaviour unchanged). Tests: `tests/sim-lane-fiscal.test.js`. Matched-seed tool: `tools/sim-matched.js`.
- Open: F-2 arrears carry no interest/rating cost; F-3 `genBill` reservoir loop ignores `recentTitles` exclusions (politics lane, ~14 federal / ~30 state repeated titles per home state in 80 quarters).
- Arrears consequences (2026-12-06): late-payment interest 12%/yr on unpaid bills, rating from (arrears + bonds)/revenue, GO bond recovery with market closure, budget card shows rating and bond service (`economy.js stFin/stCredit`, `econui.js`). Optional state fields `bd/by/arq/cg`; no save bump. Fed chair reappointment (`macro.js`, `n.fsd`, `G.fed.tm`). See docs/research/sim-fiscal-fed-review.md sections 5-6.
- War powers (2026-12-06): deployments open a 60-day clock, quarterly upkeep through the federal ledger, an authorization vote by individual members (beliefs, party, crisis), oversight and bounded funding trims when unauthorized; AI Presidents ask only when the count is there (`foreign.js` `wpVote/wpAuthorize/wpStep`, `docs/research/war-powers.md`). Optional story fields `dq/wp/wpd/vote/def`; no save bump.
- Fed Senate consent (2026-12-06): reappointment and replacement now go to a real 100-member Senate roll call (party, nominee extremity, per-senator hash); a held floor leaves the sitting chair as chair pro tempore (<=3 quarters); no rnd() use; see docs/research/sim-fiscal-fed-review.md section 7. Simulation lane browser check: `node tools/sim-ui-check.js`.
- Macro transmission (2026-12-06): `OKUNK` 2.2 -> 6 in econ.js so the national output gap reaches state labor markets at Okun-law strength (impulse response: unemployment peak +0.4 -> +1.56 per 4-point gap; real GDP trough -0.6% -> -2.6%); growth sd 0.6 -> 0.97, unemployment max 7.0 -> 9.8%. m14 counterfactual test now asserts drug prisoners (the law's own effect). Recession label now follows measured output and unemployment (`natRec`: 24% of quarters, 7.9 episodes per 40 years; U.S. 14%, 6.4). Open F-6: inflation never exceeds 3.7% (no stagflation). `node tools/sim-macro-irf.js` reproduces the measurement.

## Political intelligence integration onto alpha (2026-12-06)

- Current alpha had none of the electoral-competition fixes: `recruitSeat`, `willRun`, `natTide` and `incHold` were missing
  from `src/contest.js`, so a first-time candidate was still placed against whichever seat had the nearest lean. Ported the
  electoral subset onto alpha (contest/campaign/candidacy/career) without the later legislative work; `mdVuln` already
  existed there.
- Same audit command on both trees: citizen strategies went from 5/12 and 4/15 elections (0 laws) to 10/12 and 11/14 (8
  laws), with a State House seat on every strategist seed. The browser career on seed 12 now wins in 2030, is re-elected in
  2032, loses the 2034 midterm and wins again in 2036, where alpha lost five straight races.
- The shifted election sequence exposed BL-004 on alpha: a first-chamber floor amendment left the filed text unchanged, so a
  second-chamber twin survived the companion rule. `afterPass` now compares the incoming bill's filing text as well.
  Alpha suite 865 pass, 0 fail.

- Integration defects QA-fde3cf / QA-59ac08 (2026-12-06, #113 head 1fb4e13; `docs/research/seat-and-bill-integrity.md`): the player's contested seat holder can no longer be moved up/appointed before the count (`contested()` in campaign.js, used by `nominee`/`mdChallenger`/`mdSucceed`); `applyContest` resolves the seat's current occupant (`seatNow`); `intro()` uses `liveTwin` like every other filing path; `mergeTwins` also consolidates the player's identical bills (the player's bill is never set aside for another sponsor's). Tests: `tests/seat-integrity.test.js and tests/bill-integrity.test.js`.

## Gameplay correction sprint (Claude 1, 2026-12-06/07) — see `docs/research/npc-electoral-calibration.md`, `docs/research/macro-shocks-calibration.md`
- Merged `chatgpt/integration-gate` (#113) into this branch: one copy each of the already ported repairs (bf6263c, e3b3a1a, f96da5f1); conflicts only in `story.js` (comment) and this file.
- QA-9720bf: `provNear` (sim.js) — provisions that differ only by amounts within 1% are the same measure; `liveTwin`, `mergeTwins` and the companion rule use it. Not adopted: two-significant-digit rounding (bucket boundaries, merges up to 5% at four digits). Matched careers: 5 near-twin pairs and 1 same-title law pair before, 0 and 0 after. `leg.credit` now counts credit per enacted bill.
- Senate reconciliation needs a budget provision in the bill as filed (a grant added to win cloture turned a defense bill into a grant-only law; found by `cloture-negotiation.test.js` on the merged tree).
- NPC chamber elections: local noise 1.6 -> 3.0 (incumbent defeats 1.8/1.6% -> 3.3/3.4% against 3.9% real); macro: supply-shock pass-through and demand-shock sd recalibrated (inflation response to an energy spike +0.2 -> +1.3 points; falling-output quarters 7% -> 11%).
- Primary defeats name the measured terms that separated the player from the winner.
- Known/observations: the automatic six-quarter call-up (`b.cal>=6&&all>=.6`) was removed outside the U.S. House by the discharge-petition change; bots that file and never press a bill now enact nothing (0 of 66 on four matched careers; 25 of 62 with the call-up). `tests/autosave.test.js` "IndexedDB load does not read an older slot" fails on `chatgpt/integration-gate` itself (`SB.store.forget` missing in the test's store stub). The QA climber strategy never switches races because it only climbs when no campaign is open, and the game opens the seat campaign every cycle (QA-1ed701 is a harness artifact: with the switch the same seeds reach Governor, Senate and President in 20 years on CA).

## Courts/Justice port and Executive design lock (Claude 1, 2026-12-12)
- Ported the Courts/Justice work of #180 onto the combined candidate (#192) without its Executive-tab header (`adminStripH`), which a plain merge substitutes for `heroH`/`executiveBriefH`. Engine: single ±.2 philosophy band, phantom-vacancy fix in `ctBench`, filed-conviction share `J.cf` with 10-field history rows (older 9-field saves load and normalise), court decisions filtered by jurisdiction.
- Orphaned judicial nominations: `ctBench` closes a pick-stage judicial nomination whose appointing office the player no longer holds, so a lame-duck vacancy cannot empty the bench (`tests/courts-orphan-nomination.test.js`).
- Design lock: `tests/executive-design-preservation.test.js` renders the real Executive tab for governor, president and legislator and compares the accepted element skeleton (hero, Administration priorities brief, four cards, their anchors) with negative controls; `tools/qa/executive-design/browser-lock.js` (workflow `executive-design-lock`) checks the rendered page in Chromium at 1280x720, 1440x900 and 1920x1080 (visible hero and brief, order, 24 px targets, each button brings its section into view, no page errors) and fails if deleting the hero is not detected. Both fail on a plain merge of #180.
- Known limitations: Courts/Justice headers use 9.5-10.5 px labels (the baseline has none below 11 px); nominee announced age can differ from seated age; a 50-50 confirmation fails with no Vice President tie-break; the court backlog has no attrition on some seeds; crime reacts too strongly to recessions; the single-level jurisdiction simplification is not yet written up in `docs/research/`. The Executive tab shows the generic page banner above its own hero (accepted design from #192, unchanged).

## Consolidated successor: #204 + #205 + #215 (Freebuff independent review, 2026-12-13)
- `freebuff/successor-204-205-215` merges the frozen accepted #204 (`7bcdea6c`) with #205 (`82aab164`: guarded career imports, bounded file reads, constrained offline packaging) and #215 (`c73cde1e`: the #201 Courts/Justice port resolved onto #204, plus FBI 2024 / PPI-BJS 2024 state baselines). No file was touched by both deltas: 57 files, +1798/−108, no deletions; `src/exec.js`, `src/screens.js`, `src/exdesk.js`, `index.html` and the Legislature modules are byte-identical to #204.
- Excluded in full: #206's delta over #215 (`src/courts.js` judicial selection and mandatory retirement, `src/exec.js`, `src/govui.js`, `src/screens.js`, `docs/research/courts.md`). `SELN`/`ctSel` are absent. The nominee-age change goes with it because it is coupled to the retirement recalibration.
- Save compatibility: `SAVE_VER` stays 11. The added justice fields are optional and read with fallbacks (`J.mc||{...}`, `J.si||1`), 9-field `jx.h` rows normalise to the 10-field series, and `tools/qa/save/old-save.js` loads the legacy save with `districtAfterLoad:1`, `loadDiffs:0`, `quarterTwelveDiffs:0`.
- Full suite on the merged tree: 1424 / 1424 pass, 0 fail, 0 skipped (199.0 s). Six careers `accepted:true` (CA 4/4/4, OH 1/1/1); Legislature M1/M2 with injected-fault recovery, TX 435 seats `overflow:0`; Executive parity 22 captures a side, polish 343/343 `fails:[]`; opt-in and resilience `rejects:[]`; design lock 6 renders; save gates `rejects:[]`, `duplicates:[]`, `savedStable:true`; package acceptance 6/6 (593 entries, offline restart with identical save). Evidence: `QA/screenshots/successor-204-205-215/README.md`, `QA/screenshots/courts-justice/`, `QA/screenshots/art-executive-polish/`, `QA/screenshots/art-executive-optin/`.
- #204 L-1 closed by regeneration: the four `art-executive-polish` records now come from one instrument on one machine (ribbon 91, dock 649, fold 558 at 1280x720), so the 91-vs-104 and 558-vs-545 split is gone. N-1 is recorded as a dated platform note in `QA/screenshots/consolidated-candidate/README.md`.
- Known tooling limitation (pre-existing, archive code unchanged from #204): `tools/package.js` builds the zip with `tar.exe -a`; under Git Bash `tar` is GNU tar, which ignores `-a` and writes a tar under the `.zip` name. Run the packaging gate with `C:\Windows\System32` first on `PATH` (bsdtar).
- Note: the suite rewrites `QA/screenshots/save-integrity/nominee-browser.png` and `.visual/polish-*`; the committed copies are the post-run state, so a fresh run leaves no diff.

## Political acceptance review and tooling port (Freebuff independent review, 2026-12-13)
- Reviewed #217 (`d6b75b63`) against `53d2620b`: accepted in substance. The frozen six-case judge is byte-for-byte preserved (`49ee215f`), and the public gate now requires evidence integrity, a signed outcome, all ten capabilities and the contract. Independently reproduced 80/80 focused tests, 81/81 damaged-evidence controls (35 false successes and 13 false defeats eliminated; identical `challenges.json`), 12/12 consistent holdout careers (7 signed, 5 defeats), 0 changes in the 36-case replay, and the candidate's own CA passes / OH 8 veto defeats.
- The candidate's red career gate and two suite failures are inherited from the #206 base: its `src`/`assets`/`index.html` are identical to the base, the frozen judge also returns `political-defeat` for all three OH rows, and both failing tests (M14b public-plant ledger seed 10; advisor prompt 1,849 characters) fail identically on `53d2620b` and pass on #216. #217 adds tooling only; neither fixes nor worsens them.
- Ported the verified tooling onto `freebuff/tooling-hardening-217` (`52ee4af0`, base #216 `44290682`): 19 files, 12 from the candidate plus the tooling-only prerequisite at `53d2620b` (`measure.js`, `plan.json`, `policy.js`, `run.js`, `political-shadow.test.js`, five fixtures). No `src`, asset, workflow or save-version change; excluded all #206 gameplay including judicial selection and retirement.
- Verification on the ported revision: 80/80 focused tests, 81/81 controls byte-identical, six original careers `accepted:true` (all consistent, signed, 10/10 capabilities), full suite 1,477/1,477 pass, 0 fail, 0 skipped (183.6 s). The predeclared holdout correctly refuses to run on this gameplay tree because its registered base is `53d2620b`; it was not re-registered. Evidence: `docs/political-acceptance-217/README.md`, `verification.json`, `career-interface.json`, `hashes.txt`.

## Desktop gameplay quality and career depth audit (Freebuff, 2026-12-13)
- Base: #229 at `e6448746` on `freebuff/desktop-successor-228`. `SAVE_VER` stays 11; no saved shape changed. Evidence: `docs/desktop-gameplay-audit/README.md`.
- **Lost primary shown as a live candidacy (fixed).** Natural career `networker VT D 161`, 2034 governor race: after the primary loss the Elections tab read "On the ballot: Governor — Filing is behind you; the campaign below decides the result", offered "Withdraw from the race", and the office grid offered a "Not seeking re-election" card that would have written `G.me.nr` for the next election. `src/candidacy.js` now renders a truthful campaign-over card on `filedH`, `detailH` and `candCard`, hides the withdrawal/sit-out cards, and keeps the live path unchanged. Tests: `tests/election-lost-primary.test.js` (7).
- **Payroll trap (fixed).** After a lost primary `campTick` kept charging staff salaries while `hqHire` refused every change ("Staff changes require an active campaign"). Releasing staff now needs no live race; hiring still does and says so (`src/career.js`). Same test file.
- **Poll instrument (fixed).** `tools/career-bench.js` recorded a general-election poll as the player's own share after a primary loss: 18 apparent "sure-thing losses" (up to 84%) were all primary losses. It now records `mine`, `res`, `held` and `cash`, so a probe can separate a lost primary from a lost general and measure poll error. Replaying `climber VT D 159` (U.S. House 2028) proved the cause.
- **Federal QA play (fixed).** The `congress` career filed 0 of 16 drafts because it prefixed text with "Federal."; the draft desk correctly rejected the unparsed provision. The chamber already comes from the office held (`introOpts`), so the strategy now files plain text and a holdout test requires a federal bill to be filed.
- **Independent holdout.** `tests/career-holdout.test.js`: five held-back careers (seeds 301-305; OH/TX/NE/KY/VT; `cautious`, `chaos`, `idle`, `statesman`, `grassroots`) assert no exception, never two offices at once (with a live negative control), campaign funds never negative, every election-night record a win or loss, a real displayed age, a measured ladder, and that passive play is not ejected from every office. A held-back seed also replays exactly.
- **Measured, no defect.** 30 natural careers x 120 quarters: 0 crashes, 0 exceptions; 14 State House, 7 U.S. House, 3 U.S. Senate, 2 Governor, 2 President, 2 State Senate at quarter 120; the funnel's dominant blockers are the election window, petition signatures and the filing fee. Inbox peaks at 8 open decisions, 0 older than eight quarters. 160-quarter browser profile: p95 wait 269 ms (limit 1,000), packed growth 324 Ki/100 q (limit 1,200), 9/9 exact autosave restores, cold loads 140/72/62 ms, worst tab render 41.5 ms, 2 long tasks (worst 112 ms), 0 findings, 0 warnings. The autosave is 80% of the wait and grows with retained history; it is the part to watch, not the simulation.
- **Contract.** The accepted six-career contract is unchanged and still `accepted:true` (CA 4/4/4, OH 1/1/1).
- **Gates on `5b6de4d3`.** Full regression **1499/1499** pass, 0 fail, 0 skipped; six-career contract **`accepted:true`** (CA 4/4/4, OH 1/1/1) at that revision; 160-quarter profile 0 findings and no limit broken.
- **Open.** 200-quarter profile; more states in the holdout; poll calibration is measured, not tuned. No GPU workload, merge, release, spending or mobile work.

## Player experience and immersion pass (Freebuff, 2026-12-13, `freebuff/player-experience-232`)
- Base: PR #232 at `9dccaf98`. `SAVE_VER` stays 11 (`a.rej` is an optional field); no artwork, electoral weighting or career-progression code touched. Evidence: `docs/player-experience-232/README.md`.
- **New empirical instrument.** `tools/qa/experience-audit.js` plays eight careers (336 quarters) and measures the text a player reads: decisions with no "why", generic one-word resolutions, asks with no stated stake, items that expire unanswered, dead bills with no reason, repeated headlines and letter bodies. It found the defects fixed below before any of them were guessed at.
- **Feedback and context (all fixed, one test each in `tests/experience.test.js`).** Whip requests state the standing (Yeas, needed) and rotate three accounts; hearing objections name the leading objector, party and quote; "Proceed to markup" states the next step and the vote it needs; dropping a lost bill states the record cost; career milestones get their own headline; constituent letters have three variants per issue; a debate briefing says when its effect shows.
- **Executive confirmation.** A rejected nominee's news names the blocking member and party, and a post refused twice says so with its own headline (`a.rej`, cleared when the post is filled). A brief attempt to shorten the retry delay shifted the seeded stream and broke four tests that pass on the base; it was reverted, and only presentation changed.
- **Elections screen.** A citizen with no chamber seat no longer gets an empty bordered card (`ladderH`), and a player who has not filed is told the filing window and its remaining quarters instead of "You are not running this cycle".
- **Measured.** Generic one-word resolutions 43 → 0 (3.5% → 0 of 1,235 decisions); decisions without a "why" 0; asks without a stake 0; dead bills without a reason 0; 0 errors over 336 quarters. Graphical careers in Chromium from `file://`: Ohio office path 16 quarters (310 actions, 0 failures, 1 law, state House → U.S. House) and citizen path 24 quarters (398 actions, 0 failures, lost 2028, county chair, seat in 2030 and 2032). Screenshots `qa/screenshots/intel/exp-office-2/` and `exp-citizen/`. The earlier dim captures were the 0.3 s `.view.fx` fade; the helper now waits 360 ms.
- **Open.** Press-feed template repetition (25 identical NPC headlines per 336 quarters), the interest-group position paragraph, a pass on the 63 unanswered decisions, and an owner visual review. No spending, merge, release or mobile work.

## Desktop experience integration and immersion (Freebuff, 2026-12-13, `freebuff/desktop-experience-233`)
- Base: #233 at `a8b20bd8` (on verified #232 `9dccaf98`). Branch `freebuff/desktop-experience-233`; code commit `76ea7f05`. `SAVE_VER` stays 11 (optional fields only). No artwork, portrait, mobile, spending, merge or release work; `claude/political-strategy` untouched. Evidence: `docs/desktop-experience-233/README.md`.
- **#231 evaluated, then partly adopted.** Credibility guard rail (promise record weighs on firm commitments and co-sponsor asks) integrated: no random numbers, no saved field, all gates pass. The legislative-record election term was **not adopted**: with it always on, the mandatory macro balance test failed at 19.2% of quarters with falling real output (160 of 832; limit 19%, norm ≈13%) while the six-career interface gate still returned `accepted:true`. The term changes who wins office and therefore which laws reach the economy. It now lives behind the unsaved `ELX` experiment switch (default 0 = shipped rules), with tests for both states and the measurement recorded in `docs/research/political-strategy-audit.md`.
- **63 unanswered decisions resolved as feedback, not silence.** The audit now records each expiry's kind and stated outcome: 37 story asks and 5 story files close by design; 21 were choices the player could miss. Every kind now states its own true default (a missed vote is "recorded by the roll call", a missed objection "the chair goes ahead"), "Passed without action" is gone where the chamber did act, and decisions appear in the advance-time digest. Final audit: 63 expired, **0 with no stated outcome**.
- **News and group voices.** Deterministic rotation for court filings, injunctions, rulings, federal and state law passage, governor budgets, ethics probes and White House attacks; governors speak at most once per eight quarters. Interest-group positions have three accounts that name the bill and say what the group will do at the roll call. The repeatedly printed phrases "Lawsuit challenges", "Judge allows", "upholds", "Federal law:", "Ethics probe" and "unveils a budget" no longer lead the audit's repetition list.
- **Promises through recorded floor votes.** `tests/promise-votes.test.js` (5 tests) drives real roll calls: Yea keeps, Nay breaks, Not Voting leaves open, Present satisfies neither, a bill decided without a recorded vote leaves it unresolved with the reason. Found and fixed a precedence bug in `pledgesDue` that voided live promises whenever any bill was archived, and voided promises had no reason.
- **Immersion from existing systems.** History → *Your word* lists the last six promises with status (Kept/Broken/Open/Unresolved), dates and reason, tying each vote promise to the roll call that judged it. No new saved state.
- **Gates on `76ea7f05`.** Full suite **1,554/1,554** pass, 0 fail; six-career contract **`accepted:true`** (CA 4/4/4, OH 1/1/1) at that revision; `audit-m16` 0 errors, 0 defects, 0 overflow; experience audit 8 careers / 336 quarters, 0 errors, generic resolutions 0, decisions without a why 0, asks without a stake 0, dead bills without a reason 0.
- **Open.** Owner review of `ELX 1`; human play of the story screen's expiries; a newsroom pass for the remaining similar-grammar headlines ("@: @" is one line per law, not a repeat). No merge, release or spending.

## Desktop integration from #242

Use docs/development-toolkit-expansion.md for the roadmap and docs/dev-toolkit/README.md for the advisory index and deterministic replay. Only replay reviewed, trusted game source and named scenarios. A VM context is not a security boundary. Historical captures require a full clone and a commit ID. Capture provenance includes the ordered scripts and both catalogs. Historical report files from #245 describe their original inputs.

The desktop-next-1214 lane schedules the unchanged 109 jobs from measured #242 durations. Only durations are reused across commits. All four workers and the assembly must agree on the case digest, seed and timing profile. The existing execution contract checks revision, attempt, runtime, scope and every job result. Retire or remeasure the timing profile if the full case inventory changes. Do not use toolkit rankings to skip acceptance.

## Graphics Recovery 08 — consolidated comparison V2 (Freebuff, 2026-12-15, `freebuff/graphics-comparison-v2-1215`)
- Base: exact #271 release `492597cce11ba748ed824009bbaba12601126968`. Reused the #271 comparison builder/switcher/packaging pattern on an isolated branch; no merge, no spending, no engine/mobile work, no source-branch edits. Game comes from #264 with #267 campaign fixes; exact #273 Elections refinement `f8247bdd`; exact #274 Legislature reconstruction `b24a51ba`; #272 Executive excluded pending an exact released revision and independent review; FB2 election night stays separate. `SAVE_VER` stays 11.
- **V2 package.** Five design groups (Opening, Navigation, Elections, Press, Legislature) in the Designs dialog (Alt+G / footer / title button) and gallery presets: suggested dark (Chamber/Ledger/Elections C/Print/Legislature A), Civic (A/A/A/A/A), Studio (B/B/B/B/B), Original (all original). Legislature offers Original/M1/M2/A/B. New preview namespace `republic.compare06.*`; normal saves untouched; explicit Designs → Import previous preview save copies `republic.compare05.*` slots without auto-loading or deleting them. Single-extraction ZIP with `START HERE.html`, `Game/`, `Screens/`, `SOURCES.json`, `MANIFEST.json` and `READ ME.txt`.
- **Integration fixes.** Applied #273's `electionsBannerH()` case on top of #274's `src/menu.js`, so original Elections drops mismatched campaign-hq art while #274 Legislature hooks stay intact; the built copy applies the #274 `legRecoveryView` and comparison Elections dispatch together. Build-time Legislature optimization in the packaged `src/legislature.js`: closed `.lgx-routine`, `.lgx-breakdown`, `.lgx-record-all` bodies load on native toggle via `LGX.openRoutine/openBreakdown/openRecord` (presentation/state unchanged; closed detail nodes 319→2, A/B initial nodes 1,587/1,675 vs M1/M2 1,865/1,861 and original 1,618). A/B full render remains ~12.5/12.9 ms vs original 8.7 ms (added panels layout/paint); build 0.8/1.1 ms, parse/layout 2.5/2.4 ms. Report is in `docs/comparison-1215-v2/legislature-perf.json`; no claim cost is eliminated.
- **Verification.** `docs/comparison-1215-v2/`: browser.json — 4 desktop sizes (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), new career portrait → Ohio legislator → quarter advance to primary, all preset switches with unchanged save, Fundraise slot, quarter advance Q2→Q3 with compare06 autosave, slot roundtrip, frozen #264 import exact match, export reload exact, explicit previous-preview import, 0 errors/remote requests, 24 axe scans 0 violations; mix.json — 102 render combinations, 0 overflow, stable save/quarter; engage.json — 5 Legislature designs, 203 seats, real votes, A/B filter/projection/amendment/talk/caucus/keyboard, Elections original/A/B/C real Fundraise/ad buy/lazy map/folds/no campaign-hq, 0 errors; timing.json — interleaved 1440 medians Elections/Press/Legislature original 4.8/2.0/5.6, ink 3.7/2.3/7.7, studio 4.0/2.4/8.4, dusk 3.7/2.3/7.7; legislature-perf.json — 60-sample profile. Captures visually inspected at 1280/1440 (screenshots saved under `dist/Comparison/Screens`).
- **Focused tests.** `tests/comparison-v2.test.js` (8 tests: preview vm namespace/import/presets, builder pins and hooks, gallery, bundle/verify contracts, evidence coverage) plus `tests/campaign-lifecycle.test.js` (14) → 22 pass, 0 fail. Full ~1,700-test suite and career holdout were not rerun on this isolated packaging branch; holdout remains blocked and untouched. No merge/release; ZIP SHA-256 and manifest revision are reported in the #63/#65 handoff.

## Graphics Recovery 10 — consolidated comparison V3 (Freebuff, 2026-12-15, `freebuff/graphics-comparison-v3-1215`)
- Base: exact V2 release `46a26c2a475d695bd3ae1c12295c306f1a5f65be`. Reused V2 builder/switcher/gallery pattern on an isolated branch; no merge, spending, engine/mobile work or production source edits. Game comes from #264 with #267 campaign fixes; exact #273 Elections `f8247bdd`; exact #274 Legislature `b24a51ba`; exact #277 Executive `7b908134` overlaid as `src/exgov.js` and `src/exgov.css` only (no #277 `career.js`/`office.js`), loaded after `exview.js` and before comparison `install.js`; `comparison-v3.css` loaded last. `SAVE_VER` stays 11. #272 marked superseded by #277.
- **V3 package.** Six design groups (Opening, Navigation, Elections, Press, Legislature, Executive Original/A/B) in Designs (Alt+G/footer/title) with presets suggested dark (Chamber/Ledger/Elections C/Print/Legislature A/Executive A), Civic (A/A/A/A/A/A), Studio (B/B/B/B/B/b), Original (all original). Executive stays synchronized with Settings and footer switches and turns `ST.ex2` off. New preview namespace `republic.compare07.*`; normal and `compare06`/`compare05` keys untouched; explicit Designs → Import previous preview save copies from either earlier namespace. Gallery: 7 scenes × 4 presets × 2 sizes + 5 Legislature + 3 Executive at both sizes = 72 images (+2 portrait captures). Single-extraction ZIP.
- **Fixes and optimization.** Overlay CSS at `max-width:1366px` puts the Elections campaign desk first (`order:-1`) so 15/15 campaign action buttons are above the command bar at 1280×720 for A/B/C, with #273 source untouched. Legislature keeps V2 lazy closed-detail loaders and adds `content-visibility:auto`/`contain-intrinsic-size:auto 340px` on `.lgx .lgx-panel`: 120-sample 1440×900 profile A/B full median 5.3/5.7 ms vs original 8.5, M1 13.4, M2 13.5; nodes 1,587/1,675 vs original 1,618. Actual pixel contrast audit across 18 Elections/Executive/Legislature screens at 1280/1440: 0 failures, minimum 5.14. FB2 night excluded pending a released fixed exact revision with independent security/QA review (#278 still draft at original head `1e80328f`; gate-closure branch only a claim commit at review time).
- **Verification.** `docs/comparison-1215-v3/`: browser.json — 4 desktop sizes/DPR (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), 4 new careers, portrait→Ohio legislator→primary, preset switches with unchanged save, Fundraise, real quarter advance with compare07 autosave, slot roundtrip, frozen #264 exact import, export reload, explicit compare06/compare05 import into compare07, 29 axe scans at 1280 with 0 violations, 0 errors; mix.json — 105 render combinations (96 base + 9 Executive shell×mode), 0 overflow/findings; engage.json — 5 Legislature designs (203 seats, real votes, A/B filter/projection/amendment/talk/caucus/keyboard), 4 Elections variants (real Fundraise/ad/lazy map/folds), Executive A/B real order Sign, bill Sign/Veto, Replace vacancy, Nomination, budget step, B tab arrow keys, purity, save roundtrip, read-only legislator, injected partial/whole fallback, 0 errors; timing.json — interleaved 1440 medians Elections/Press/Legislature original 4.7/2.1/5.0, Civic 3.5/2.4/3.5, Studio 3.7/2.5/4.3, Suggested dark 3.8/2.3/3.5; legislature-perf.json schema v3; executive-perf.json — 42 samples/mode governor fixture Original/A/B 3.7/2.7/1.4 ms, nodes 276/229/39, ≈9.19 MB heap; contrast.json — 18 screens, min 5.14, 0 failures. V2 ZIP preserved at 23,350,927 bytes and exact SHA-256 `e1c20818efbfa91b2bc7b14378902f09794ce5b91eb7c4002d21a25aa42ea37d`.
- **Focused tests.** `tests/comparison-v3.test.js` (9 contracts) + `tests/comparison-v2.test.js` (8) + `tests/campaign-lifecycle.test.js` (14) → 31 pass, 0 fail. Full ~1,700-test suite and career holdout were not rerun on this isolated packaging branch; holdout remains blocked and untouched. No merge/release. V3 ZIP path, size, SHA-256 and manifest revision are posted in the #63/#65 handoff.

## Graphics Recovery 12 — consolidated comparison V4 (Freebuff, 2026-12-15, `freebuff/graphics-comparison-v4-1215`)
- Base: exact V3 release `aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df`. Reused V3 builder/switcher/gallery pattern on an isolated branch; no merge, spending, engine/mobile work or production source edits. Game comes from #264 with #267 campaign fixes; exact #273 Elections `f8247bdd`; exact #274 Legislature `b24a51ba`; exact #277 Executive `7b908134` (`exgov.js`/`exgov.css` only); exact released #281 runtime delta `src/nightview.js`/`src/night.css` only (`c0f9bac6`), loaded after `hq.js`; `comparison-v4.css` loaded last. `SAVE_VER` stays 11. #281 developer preview tooling is excluded. Released FB2 security closure #284 (`79e732ca06a77dc5ec2020216ad8f72ecd5db10e`) is external to the package: it fixes the four inherited base test/tool CodeQL findings and changes no game runtime file; those fixed test/tool files are outside the ZIP and no production security clearance is claimed.
- **V4 package.** Seven design groups (Opening, Navigation, Elections, Press, Legislature, Executive, Election Night Original/A/B) in Designs (Alt+G/footer/URL) with presets: Suggested dark = Chamber/Ledger/Elections C/Print/Legislature A/Executive a/Night A; Civic = A/A/A/A/A/a/A; Studio = B/B/B/B/B/b/B; Original = all original. Night adapter sets `window.__NIGHT_VARIANT__` per draw and Original delegates to the shipped `nightH` unchanged. New preview namespace `republic.compare08.*`; normal and `compare07`/`compare06`/`compare05` keys untouched; explicit Designs → Import previous preview save copies any earlier slot and shows the real replace confirmation while in a career. Gallery: 4 presets × 8 scenes × 2 sizes + 5 Legislature + 3 Executive + 3 Night at both sizes = 86 images (+2 portrait captures); single-extraction ZIP.
- **Fixes and optimization.** Night focus-visibility fix in `install.js` scrolls a focused Night control into view after the shared modal focus path (tall final results opened fresh); overlay short-desktop CSS keeps presidential Night A final result and Continue above the 1280×720 command bar while #281 `night.css` stays byte-exact. `comparison-v4.css` moved `content-visibility:auto` from whole `.lgx-panel` details to panel bodies (`.lgx .lgx-panel > :not(summary)`) because whole-details CV removed off-screen panel summaries from Chromium AX; all direct summaries remain exposed, all 233/245 reachable focus stops visited, 0 CLS/layout shifts. 120-sample 1440×900 Legislature full median Original 8.2 ms, M1 13.1, M2 13.0, A 5.2, B 5.8 (p95 7.0/7.6 for A/B); nodes 1,587/1,675 vs Original 1,618; CV A/B render 7.6/7.7 ms vs 15.3/16.5 ms disabled. Executive A/B 2.9/1.4 ms vs 3.2 Original (nodes 229/39 vs 276). Contrast: 28 screens at 1280/1440 (Elections, Executive, Legislature, Night house/presidential finals), 0 failures, minimum 5.14.
- **Verification.** `docs/comparison-1215-v4/`: browser.json — 4 desktop sizes/DPR (1280×720, 1440×900, 1920×1080, 2560×1600 DPR 1.25), 4 fresh careers, portrait→Ohio legislator→primary, preset switches with save unchanged, Fundraise, quarter advance with compare08 autosave, slot/reload exactness, frozen #264 exact import, export reload, explicit compare07/compare06/compare05 import, 34 axe scans at 1280 with 0 violations, 0 errors, 15/15 Elections actions above bar at 1280; night.json — 10 real scenarios (seat win/loss, House win/loss, primary loss, uncontested, gov, Senate, presidential win/loss), Next/Skip/Continue, keyboard wrap/final Continue focus, render purity, save and next-quarter equality Original/A/B, 4 sizes/DPR no overflow, 30-sample medians house final 6.5/6.9/7.7 ms and presidential batch 4 6.2/6.2/5.3 ms; content-visibility.json — AX summaries, 233/245 focus stops, 0 CLS/shifts, enabled vs disabled; mix.json — 114 combinations (96 base + 9 Executive + 9 Night), 0 findings, stable save/quarter; engage.json — 5 Legislature designs (203 seats, real votes, projection), 4 Elections variants (Fundraise/ad/lazy map/folds), Executive A/B real order/bill/vacancy/nomination/budget/tab and fallback, 0 errors; contrast.json; timing.json — 1440 medians Elections/Press/Legislature Original 5.1/2.2/5.5, Civic 3.9/2.9/4.1, Studio 3.9/2.8/4.9, Suggested dark 4.6/2.5/4.6; legislature-perf.json; executive-perf.json. Captures visually inspected at 1280/1440.
- **Focused tests.** `tests/comparison-v4.test.js` (9 contracts) + `tests/comparison-v3.test.js` (10) + `tests/nightview.test.js` (8) → 27 pass, 0 fail. Full ~1,700-test suite and career holdout were not rerun on this isolated packaging branch; holdout remains blocked and untouched. #284 is released externally and fixes the inherited test/tool findings; no production security clearance claimed. No merge or release. V4 ZIP path, size, SHA-256 and manifest revision are posted in the #63/#65 handoff; V3 and V2 ZIPs preserved unchanged.

## CHAMBER 18 — V8 source-integrity correction checkpoint (2026-12-17, `freebuff/chamber-v8-1217`)
- Base: exact V7 `e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b` (#303). Claim `0174ab9833ff99a02efee91bc48322229e062856`; fix commit `9763f9d2ccf2667450a6cf47f4347a4d80287f68`. No production merge, spending, mobile or experimental rulesets.
- Reproduced hosted regression shard 3/4 (run 49925909848, job 153876801930): `tests/chamber-v7.test.js` hashed raw working-tree bytes; `src/lg-paper.css` is LF in Git so Ubuntu saw `9dcf9d89188e8bf2842ddeb09a91a1f749507f115b504a554a3d5a7f88cd2bf7` while the Windows CRLF expected value was `2d27f4c604940b63024746e73be5d66fd724beb7c1686424957f036b493acc2e`. All seven pinned entries had the same raw-byte dependence; the first assertion hid the others.
- Verified every pinned HEAD blob equals its upstream commit (#297 for lg-paper.css/ui.js/screens.js/ui3.css/ui4.css; #293 for menu.js; V7/V6 for index.html). Added `-text` attributes for the seven pinned sources, a canonical LF/Git-blob guard (`tools/qa/source-integrity.js/.json`), updated `tests/chamber-v7.test.js` and added `tests/chamber-v8.test.js` with LF/CRLF acceptance and corrupted-source, mixed-EOL, lone-CR, invalid-UTF-8 and wrong-blob rejection.
- Verification: focused 30 pass (chamber-v7, chamber-v8, shell-1216-unit, chamber-foundation, chamber-v6); LF export 8/8; CRLF simulation 8/8; corrupted copy failed 2/8 with explicit hash/blob errors; fresh Windows `autocrlf=true` clone and Linux-style `autocrlf=false` clone both checked out LF (`w/lf attr/-text`, SHA-256 `9dcf...`) and passed 8/8; shard verify 230 files. Evidence: `docs/chamber-v8/README.md` and `docs/chamber-v8/source-integrity-evidence.json`.
- Preserved: V7 ZIP unchanged (36,438,747 bytes, SHA-256 `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e`), V6/V5 ZIPs unchanged, Opening C lock, previous previews and saves (`SAVE_VER` 11). CH19 (`claude/chamber-national-hardening-1217`) remained at #301 head `a0b8577ee60a0455a6e707a6938f8d9ae90d0b80` without a published qualified patch, so no #301 successor was integrated and no full V8 package is claimed at this checkpoint.

- Hosted PR #305 (head 2b0f1f5b508263bb41ef36eeebf754868af2402f, run 49992446972): Windows, quick QA, desktop-package, inventory, Studio and regression shards 1/2/4 passed; all V8 guard tests passed on Ubuntu (shard 1 ok 63-66) and the V7 source-integrity test passed on Ubuntu (shard 3 ok 46); shard 3 had 384 pass and 1 fail, the frozen `tests/career-holdout.test.js:43` Node 22 failure, disclosed and untouched; hosted `test` gate is red only from that holdout.
## CHAMBER 25 — FINAL V8 PLAYABLE INTEGRATION (2026-12-17, `freebuff/chamber-v8-final-1217`)
- Base: exact V8 checkpoint `e18805c086e50fcbec8b33a98bfa426f17d65900` (#305). Integrated CH22 national-screen refinement from draft PR #309 (`055c5c4ba0ca571cbecc894db7a48113a9994a49`, no release marker): Economy wide layout/value labels, Justice attrition table, History keyboard navigation, Nation spacing; scoped files `src/natview.js`, `src/natview.css`, `tests/natview-hardening.test.js`, `tools/qa/chamber-16/a11y.cjs`, `tools/qa/chamber-19/interact.cjs`, `qa/chamber-22/`. Preserved V8 accessibility fixes and `.nv-b` scope fix; reverse checks now target exact CH22 blobs. CH22 QA selectors adapted to V8 accessible tile names.
- Verification: focused V7/V8/natview tests 35 pass; security/save/autosave/Executive opt-in 41 pass; desktop-design 9 pass; browser 4 desktop sizes, 84 screenshots, 71 axe scans, 0 violations/0 errors; contrast 88 screens 0 failures/0 errors; 200% zoom 60 screens 0 failures/0 errors; CH22 interactions 13/13; CH22 keyboard/zoom 17/17; audit-m16 no defects/overflow; shard verify 234 files. Review captures 20; Economy/Justice/History inspected.
- Hosted disclosure: PR #305 on `e18805c08` passed shards 1/2/3 and all other jobs; shard 4/4 failed only the frozen `tests/career-holdout.test.js:43` Node 22 failure (`passive and noisy play is not ejected from every office (1 of 5 hold one)`), so the aggregate `test` gate is red only from that holdout. PR #309 hosted shards 2/4 and 4/4 failed on the same holdout plus three stale evidence tests on its base; its natview tests passed. No gate was weakened.
- **Verified V8 ZIP:** `D:\Documents\Republic\Republic-worktrees\chamber-v8-final\dist\Republic-Chamber-V8-Final-1217.zip` — 38,243,420 bytes, SHA-256 `86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488`, manifest revision `3de1d4840793c3c0375c2f729e833a5b6eb2f183`, 784 payload files / 783 hashes / 162 screenshots; fresh extraction verify passed 783 hashes, 14 fields, Opening C lock, V7/V6/V5 preserved, CH19/CH22 national screens and interactions (exit 0). V7/V6/V5 ZIPs untouched. No production merge, spending, mobile or experimental rulesets.

## CHAMBER 29 — V8.1 playability integration (Freebuff, 2026-12-17, `freebuff/chamber-v8-playability-1217`)
- Base exact V8 final `156f6d1efd98c27453448afc173e7e9ff5dcf71f` (#314, manifest `3de1d484...`, ZIP SHA `86523598...`). Reviewed and integrated only the three scoped CH27 presentation corrections from draft #312 `fe31296817858cc228562f36752520ec03d3d9d2` (base `e18805c08`, no release marker): campaign task tiles, slim Legislature agenda, two-column Press wire/shorter masthead, plus 24 px name-link targets. CSS-only additions live in `src/lg-floor.css`; pinned V7/V8 sources, national screens and prior packages/ZIPs are untouched. Separate tooling `tools/qa/comparison-v8_1/` pins CH27 and records the integration; separate package and ZIP are built for V8.1.
- Independent guidance correction: #312 hid the Legislature guidance paragraph with `display:none` claiming it was repeated in the guide. Search of `src/help.js`, `src/encyc.js` and `src/screens.js` found the exact sentence only on the agenda card (the guide has related cautions, no duplicate). V8.1 keeps the paragraph visible and readable in the compact band; `tests/chamber-playability-1217.test.js` asserts exact text, display, visibility and size. Negative control at 1440×900: base tile text width 71.6–182.9 px/9 lines vs V8.1 301.4 px/2 lines; agenda 235.2→168.5 px, head 127.2→64.5 px, floor 549.2→482.6 px; Press 1→2 wire columns, lead bottom 856.1→750.5 px.
- Verification: focused 44 pass; extended security/save/autosave/opt-in/shell/a11y/UI/guide 116 pass; audit-m16 clean; shard verify 235 files; browser 4 sizes/84 shots/71 axe 0 violations/0 errors; contrast 88 screens 0 failures; 200% emulated zoom 60 screens 0 failures; actual Chromium browser zoom (`chrome.tabs.setZoom`) 36/36 rows across 4 sizes × 125/150/200% × 3 affected screens, 12 axe scans at 200% 0 violations; evidence in `docs/chamber-v81/`.
- P1/P2 author samples: `perf-desktop.json` warm p95 panel render V7 6.2/4.1/2.9/3.5, V8 6.0/3.0/2.5/3.1, V8.1 5.8/3.2/3.0/2.9 ms; 120-quarter `perf-browser-*` p95 V7 123.8, V8 126.3, V8.1 125.6 ms (autosave-dominated), Q100 JS heap 37.3–37.4 MB, no >10% regression; peak RSS and independence limits disclosed.
- Evidence on #63/#65/#311/#314 draft PR; hosted exact-head checks and inherited Node 22 holdout disclosed; no production merge, spending, mobile work or gate changes.

## CHAMBER 37 — V8.2 coherence integration checkpoint (2026-12-17, `freebuff/chamber-v82-coherence-1217`)
- Base: exact #318 head `3bdc07f2b96939666c4f3e64745ba74b1f03846b` (V8.1 package manifest `5cdabbf6`, ZIP SHA-256 `8a6de568...`). Reviewed #320 head `7329462a` (draft, no hosted runs/release marker, four tooling/test files). Separate `tools/qa/comparison-v8_2/` and `dist/ChamberV82/`; V8/V8.1 tooling, production `src/`, saves and frozen V7/V8/V8.1 ZIPs untouched.
- Integrated qualified CH34 overlay: Office column balance + whole-sentence/clamped paper excerpts under foundation; optional painted national A/B headers using only existing approved plates; default national remains original in every preset. Independent correction: Energy painted band/pictogram offset 78→86px so the title clears the pictogram under 2560 auto-zoom (found 1.6px overlap in V8.2 comparison). Unique V8.1 Legislature guidance preserved visible.
- Evidence `docs/chamber-v82/`: focused 49 pass; audit-m16 clean; shard verify 236; browser 4 sizes/84 shots/71 axe 0 violations/0 errors; matched V8.1-vs-V8.2 comparison 72 shots, 0 failures, 0 new axe; contrast 88 screens 0 failures; 200% emulated zoom 60 screens 0 failures; actual Chromium page zoom 60/60 rows, 20 axe scans 0 violations; P1 identity fix (distinct SOURCES/schema/CH27/CH34/overlay hashes) + action-to-visible latency (p50 ~33.3 ms); P2 raw 120-quarter results. No production merge/spending/mobile; author evidence only.

- CH58 (V8.4.2 overlay, default off `?ch58=on`): fixes creator 200% label wrapping/step-bar spacing, Press edition ordinals, Executive concatenated case names and Drafting action row under the footer. Evidence in `docs/ch58/`; tooling `tools/qa/comparison-v8_4_2/`, `tools/qa/ch58/`. Open: real 125/150% zoom, shell `.dec` label mismatch, Designs preset contrast.

## CHAMBER 61 — CONSOLIDATED DESKTOP VISUAL COMPARISON (Freebuff 1, 2026-12-18, `freebuff/chamber-integrated-visual-review-1218`)
- Base: exact #345 `a78f29c4c2ed89e3c5971a58f9f09607d7660eee` (V8.4.1 #337 `4be6ae7b` + CH58). Separate default-off package `tools/qa/ch61/` built over a copy of `dist/ChamberV842` -> `dist/ChamberV84Consolidated`: frozen CH57-R1 People/catalog v2 (`c2f810be`, 60 portraits, 12 identities) and CH56 Elections/Office (`1c0d01e1`) layered over CH51+CH58; production `index.html`, `src/`, v1 catalog and gates unchanged. Overlay copies hash-verified against exact source pin blobs; conflict gate rejects missing anchors, collisions and overwrites.
- Explicit conflict: CH56 Elections views compete with inherited V8.4.1 CH19 Elections preview (dusk default = C). Resolution: CH56 variant renders only while `ST.elx > 0`; at default Original (elx=0) inherited V8.4.1 preview is unchanged. CH56 settings stored in the V8.4.1 comparison namespace (`republic.compare12.rpsSet`), never production `rpsSet`. No automatic best-of.
- Author audit (Playwright, one Windows machine, Freebuff 1 authored CH57, own art not certified): 164 screenshots across 1280/1440/1920/2560, sparse/dense/citizen, all 15 tabs + 10 variant states; 5 labeled contact sheets; inventory 15/15 tabs in 3 states + variants. Default-off parity 30/30 pixel/text/state exact; 0 page errors, 0 clipped controls, 0 overflow. Real journeys pass (wizard, 15 nav clicks, keyboard + in-place People search/filter/dossier, CH56 switches with unchanged `[G,R,DR]`, Save/Export/Import exact restore); legacy save keeps v1 pool 100, `?ch57cat=1` new career gets v2 pool 112. Actual Chromium page zoom 8/8 rows pass at 150/200%; main creator 200% is labeled emulation. axe: inherited Nation map label mismatch ×2; CH56 Elections B contrast ×1, Office A contrast ×6; no CH57/CH58 violations scanned.
- Prioritised defects in `docs/ch61/README.md`: CH56 switch active state invisible under dusk/foundation theme; CH56 Office A/C + Elections B contrast; CH57 People B clipped hero subtitle; owner interchangeability criticism confirmed for Justice/Energy/History (shared `economic-report` skeleton); CH57 A 8797 px scroll; unresolved 45% initials. Package: `dist/Republic-Chamber-Consolidated-Internal-1218.zip` 16,520,764 bytes SHA-256 `c6234e05dd6bca30f81c1a35537289e682b5cc35176368ca81a3ec4155409d4a`, 705 entries, fresh-extraction verified 702 files, labeled internal comparison. No production merge, no release approval, no new portraits/GPU work.

## Deal payoff (vote deals that can be tested)
Measured on the shipped `desktop-preview` runtime (24 scripted careers, 48 quarters, `node tools/qa/realism/probe.js --q=48`): 582 of 1,014 deals ended void because the bill never reached a vote. The cause was that members asked for trades, groups asked for pledges and the player's own trade offer all targeted bills whose committee chair would never hear them. `bottled(b)` (office.js) now applies the chair's own test (`chairOK`) in advance; `genAsk`, `genGrp` and `tradeFor` skip such bills, `tradeFor` also requires a bill the player can vote on or sign and prefers the calendar, and the conversation says why when a partner's only bill is stuck. After: 337 of 802 void, kept 233 to 263, broken 137 to 142, mean approval 43.7 to 44.2, mean word 0.430 to 0.442. Tests: `tests/deal-payoff.test.js` (4, all fail without the change). Runtime pin refreshed (office.js only). Remaining void deals are real outcomes (bill dies on the floor, sponsor lost, bill passes in the other chamber). Not done: committee-stage votes do not settle promises; the player cannot yet help a bottled bill through the chair as part of a trade.

Deal payoff, batch 2: a vote commitment made after a bill's first floor vote used to go void when the bill became law, because the conference report vote never settled it. `conference()` now calls `settle()` on each chamber's report vote (`tests/deal-conference.test.js`). Trade availability after batch 1 (8 careers, 212 quarters): 2.2 of 6.8 sponsoring members per quarter can be offered a trade (3.0 have only a stuck bill, the rest a bill in another chamber). Next: a "press the chair" promise for a partner's stuck bill. Open design point: the chair's refusal comes from `chairOK` (chair's own vote on the text plus party), so pressing needs a real route that changes that test (an amendment the chair accepts, or a documented cost), not a flat bonus.

Deal payoff, batch 3: "Trade: reshape their bill for the chair". `tradePress(m)` (office.js) finds, for a partner whose only bill is bottled up, the smallest amendment from `amendOpts` that the chair accepts by the chair's own test (`chairOK`) and the sponsor can live with (`V`); `cvAct("tradepress")` applies it with `amend`, resets the refusal count, records the player's vote promise and asks for the partner's commitment on the player's bill. No flat bonus, no state change. Trade offers per quarter (8 careers, 212 quarters): 6.8 before PR 644, 2.2 after it, 3.5 with this option. Tests: `tests/deal-press.test.js`. The scripted bot does not choose this option, so the probe's deal counts do not change.

Deal payoff, batch 4: when the player moves to another chamber, a bill they sponsored is now carried by a co-sponsor still serving in the bill's chamber (`handOff`, congress.js; same party first, then the warmest tie), the player stays on as co-sponsor and open commitments and deals survive. With no such co-sponsor the bill still dies ("lost its sponsor"). 24 careers x 48 quarters: void 330 to 320, kept 270 to 276, broken 141 to 133, mean approval 44.3 to 45.3, mean word 0.443 to 0.458 (careers diverge; indicative). Tests: `tests/deal-handoff.test.js`.

Deal payoff, batch 5: the news digest now explains every way a promise ends. Broken ("You broke a commitment: X (reason).") and kept lines carry the recorded reason; a promise that ends without a vote (bill died, left office) is reported once with its reason and as neither kept nor broken (`voidNote`, office.js); a colleague's broken commitment also names its reason. Tests: `tests/deal-explain.test.js`.

Deal payoff, batch 6: favors and promises owed TO the player. History > Your career now has "Owed to you" (`owedH`, almanac.js): colleagues' vote promises and favors with who, what, outcome and reason. A favor owed to the player (the chair-race story) can be called in during a conversation ("Call in the favor they owe you", `callfav`): it closes as kept and becomes an ordinary vote commitment if the member can support the bill; an uncollected favor lapses after 16 quarters with a stated reason (it used to stay open forever). The scripted bot now uses `callfav` and `tradepress`. Tests: `tests/deal-favor.test.js`.

Deal payoff, batch 7: the player is told when a chair refuses a hearing on their own bill. Measured on 8 scripted careers x 36 quarters: 19 of 40 of the player's bills were refused a hearing and nothing told the player until the bill died two years later. `chairNote` (office.js, called from `stepCommittee` on the first refusal) posts one "Committee chair" inbox item with the chair, their objection to the text (`objOf`), party, the quarters left, and "Meet the chair" (opens the conversation) or "Noted". Tests: `tests/deal-chair.test.js` (3, 2 fail without the change, the control passes both ways).

- Batch 8: a chair who leaves a player's bill unscheduled for lack of momentum now tells the player once (inbox, kind chair), instead of only a line in the bill history. tests/deal-chair.test.js.

- Batch 9: the favor call-in is only offered when the member could back the current bill; otherwise they say so and the favor stays open (QA lane observation on #654). tests/deal-favor.test.js.

- Batch 10: declaring for an office that takes the player out of their chamber (U.S. House/Senate, governor, president) now warns which live bills have no co-sponsor and would die, and which a co-sponsor would carry (leaveRisk in congress.js, consequences in candidacy.js). tests/deal-leave.test.js.

- Batch 11: a bill stuck behind a chair of the other party can be handed to a willing colleague in the chair's party (only offered when the party swap alone makes chairOK true); the player stays a co-sponsor, the credit becomes the colleague's, and the option text says so. handOverOK/handOver in congress.js, option in talk()/cvAct. tests/deal-handover.test.js.
- Law outcome review accuracy (branch from b76f9311): lawLedger no longer extrapolates the state's pre-law drift when a baseline estimate (R) is recorded, and the Your laws in practice panel shows 'within normal swing' for a measure smaller than half the usual swing between states. Measured against a counterfactual copy of the same state stepped with the same national inputs (192 readings, 4 states x 2 seeds x 2 enactment dates x 6 laws incl. a placebo): unemployment mean error 0.54 -> 0.20 points, wrong sign on real effects 16/100 -> 4/100, overstated more than 2x 13/100 -> 0/100; poverty mean error 0.49 -> 0.27. tests/law-review-accuracy.test.js.

- Law news consistency (stacked on the law review fix): the six-quarter digest line, the 'How is it working?' news and the career page now quote the review's own figures (poverty and housing against other states, 'within the normal swing' when small) instead of a raw before-and-after change that differed from the Laws panel by more than 0.5 points in 48% of laws (panel closer to the counterfactual in 40 of 46). Voter approval effect and group reactions are unchanged (placebo law: mean |w| 0.11, never above 1). tests/law-news-consistency.test.js.
- Size-aware executive decision (branch from b76f9311): a provision cut back (amendment scale factor, `p.sz`) or made a two-year pilot (`p.pil`) now asks less of an executive who dislikes the bill. `bz()` in helpers.js feeds only the executive's signature decision and price (`xgap`, `vetoes`, `signAsk`); members' votes still use `bi()` (making votes size-aware too cut the law count 145 to 126 over 16 careers, so it is not shipped). tests/size-aware-signature.test.js.
- Executive decision echo (branch from b76f9311): when the player as Governor or President signs or vetoes a bill, the members on its last roll call remember it (Yea voters +0.5 signed / -1.5 vetoed, Nay voters -0.5 signed / +0.8 vetoed, below the sponsor's), the groups the bill is about move like they do for a legislator's own vote (+/-2 times the stance), and the quarter digest says so. Approval is not changed directly. `deskEcho` in congress.js; tests/exec-decision-echo.test.js.
- Veto warning (branch from b76f9311): when a player's bill reaches its last chamber and the governor or President would veto it as it stands (the existing veto rule), the Office desk gets one 'Veto warning' with the executive's gap, the override threshold and an 'Ask what it would take' button that runs the existing signAsk. Text and notification only; the veto rule is unchanged. tests/veto-notice.test.js.
- Executives pick fewer fights (branch from b76f9311): an NPC governor or President no longer vetoes a bill whose last roll call in every chamber already cleared the override threshold by more than the 'close' band (`ovSafe`), and the veto line moved from 0.8 / 1.15 to 1.0 (other party) / 1.4 (own party). Measured on 16 careers x 30 years: vetoed 23.1% to 11.0% of bills reaching an executive, overridden 31% to 19% of vetoes, laws per career 46.5 to 47.1. The player's own decisions are unchanged. tests/veto-fights.test.js.
- Veto warning (branch from b76f9311): when a player's bill reaches its last chamber and the governor or President would veto it as it stands (the existing veto rule), the Office desk gets one 'Veto warning' with the executive's gap, the override threshold and an 'Ask what it would take' button that runs the existing signAsk. Text and notification only; the veto rule is unchanged. tests/veto-notice.test.js.
- Size-aware executive decision (branch from b76f9311): a provision cut back (amendment scale factor, `p.sz`) or made a two-year pilot (`p.pil`) now asks less of an executive who dislikes the bill. `bz()` in helpers.js feeds only the executive's signature decision and price (`xgap`, `vetoes`, `signAsk`); members' votes still use `bi()` (making votes size-aware too cut the law count 145 to 126 over 16 careers, so it is not shipped). tests/size-aware-signature.test.js.

- Lost-sponsor wording: an orphaned bill's record says whether the term ended at the election or the player moved to another chamber (abandonBills). tests/abandon-text.test.js.
