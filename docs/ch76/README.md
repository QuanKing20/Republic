# CH76 — Qualified Combined Successor (internal comparison candidate)

Mission: #65 comment `7869258199`. Branch `freebuff/ch76-qualified-combined-1219`, exact base #363 CH73 `0083e09ecdfc7b814cdbf8e7ca2107d84df38b62`. Donor delta: #355 `a0131f98988112475cf1d1e230192e51ea3d0f32` → #361 `030478197cabe01faf363b2053718758cb69acda` (tree identical to tested `d148e220`). Status: **INTERNAL COMPARISON CANDIDATE — NOT AN APPROVED RELEASE. No production merge, default change, release approval or spending.**

## What was combined

- Imported the full documented 16-file CH69+CH74 runtime delta into production `src/`: `alliance.js`, `art.js`, `courts.js`, `econ.js`, `economy.js`, `energy.js`, `exec.js`, `justice.js`, `lg-floor.css`, `office.js`, `policy.js`, `politics.js`, `sim.js`, `stories.js`, `story.js`, `util.js`. `index.html` and all assets are unchanged. The lawful career-interface driver `tools/qa/gui/career-interface.js` and CH69 `.gitattributes` pinned-file LF attributes are included. Historical CH73/CH71/CH70/CH67 pins and receipts were not rewritten.
- Preserved deterministic `rPower`, keyed RNG selection (`rPickTop`/`rShuffle`, K=4 fixed advance), CH66 election lifecycle, CH73 package gate/keyboard overlay and the non-pinned CH74 Ledger 200% zoom override in `src/lg-floor.css`.
- `tools/qa/ch76/ci-package-gate.js` unshallows/checks ancestry and pins fail-closed, temporarily restores pinned CH73 production sources to rebuild the frozen CH65→CH68→CH71→CH73 historical chain and CH71/CH73 ZIPs, then restores branch sources, builds `dist/ChamberV850` with all 16 corrected runtime blobs verified byte-for-byte, and packages the independent CH76 ZIP.
- New dedicated workflow `.github/workflows/ch76-qualified-combined.yml` runs pin preflight, the genuine package gate prepare, the fail-closed package check, uploads the artifact and runs focused tests. General `.github/workflows/test.yml` runs the CH76 gate only on the package-test shard.

## Local package receipt

- `dist/Federalis-CH76-Qualified-Combined-1219.zip`
- **18,876,051 bytes**. Hosted Linux artifact (run `50507769252`, exact code head `d929af74`): SHA-256 `5acdad87d2bb5f076a004947677ee7809102274fdd145532ceabbf38ed6d2408` (adopted in `docs/ch76/package.json`). Local Windows build: SHA-256 `378b708374b6b9336fd1ec487ffb7e6efe4754d75aa9bc845b3d7ed0d6000c7f`; same bytes/entries, differing only in inherited platform-generated manifest/checksum line endings (known CH68/CH71/CH73 pattern).
- 735 entries, 732 files verified on fresh extraction, bad 0, nested ZIP 0, modes 26, all-off default.
- Index SHA-256 `d4ddbc53f37f11ef0afe5c4c3b976aeda0be20bf9c6292f65ece4d39433ccb69`; launcher SHA-256 `253f9914bb87fd7377bd131658ac6c88fc355aa93908e0b618a5fa71c1794dc8`.
- Every one of the 16 corrected runtime blobs matches production and the donor delta in the manifest and inside the extracted hosted package (`docs/ch76/manifest.json`, `docs/ch76/package.json`).

## Browser verification (local Chromium)

`NODE_PATH=<playwright node_modules> node tools/qa/ch76/verify.cjs` → exit 0, `docs/ch76/verify.json` and 14 screenshots in `docs/ch76/shots/`:

- **0 failures**, 12 size rows across original/CH70 A/CH70 B at 1280×720, 1440×900, 1920×1080, 2560×1600.
- CH70 A/B: 99/99 seats in view, hemicycle fully in view, 6/6 live legislator actions in view at all sizes, 0 overflow/clipped, one roving seat tab stop.
- Keyboard: 6 rows, finder reached in 34/38/40 tabs (A/B/original) vs 135 old; 6/6 live controls reached by real Tab; Enter/Space/click open the member profile 3/3; arrow/Home/End focus checks; 0 unnamed controls and 0 missing focus rings.
- Default/off text parity vs rebuilt CH73 V849: **12/12**; keyboard action parity true (`b8|1546957:294355368:1966160333`).
- Corrected runtime functions loaded in the package (`rPower`, keyed selection).

## Multi-seed evolution distribution

`tools/qa/ch76/seed-distribution.cjs` compared #355 baseline `a0131f98` vs CH76 on 8 OH/D seeds (`55,56,57,58,601,624,647,670`) at 120 and 450 quarters; raw paired rows and summaries: `docs/ch76/seed-distribution.json`.

At 450 quarters all 8 CH76 worlds reached q450 with no thrown errors. Medians (baseline → CH76): productivity 4.3074 → 4.5624, unemployment 6.12 → 4.98, federal debt 159.68 → 154.45 % GDP, GDP 46,893.5 → 51,073.4. Weakest paired cases: seed 647 productivity −0.246 (4.211 → 3.966) and GDP −21,879 (74,907 → 53,028); seed 55 debt +49.0 points (126.45 → 175.45 % GDP, still below the 260% bound). No test seed or threshold was tuned against any single fixture.

## Local checks and save evidence

- `tests/m14b.test.js`, `career-coverage`, `courts-orphan-nomination`, `executive-optin`, `executive-optin-resilience`: **37/37 pass** (Node 26).
- Node 22 `tests/career-holdout.test.js tests/productivity-ceiling.test.js tests/m14b.test.js`: **15/15 pass** (holdout 4/4, productivity 3/3, M14b 8/8).
- Real career-interface driver (`NODE_PATH=<playwright> node tools/qa/gui/career-interface.js`) on head `049eaa15`: `accepted: true`, all six cases `legislative-slice-reached` (CA seed 12 modes 0/1/2 each 4 real agreements; OH seed 8 modes 0/1/2 each 1 real agreement), Chromium 159.0.8154.6. Raw matrix: `docs/ch76/career-matrix.json`; per-case reports/screenshots in gitignored `qa-report/career-interface/`.
- Focused Node 26 suite (24 files incl. CH76/CH73/CH71/CH70/CH68/CH67/CH65/CH63/CH59/CH61, CH66 lifecycle, campaign, save-gov, election, m6, holdout, productivity, coverage, nominee, shell, career-gate, grassroots, calendar, audit4): **255/256 pass**; the sole local failure is the CH71 package receipt check on Windows (`docs/ch71/package.json` keeps the hosted Linux hash `f215b482…` while the local Windows rebuild is `1d434159…`), and it passes when the Windows rebuild receipt is present; hosted Linux gate rebuilds the hosted hash. Historical 5-file delta suite: **35/35 pass**.
- Renewed save evidence on clean code head `c5d29dac` (`049eaa15` committed the receipts): governor runner `gov.json` — 39 cases, 90 cycles, maxDiff 0, rejects [], browser ok true, errors []; nominee browser runner `nominee-browser.json` — ok true, dirty false, 5 cycles, nominee ids 1608/1611, errors [], screenshot `nominee-browser.png` renewed.

## Limits

- Desktop Chromium only; no mobile, Firefox, Safari or human screen-reader check. Zoom is a body-zoom approximation.
- Original all-off layout is intentionally unchanged (long page; full seating not above the fold; 5/6 live actions in view at 1280/1440). Full seating above the fold and 6/6 live actions are verified for CH70 A/B at all four sizes.
- Donor CH74 K=4 vs #355 changes the deterministic random stream; multi-seed outcomes differ as reported above, including a few adverse seed-level shifts. Bounds and invariants pass; no regression threshold was weakened.
- Hosted workflows on code head `d929af74b59e8ca070395dffeb36aef7d6185e67` (draft PR #368): dedicated CH76 package run `50507769252` **success** (pin preflight 60 commits + 140 blobs after base-CH73 runtime preflight fix; genuine build, check before upload, artifact, focused tests); general `tests` run `50507769423` **success** (all 4 shards + aggregate on Node 22); `career-interface` run `50507769221` **success**; `windows-compatibility` run `50507769363` **success**; `qa` run `50507769612` **success**; `repository-audit` run `50507769283` **success**; `visual-studio` `50507769275`, `graphical-playtest-smoke` `50507769204`, `portrait-preview` `50507769206`, `executive-design-lock` `50507769315` all **success**. Final docs/evidence head is the merged tip of this branch; exact-head results are linked on PR #368 and #63/#65.
