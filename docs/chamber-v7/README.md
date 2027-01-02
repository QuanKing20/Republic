# Federalis · CHAMBER 15 — PREMIUM V7 INTEGRATION

**Internal visual review package. No production merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v7-1216` starts from released V6 `a7886c038996f8bf8387b0b150f49980ef3cb253`. It integrates the qualified shared interface alternatives and career navigation corrections into V6, preserves Opening C, earlier alternatives, gameplay, portraits and saves, and unifies the visual controls in one Designs preview.

Draft PR: https://github.com/QuanKing20/Federalis/pull/303

## Outcome

- **Shared interface shell (#294 / #297).** Navigation now offers **A · Ledger** (shared icon rail) and **B · Dispatch** (shared collapsible rail) in addition to the earlier **Slate** (`proto-a`) and **Top navigation** (`proto-b`) prototypes. Navigation and Settings → Interface shell share one value, `ST.shell` (1 = Ledger, 2 = Dispatch); `install.js` bridges `Preview.shell` to `ST.shell` through `stSet("shell", n, 1)`. The legacy prototype values stay explicit rather than overwriting `ST.shell`.
- **Career navigation and evidence closure (#293 / #296).** Exact `#293` `src/menu.js` `b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461` resets the main pane scroll when the tab changes and restores Office focus. The V6 tab-scroll workaround in `install.js` is removed so the released scroll reset is exercised. The `#296` Executive opt-in and resilience evidence and the `office-tab-scroll` runner are integrated; the unit-test source helper normalizes CRLF for Windows without changing any assertion.
- **Preserved V6 content.** Opening C stays reference-locked to exact `#266` `9c2b61e0a7c558863b8dfaa62545a84e3a303156` (byte-exact `opening.css`, plate and pinned dispatcher). Earlier lanes remain selectable in the same 13-field Designs dialog: Opening, Navigation, Elections, Press, Legislature, Executive, Election night, Chamber layer, People, Courts, Stories, Laws & Draft, Refinement. Preview storage is `federalis.compare11.`; prior previews `federalis.compare10.` through `federalis.compare05.` and normal `rps*` saves are preserved and copyable from Designs or Load career.
- **Single controls, no experimental rulesets.** #295 and #299 are not imported. `#297` is pinned at its qualified draft-pull head `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f`; that head has no release marker, disclosed below. No lane pill, shortcut or lane-specific storage key is loaded.

## Source pins

| Input | Commit | Use |
| --- | --- | --- |
| V5 foundation | `db53b58f72a5ec0a0b09a1e314c99d9ba6044775` | Preserved predecessor |
| V6 | `a7886c038996f8bf8387b0b150f49980ef3cb253` | Base and preserved predecessor |
| #294 | `41c07b10601ee0aa509d675022e508b6ee922e45` | Released shared shell hardening |
| #297 | `7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f` | Qualified draft-pull head; no release marker |
| #293 | `b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461` | Career tab-switch scroll reset |
| #296 | `57a8a2055a306a78dde3646d87a11ba229951bb7` | Executive evidence closure and scroll probe runner |
| #295 / #299 | Not imported | Experimental rulesets stay out |

Branch sources for the transferred shell and navigation files match the pinned blobs (`src/lg-paper.css`, `src/ui.js`, `src/screens.js`, `src/ui3.css`, `src/ui4.css`, `src/menu.js`, `index.html`). The V6 and V5 tooling folders are untouched.

## Integration patches (V7 tooling only)

- `build.py` copies the game, writes pinned `#274` Legislature assets, patches the built menu for the Designs entry and Elections dispatch, patches the built UI for the `◈ <span>Designs</span>` rail label and data-count chip, and routes the V6 Legislature recovery helper to `legRecoveryView(ni)` so the V6 Legislature Original/M1/M2/A/B views remain reachable beside the #297 renderer.
- `preview.js` uses `federalis.compare11.` and imports `compare10` through `compare05`. The shared shell lane joins the lane handoff schema.
- `comparison-v7.css` holds the canonical Opening C/Chamber token block, Dispatch focus and collapsed-label corrections, and the auto-zoom dialog cap. `chamber-foundation.css` receives the Executive workspace exclusion described below.

## Review fixes

1. **Executive tab selection hierarchy under Foundation.** Generic `html[data-ch-theme="foundation"]` button selectors in `chamber-foundation.css` outranked the `.xg` workspace rules, so active and inactive workspace tabs, agency rows, switches and buttons all inherited the solid brass primary style. All 23 generic button exclusions now append `:not(.xg *)`. Computed-style checks under the Foundation theme show distinct active/inactive tabs (`rgb(244, 205, 133)` vs `rgb(211, 202, 187)`), active agency row tint (`rgba(244, 205, 133, 0.063)`), and gold vs slate switches (`tabDiff`, `agDiff`, `swDiff` all true). The `exec-b-cabinet` and `exec-b-orders` review captures show the active Cabinet tab and agency row clearly above muted inactive controls.
2. **People / Office overlap.** The #297 `officeDeskColH` wrapper, `.office-deskcol` grid pin and `office-avail` label correction are present. Shell browser tests and the geometry scan show zero overlaps and zero blocked controls in all checked roles, sizes and shells.
3. **Dispatch rail focus overlay.** Below 1700 px, a pointer click left `:focus-within` on the 218 px Dispatch rail after focus left the Designs dialog, covering the 60 px content inset. Non-hover expansion now applies only to `:focus-visible`, and pointer-activated rail buttons blur after their click (`e.detail > 0`); keyboard activation still opens the rail. The rail is 60 px wide with the content column at 60 px after Designs apply and after pointer navigation at 1280 and 1440.
4. **Dispatch rail pin accessible name.** `install.js` derives the `.rail-pin` `aria-label` from its visible label and keeps the longer explanation on `data-t`, satisfying WCAG 2.5.3 label-in-name. Accessibility scans report zero violations.
5. **Designs dialog at large-desktop auto zoom.** At 2560×1600, `ST.au` auto zoom sets body zoom to 1.333, which also scales the top-layer dialog; the 90 vh cap became 1833 px visually and the Apply footer sat below the viewport. `comparison-v7.css` now caps `#designs` with `max-height: calc(90vh / var(--z, 1)); max-width: calc(94vw / var(--z, 1));`, so the panel stays inside the visual viewport and its footer is reachable. The 2560×1600 run completes Designs apply through the dialog.

## Evidence

Generated on the claim base `a7fea483b899b25fc5620e9e42a3676898dfa9f1` plus the uncommitted V7 changes listed in this branch (the packaged revision is recorded in the ZIP manifest and below). Tools: Node v26.14.0, Chromium 159.0.8154.6, Playwright from the local QA dependency folder, offline `file://` page.

### Browser suite — `docs/chamber-v7/browser.json`

- Schema `federalis-graphics-comparison-v7`; 4 desktop runs: 1280×720 DPR1 (dusk), 1440×900 DPR1 (studio), 1920×1080 DPR1 (ink), 2560×1600 DPR1.25 (original). Four runs, 0 page/console/request errors.
- 75 screenshot files per width (150 images: 148 required + one extra portrait capture per width); 78 unique capture names across presets. New V7 captures: `shell-a-office`, `shell-b-office`, `foundation-executive-b` at 1280 and 1440.
- 65 axe scans, 0 violations. Real interactions include Opening C lock, compare10 save isolation, compare05–10 imports, theme reversibility, shell A/B + legacy prototype + Settings sync, rail collapse after Designs apply and pointer navigation, Executive hierarchy computed styles, People/Courts/Stories/Laws/Draft lanes, Legislature/Executive refinement and classic shapes, project-vote click, Office carry click (`Carmen Brooks will carry it in the State Senate…`), Sign/Veto, and quarter advance.
- Shell snapshots: 1280 and 1440 show `shellBRail {w: 60, mainLeft: 60}`, `rail {w: 60, mainLeft: 60}`, `protoA`/`protoB` true, `ledger`/`dispatch` true, `settings` true. Action visibility at 1280 is 15/15 controls visible in ink, studio and dusk.

### Contrast — `docs/chamber-v7/contrast.json`

- Schema `federalis-comparison-contrast-v7`; 76 screens across 1280×720 and 1440×900; 0 failures, 0 errors.
- Minimum measured ratio **5.56:1** (`executive-a-classic`), 9,473 text nodes and 12,256,909 glyph samples checked.

### Visual review — `docs/chamber-v7/review/`

14 review captures at 1440×900: `exec-b-cabinet.jpg`, `exec-b-orders.jpg`, `people-A-lower.jpg`, `people-A-dossier.jpg`, `people-B-lower.jpg`, `courts-A-bench.jpg`, `courts-B-case.jpg`, `stories-A-decision.jpg`, `stories-B-decision.jpg`, `laws-B-detail-open.jpg`, `laws-B-lower.jpg`, `draft-A-analyzed.jpg`, `leg-A-names.jpg`, `leg-B-lower.jpg`. I inspected the Executive B cabinet/orders and People A lower captures: active vs inactive controls are clearly separated and no People/Office overlap is visible. Remaining captures were checked by scripted assertions and measurements; owner visual review stays open.

### Tests and tools

- Focused unit/save/security suite: `node --test tests/chamber-v7.test.js tests/shell-1216-unit.test.js tests/executive-optin.test.js tests/executive-optin-resilience.test.js tests/desktop-security-closure.test.js tests/save-gov-integrity.test.js tests/autosave.test.js` → **50 pass, 0 fail**.
- Desktop reflow layer: `node --test tests/desktop-design.test.js` → **9 pass, 0 fail** (includes shared narrow reflow preservation).
- Shell browser suite: `node --test tests/shell-1216.test.js` → **27 pass, 0 fail**, including the pre-fix overlap negative control, 200% zoom emulation, four sizes and five roles, Dispatch pin/collapse, role accents and wider system font.
- Scroll probe: `node tools/qa/gui/office-tab-scroll.js` → `ok: true`, Office scroll 423 → News scroll 0; Elections scroll 900 → Office scroll 0 with heading top 117 px and focus on Office; same-tab re-render keeps scroll 700; errors `[]`.
- Six career scenarios: `node tools/qa/gui/career-interface.js` → `accepted: true`, all **6/6** cases `legislative-slice-reached` (CA seed 12 modes 0/1/2; OH seed 8 modes 0/1/2), agreements 4/4/4/1/1/1. Copy: `docs/chamber-v7/career-matrix.json`.
- Shell QA evidence: `docs/chamber-v7/shell-1216/capture-manifest.json` (34 frames, 0 overlaps, 0 blocked controls, 0 page errors, 12 frames at emulated 200% zoom); `matrix.json` (60 rows, 0 horizontal overflow, 0 overlaps, 0 navigation clipping, 0 errors); `perf.json` (median render 3.1 / 3.4 / 3.2 ms and median tab switch 4.6 / 4.9 / 4.7 ms for Current / Ledger / Dispatch; 659 / 665 / 669 nodes).
- V7 lane timings at 1280: medians 2.0–16.5 ms (max median 16.5 ms, Legislature M2).
- Structured summary: `docs/chamber-v7/test-results.json`.

### Security and save integrity

`tests/desktop-security-closure.test.js` (5 tests), `tests/save-gov-integrity.test.js` (13 tests), `tests/autosave.test.js` (2 tests), and the Executive opt-in/resilience contracts passed in the focused run. Save version stays 11; preview namespace isolation (`compare11` sentinel tests) passed in all browser runs. `loadText` and state shape were not changed.

## Single-extraction ZIP

`D:/Documents/Federalis/Federalis-worktrees/chamber-v7/dist/Federalis-Chamber-V7-1216.zip` — **36,438,747 bytes**, SHA-256 `d305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e`, manifest revision `05e6089ce4b47c0442fee91643a3963030562df1`, 770 entries entries. Extract once and open `START HERE.html`. Host verify assertion for the theme-original journey now expects the chosen shared Ledger shell (`Preview.shell === "A"`, `data-shell="a"`); this host tooling correction does not change the ZIP payload. The extracted copy verified: **769 hashes, 154 images, 13 fields, Opening C lock, V6 preserved, shell/Executive hierarchy/People/Courts/Stories/Laws/Drafting + refinement interactions OK** (exit 0).

## Preserved predecessors

- **V6 ZIP** (unchanged): `D:/Documents/Federalis/Federalis-worktrees/chamber-v6/dist/Federalis-Chamber-V6-1216.zip` — 35,054,547 bytes, SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2`.
- **V5 ZIP** (unchanged): `D:/Documents/Federalis/Federalis-worktrees/chamber-integration-foundation/dist/Federalis-Chamber-Foundation-1215.zip` — 31,500,938 bytes, SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`.
- V6 branches, tooling (`tools/qa/comparison-v6/`) and ZIP were not modified. #295 and #299 were not imported.

## Honest limits and open items

- **#297 has no release marker.** Its qualified draft-pull head is pinned and disclosed; owner acceptance of the combined shell choice stays open.
- **Named career holdout failure.** The frozen `tests/career-holdout.test.js:43` Node 22 runtime sensitivity remains as disclosed by #296. No gate, seed, bot or assertion was weakened.
- **Hosted CI not awaited.** Only local Windows evidence is recorded. No production merge or production security clearance is claimed.
- **Shell contrast tool not run.** `tools/qa/shell-1216/contrast.cjs` needs `python3` with PIL on this machine; V7's own actual-pixel contrast tool ran instead (76 screens, 0 failures).
- **Zoom scope.** 200% zoom is emulated by viewport and device scale; 125% and 150% interface scale are covered by shell tests; 400% (320 CSS px) was not run in a browser, while `tests/desktop-design.test.js` confirms the shared narrow reflow layer stays intact. No mobile work.
- **Owner choices.** Ledger vs Dispatch, A/B lanes and other alternatives remain review choices; no owner choice is inferred.

## Reproduction

Run from this worktree with pinned commits reachable, Node and Python 3, and the local QA dependency folder (`NODE_PATH=/d/Documents/Federalis/Graphics-QA-Dependencies/node_modules`). The legacy save fixture is local at `qa-report/legacy-264.json`.

```
rm -rf dist/ChamberV7 && python tools/qa/comparison-v7/build.py
NODE_PATH=/d/Documents/Federalis/Graphics-QA-Dependencies/node_modules LEGACY=D:/Documents/Federalis/Federalis-worktrees/chamber-integration-foundation/qa-report/legacy-264.json LOG=docs/chamber-v7/browser.json node tools/qa/comparison-v7/check.cjs
LOG=docs/chamber-v7/contrast.json node tools/qa/comparison-v7/contrast.cjs
REVIEW_OUT=docs/chamber-v7/review node tools/qa/comparison-v7/review.cjs
python tools/qa/comparison-v7/bundle.py dist/Federalis-Chamber-V7-1216.zip
node tools/qa/comparison-v7/verify.cjs <extracted-folder>
```
