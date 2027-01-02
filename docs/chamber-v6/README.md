# Federalis · CHAMBER 07 — Consolidated V6 Integration

**Internal visual review package. No merge, owner acceptance, production security clearance, release approval or spending.** Branch `freebuff/chamber-v6-1216` starts from released V5 `db53b58f72a5ec0a0b09a1e314c99d9ba6044775`. It consolidates the released lanes that were still outside V5 — People and Courts (#288), Stories, Laws and Drafting (CHAMBER 05 `b488f1a9`), and the Legislature and Executive refinements (#291) — under one Designs preview, one canonical token set, preserved Opening C, Election Night, previous alternatives and preview-save compatibility.

## Outcome

- **People and Courts (#288)** are integrated through the deterministic `body.chm → body` scope transform as **People A · Portrait gallery / People B · Influence roll** and **Courts A · The bench / Courts B · Docket first**. The transfer changes only the body scope; `data-pp` / `data-pc` select the treatment and `original` removes every rule. Review fixes: People cards expose their visible name/role as the accessible name (no shorter `aria-label`), and People tab selected states keep canonical `--ch-soft` / `--ch-accent` / `--ch-inverse` contrast under the Foundation theme.
- **Stories, Laws and Drafting (CH05 `b488f1a9bb71e36896d1a9832631f3ab3c63ddbf`)** are integrated in the same way as **Stories A/B** and **Laws A/B**, with the released Drafting bill-paper treatment following the Laws choice (Draft A and B deliberately share one released paper style; the gallery says so instead of implying two styles). Review fix: Foundation's paper-context dark-ink rules (`.doc`, `.case`, `.front`, `.paper`, `.memo`, `.dossier`) are excluded while `data-ss` / `data-sl` owns its dark reading surface, so the transferred lane's own `--ch-*` tones apply instead of dark-on-dark text.
- **Legislature and Executive refinements (#291 `86cba824b1a40a801fd003c285edb5bb4aa4e2c1`)** are copied byte-exact (`chamber-institutional.css`, `chamber-institutional.js`). The Designs refinement field `refine` (`on` / `classic`) bridges to `window.__CIR_REFINE__`; `on` is the default institutional refinement and `classic` restores the released A/B shapes. Review fixes: Legislature A project-vote accessible name now includes its visible text (`Project vote: …`), and tab changes reset the content pane scroll to the top so a new tab does not open partway down.
- **Designs and tokens unified.** Designs now has 13 ordered fields: `opening, shell, elections, press, legislature, executive, night, theme, people, courts, stories, laws, refine`. Dusk/ink/studio presets select A or B consistently across the new lanes with `refine=on`; `original` sets every lane to original while keeping refinement available. Shared `--ch-*` tokens live in `comparison-v6.css` for `body:is(.chm,[data-pp],[data-pc],[data-ss],[data-sl])`, `.lgx.cir-refined` and `.xg.cir-exec`. No standalone pill, keyboard-shortcut or lane storage is loaded. Preview saves use `federalis.compare10.`; previous previews `compare09` through `compare05` and normal saves are preserved and explicitly importable.
- **Opening C, Election Night, prior alternatives and saves preserved.** Opening C remains reference-locked to exact #266 `9c2b61e0a7c558863b8dfaa62545a84e3a303156`; the browser gate confirms identical Opening C style tokens under foundation/chamber-a/chamber-b/original. Election Night original/A/B, Chamber 01/02, Elections A–E, Press A–D/Poll C–D, V5's 4 presets + foundation, and normal `rps*` saves remain available. The V5 ZIP was not modified; its hash was rechecked unchanged.

## Input pins

| Input | Exact revision | Treatment in V6 |
| --- | --- | --- |
| V5 base / released foundation | `db53b58f72a5ec0a0b09a1e314c99d9ba6044775` | Branch base; V5 tooling/ZIP untouched |
| People and Courts (#288) | `eed83de2ff525ec22c005cbb52bfbbb640afafc2` | Transferred `people-courts.css` (`body.chm → body`), two People + two Courts treatments |
| Stories, Laws, Drafting (CH05) | `b488f1a9bb71e36896d1a9832631f3ab3c63ddbf` | Transferred `stories-laws.css` (`body.chm → body`), Stories A/B, Laws A/B, Drafting follows Laws |
| Legislature/Executive refinement (#291) | `86cba824b1a40a801fd003c285edb5bb4aa4e2c1` | Byte-exact `chamber-institutional.css` / `.js`, `refine` bridge (`on` default, `classic` restores A/B) |
| Opening C (#266) | `9c2b61e0a7c558863b8dfaa62545a84e3a303156` | Reference-locked byte-exact `opening.css` and plate; same reversible preview dispatcher, hashes in manifest |
| V5 ZIP (preserved) | `D:/Documents/Federalis/Federalis-worktrees/chamber-integration-foundation/dist/Federalis-Chamber-Foundation-1215.zip` | **31,500,938 bytes**, SHA-256 `09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881`, verified unchanged |

Transferred file hashes: `people-courts.css` SHA-256 `1a25f2d2500a80ab7c4a7afeb9dc2f51c9ac31e4991db93d2859719b69fd4267`; `stories-laws.css` SHA-256 `dd02f09472637a11cb9ce8705dac66e78964b33d833a788830973a8872b5066d`; `chamber-institutional.css` SHA-256 `841510e4cc81da96e1afddd9c77cee69e67dc7ba99c4ab3d2b43074256b68725`; `chamber-institutional.js` SHA-256 `843ddaaf4ce6204ac849cd464c7a9c4d3874b5d9e213a1df9c5772a704595b4b`.

## Evidence

- **`browser.json`** — Playwright Chromium, 4 desktop runs `[1280×720 DPR1 dusk], [1440×900 DPR1 studio], [1920×1080 DPR1 ink], [2560×1600 DPR1.25 original]`: 72 captures per run (144 files, 142 required gallery images + 1 extra `dusk-portrait`), 75 unique capture names, **62 axe scans / 0 violations**, **0 page/console/request errors**. Real journeys: Opening C lock; compare10 save isolation; previous `compare05`–`compare09` imports; theme reversibility; People 36/36 cards/portraits 0 broken (31 unique compatible faces), Courts 9/9 portraits; Stories 5 live options; Laws 3 real details; Draft analyze 28px title / square command / ruled textarea; Legislature & Executive refined/classic shapes; real project-vote click changes seating projection; real Office carry click resolves (`Carmen Brooks will carry it in the State Senate…`); Executive A/B Sign and Veto; real quarter advance.
- **Lane performance (1280×720 medians, 5 runs):** People A 6.1 ms / B 6.8 ms; Courts A 3.0 / B 3.0; Stories A 5.6 / B 4.8; Laws A 3.0 / B 3.1; Draft A/B 2.0; Legislature original 9.9 / M1 15.1 / M2 16.1 / A 10.7 / B 10.8; Executive original 4.0 / A 3.7 / B 2.2. Across all sizes the highest median is 19.0 ms (`leg-M1`, 1920×1080).
- **`contrast.json`** — actual-pixel contrast audit at 1280×720 and 1440×900: **76 screens, 0 failures, 0 errors**, 9,485 text nodes and 12,581,124 glyph samples checked. Lowest ratio **5.56:1** (`executive-a-classic`, both sizes); Courts A 6.87, People A 7.28, Stories A 7.12, Stories B 7.06, Laws A/B 6.19, Draft A/B 7.18, Election Night 6.94–7.60. Contrast/review harnesses now park the pointer at a neutral corner before sampling so a stale tooltip from earlier clicks cannot contaminate glyph-background pairs.
- **`opening-c-lock.json`** — copied reference lock for exact #266 files/tokens, also verified from the extracted ZIP.
- **`carry-decision.json`** — real carry-decision click evidence preserved from the V5 fix.
- **`review/`** — 14 supplementary 1440×900 captures (People A lower/dossier, People B lower, Courts A bench/B case, Stories A/B decision, Laws B lower/detail, Draft A analyzed, Legislature A names/B lower, Executive B cabinet/orders, etc.) reviewed after the contrast fixes.
- **Focused regression tests:** `node --test tests/chamber-v6.test.js tests/chamber-foundation.test.js tests/chamber-follows-office.test.js tests/comparison-v4.test.js tests/comparison-v3.test.js tests/comparison-v2.test.js tests/desktop-security-closure.test.js tests/courts-judicial-classification.test.js` — **54 pass, 0 fail** (includes 8 V6 contracts: 13 fields/compare10 imports, schema v2 lane hashes/scope transforms, install fixes, builder pins, gallery safety, bundle/verify/contrast contracts, `-text` attributes).
- **Single-extraction ZIP verification:** `dist/Federalis-Chamber-V6-1216.zip` — **35,054,547 bytes**, SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2`, manifest revision `78ce3221e1cee3e610e86d0c01a428110d0dec5d` (clean build head), 764 ZIP entries. Extracted to `qa-report/chamber-v6-extract` and checked with `node tools/qa/comparison-v6/verify.cjs qa-report/chamber-v6-extract`: **763 hashes, 142 images, 13 fields, Opening C lock, V5 preserved, People/Courts/Stories/Laws/Drafting + refinement interactions OK** (exit 0). The verifier fixes (manifest field names, gallery-link navigation waits, assertion argument order) are host tooling outside the ZIP payload.

## Independent visual findings

Fixed during this audit:
1. **Stories/Laws dark-on-dark under Foundation theme** (562 measured failures before the fix): Foundation paper-context ink rules won over CH05's dark reading surfaces. Excluding those paper rules under `data-ss`/`data-sl` restored canonical lane ink; minimum lane contrast is now 6.19:1.
2. **People B active tab gold-on-gold** under Foundation: selected tab now forces canonical inverse ink on the accent pill.
3. **Courts A alignment marker touch**: the large conservative/liberal count glyph anti-alias touched its first marker dot; added canonical spacing below the count.
4. **Stale tooltip artifacts** in review/contrast captures: pointer now parked at neutral corner. The captured People-B review shot no longer has a stray tooltip.
5. **Accessibility names**: People card aria-label mismatch and Legislature project-vote aria-label mismatch corrected (axe 0 violations across 62 scans); tab switch scroll reset added.

Remaining observations (not acceptance failures; owner/reviewer judgment):
- People A/B show **31 unique painted faces across 36 cards** because the existing `pface.js` compatible-look sharing applies to rank-and-file members; all 36 portraits load, none broken. If fully unique faces are required, that is a portrait-library/pface decision outside this integration.
- Stories B outlet cards repeat the same underlying lead-summary text across outlets; that is editorial/story-data repetition, not a CSS transfer defect.
- Courts A's bench row begins below the fold at 1280×720 and 1440×900 (philosophy alignment and docket lead); this is the released composition, noted for review.
- Draft A and Draft B intentionally share one released CH05 bill-paper style; gallery copy states this explicitly.
- The fixed dossier ribbon overlaps scrolled content as designed on all lanes; content scrolls beneath it.

## Not imported / open items

- **#293 (FB2 career correction), #294/#295/#296 families** are **not** imported. Per the owner's Dec 16 recovery note and #65 status, #293/#294 require qualification and only scoped verified successor deltas should be transferred after release; FB2's career-interface correction remains his lane. V6 is an integration preview, not the career-holdout closure.
- Hosted CI has not been awaited or polled; no production merge, owner acceptance, production security clearance, spending or mobile work is claimed. Only the 4 desktop sizes above were checked (no mobile layout claim).
- Owner choices among the A/B alternatives (and design selection) remain open; no choice is inferred.
- V5 ZIP remains preserved untouched at `D:/Documents/Federalis/Federalis-worktrees/chamber-integration-foundation/dist/Federalis-Chamber-Foundation-1215.zip` (`09393b0c…`).

## Single-extraction ZIP

`dist/Federalis-Chamber-V6-1216.zip` — **35,054,547 bytes**, SHA-256 `726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2`, manifest revision `78ce3221e1cee3e610e86d0c01a428110d0dec5d`, 764 entries (`START HERE.html`, `MANIFEST.json`, `SOURCES.json`, `READ ME.txt`, `Game/`, `Screens/`). Extract once and open `START HERE.html`. The extracted copy verified with **763 hashes, 142 images, 13 fields, Opening C lock, V5 preserved, People/Courts/Stories/Laws/Drafting + refinement interactions OK** (exit 0).

## Reproduction

Run from this worktree with pinned commits reachable, Node and Python 3, and the local QA dependency folder (`NODE_PATH=/d/Documents/Federalis/Graphics-QA-Dependencies/node_modules`). The legacy save fixture is local at `qa-report/legacy-264.json`.

```
rm -rf dist/ChamberV6 && python tools/qa/comparison-v6/build.py
LOG=docs/chamber-v6/browser.json node tools/qa/comparison-v6/check.cjs        # full 4-size browser matrix
LOG=docs/chamber-v6/contrast.json node tools/qa/comparison-v6/contrast.cjs    # actual-pixel contrast, 76 screens
node tools/qa/comparison-v6/review.cjs                                       # supplementary 1440 review captures
python tools/qa/comparison-v6/bundle.py dist/Federalis-Chamber-V6-1216.zip    # clean worktree only
node tools/qa/comparison-v6/verify.cjs <extracted-folder>                    # verify extracted single ZIP
```
