# CH63: institutional layer integration into the CH59-R2 comparison candidate (V8.4.4)

Internal comparison package. **No production merge, owner acceptance, default switch or spending.** Branch `claude/chamber-institutional-compatibility-1218`, base `ccd4c8eef3855bf22e3cd7134d2acfe2700ee994` (#347, CH59-R2). `src/`, `index.html`, saves, CH58 and every CH59 file are untouched (test-enforced). CH61 package work is not touched or bundled.

## What it is
`tools/qa/comparison-v8_4_4/build.py` copies `dist/ChamberV843` to `dist/ChamberV844` and adds:
- the **CH52 overlay verbatim**, read from the pinned commit `ba6473c41dc57a84904906a55f5de712b47a2c97` (`ch52.js` blob `a05cfd70…`, `ch52.css` blob `731b7e7b…`, sha256 in `build.py`); the build refuses on any mismatch or missing commit;
- `chamber-ch63.js/css`, a small read-only compatibility layer.
Build order: `node tools/package.js`, then `comparison-v8_4`, `_v8_4_1`, `_v8_4_2`, `_v8_4_3`, `_v8_4_4` build scripts.

## Switches (independent, all default off)
`?ch52=on` (Alt+Shift+L) CH52 only · `?ch59=on` (Alt+Shift+G) CH59 only (variants A/B via `?ch59v`, Alt+Shift+H, unchanged) · both · `?ch63=on` (Alt+Shift+K) turns both on. If either overlay is missing, `?ch63=on` enables nothing and warns (fails closed). `CH63.status()` reports who owns each composition and any conflicts.

## Conflicts found and how they are resolved
| Screen | Conflict in "both" | Precedence |
|---|---|---|
| Justice | CH52's three-column lever cards overrode CH59's ledger/brief/two-column board on the same node | **CH59 layout wins.** CH52 keeps its aria-labels and "levers right after the brief" order; its grid is switched off only when both are on |
| Laws, empty lawbook | CH52 showed eight zero-count status tiles above CH59's "The lawbook is empty" | **CH59 wins when there are no laws** (index hidden); **CH52 index, chips and filters own every lawbook that has laws** |
| Laws, status label | A repeal whose provision has run showed "Expired or ended" next to engine status "active" | Chip reads **"Carried out"** when every provision is carried out |
| Laws, accessibility | CH52 tile `aria-label` omitted the visible text (axe `label-content-name-mismatch`, 8 nodes) | Visible text is the accessible name; added a focus ring to tiles |
| Courts | Docket-first (CH52) had a bare "No cases pending" | Empty docket states what can reach the court (real law and bill counts) with real routes: Laws, Drafting, and Executive for executives |
Docket-first Courts is CH52's; CH59 does not touch Courts. Alt-B Designs "Docket first" is unchanged.

## Evidence (`verify.json`, `screens/`, headless Chromium on Linux)
`node tools/qa/ch63/verify.cjs` and `shots.cjs`; axe-core 4 run from a temporary install.
- Default-off equality: CH63 build with every switch off has identical text and state to CH59-R2 (CH59 off), 90 checks (3 seeds × 6 role/state fixtures × Laws, Justice, Courts federal and state).
- State parity: G and the next `rnd()` unchanged across off, CH52-only, CH59-only and both in the same page: 288/288. Overlay conflicts reported: 0. Page errors: 0.
- Law status: dense fixtures (every status, mixed laws) on 3 seeds × 3 roles: 0 wrong labels; Suspended filter count equals the engine's suspended laws.
- Courts: docket before bench in all 6 fixtures; empty-docket routes present and the Laws route navigates; a case opens to its judgment details.
- Keyboard: Tab reaches a status tile, Enter filters; Justice "Draft" button reachable and Enter opens Drafting (7 Tab stops). axe on main content: 0 violations (12 pages). First docket control, first tile and first Draft button are not obscured at 1280×720, 1440×900, 1920×1080, 2560×1600; no horizontal overflow.
- `screens/`: 96 JPEGs. `modes-1440-s{5,11,23}-{sparse,dense}-{Laws,Justice,CourtsF}-{off,ch52,ch59,both}`, and `size-{1280,1440,1920,2560}-…-both`.

## Limits
One machine, fixture states (hand-built laws for every status), governor for screenshots, no human or assistive-technology run, no real browser zoom. The fixture's repeal law prints `repeal "undefined"` (a fixture target that does not exist; engine unchanged). A void provision of a non-repealed law with no court record is still read as a court strike (CH52 limit). CH61 compatibility: the layer only decorates rendered DOM and the two switches, so a successor that keeps `.just-draft`, `.court-docket`, `.doc` and `main-content[data-screen]` should layer the same way; not tested against CH61.
