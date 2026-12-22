# CH140 — Third-pass desktop graphical refinement evidence

**Base:** exact #570 commit `4b204ed1c6370b7f41fc6b2c132c19323b747b33` (PR #570 branch `chatgpt/ch137-combine-1222`).
**Branch:** `freebuff/ch140-visual-refinement-1222`.
**Claim:** https://github.com/QuanKing20/Republic/issues/65#issuecomment-7950627318.

Draft only — no production merge requested. Presentation-only: one new overlay
`desktop-preview/src/ch140-refinement.css` linked after `ch131-refinement.css`,
inventory/launcher pin refresh (1778 → 1779 entries, 1608 assets unchanged),
pin/count refresh in `candidate-qa/verify-ch137-combined.cjs`, the updated
Stories chronology expectation in `candidate-qa/ch131-refinement-browser.cjs`,
and the new `candidate-qa/ch140-refinement-browser.cjs`. No gameplay, RNG, save
schema, historical gate, portrait asset, JavaScript or earlier CSS layer changed.
No mobile work.

## What changed (same save, overlay toggled in one page)

### 1. Elections hero — dark campaign treatment replaces the office scene

Base `elections.css:784` drew `assets/scenes/campaign-hq.webp` (an office
interior with desks and laptops) behind "Win the nomination". The CH140 layer
clears that image and builds the backdrop from five CSS gradient layers only:
deep ink ground, warm rally spotlight behind the race line, cool rim light,
faint stage-light pinstripes and a quiet gold bunting strip above the gold rule.

| Config | Scene URL | CSS gradient layers | Background colour | Hero height | Hero title | Title contrast | Overlaps |
|---|---|---|---|---|---|---|---|
| 1280 | yes → **no** | 1 → **5** | transparent → `rgb(16,20,38)` | 74 → 74 | 26.88px → 26.88px | 16.69:1 | 0 → 0 |
| 1440 | yes → **no** | 1 → **5** | transparent → `rgb(16,20,38)` | 78 → 78 | 30.24px → 30.24px | 16.69:1 | 0 → 0 |
| 1920 | yes → **no** | 1 → **5** | transparent → `rgb(16,20,38)` | 79 → 79 | 31px → 31px | 16.69:1 | 0 → 0 |
| 1280-s125-t120 | yes → **no** | 1 → **5** | transparent → `rgb(16,20,38)` | 123 → 123 | 27.6px → 27.6px | 16.69:1 | 0 → 0 |
| 1440-s125-t120 | yes → **no** | 1 → **5** | transparent → `rgb(16,20,38)` | 128 → 128 | 31.2px → 31.2px | 16.69:1 | 0 → 0 |
| 1920-s125-t120 | yes → **no** | 1 → **5** | transparent → `rgb(16,20,38)` | 110 → 110 | 37.2px → 37.2px | 16.69:1 | 0 → 0 |

No geometry moved; the CH131 hero composition is intact.

### 2. Stories chronology — fits its entries and stays sticky

CH131 forced `min-height: max(420px, calc(100vh - 360px))` on the chronology
rail and pinned "In the papers…" to the bottom with `margin-top:auto`. With
three entries that left a large empty panel. CH140 returns the rail to natural
height; the ch67 `position: sticky`, `top: 8px` and scroll cap remain.

| Config | Feed height | Forced min-height | Feed / agenda fill | Sticky | Sticky top after scroll |
|---|---|---|---|---|---|
| 1280 | 440 → **418px** | 440px → **0px** | 0.37 → 0.35 | sticky | sticky (top 8px) |
| 1440 | 540 → **418px** | 540px → **0px** | 0.45 → 0.35 | sticky | **8px** at scroll 640 |
| 1920 | 720 → **418px** | 720px → **0px** | 0.72 → 0.42 | sticky | **8px** (max scroll 331) |
| 1280-s125-t120 | 557 → 572px | 440px → **0px** | 0.26 → 0.26 | sticky | sticky (top 8px) |
| 1440-s125-t120 | 675 → **572px** | 540px → **0px** | 0.37 → 0.31 | sticky | sticky (top 8px) |
| 1920-s125-t120 | 900 → **572px** | 720px → **0px** | 0.57 → 0.36 | sticky | sticky (top 8px) |

The 1280-s125 feed is 15px taller than its old forced minimum because its
content is 572px at 125% interface + 120% text; the dead stretch is gone, the
bottom slack is 34px of padding. All six configs keep `position: sticky` and
pin at 8px in the verifier scroll test; the 1440/1920 audit records the same.

### 3. Press views — 34px minimum targets

Independent inspection of the five Press views found sub-34px buttons in the
alternate views (pre-existing in base, identical before/after CH140): Chamber
Gallery/Folio navigation 32px, story-filter controls 25px, link-style "Open Poll
Watch"/"Show more" controls 29px at 125% interface, and shipped Press outlet
tabs 31px. CH140 raises them to 34px with min-height only.

Audit issue totals across **180 tab states + 60 Press states**:

| State | Clipped | <11px text | Short buttons (<34px) | Overflow | Low contrast | Root overflow |
|---|---|---|---|---|---|---|
| Before | 0 | 0 | **114** | 0 | 0 | 0 |
| After | 0 | 0 | **0** | 0 | 0 | 0 |

## Independent inspection coverage

- **15 desktop tabs** × **6 configs** × before/after = 180 states: Office, Stories, People, Elections, Legislature, Draft, Laws, Executive, Courts, Justice, State, Economy, Energy, News, History. 0 page errors, 0 failed requests.
- **Alternate Press views** × 6 configs × before/after = 60 states: Print (A, default News), Broadcast (B), Chamber Gallery (C), Chamber Folio (D), Original. 0 page errors; all views keep 0 clipped text, 0 <11px text, 0 overflow, 0 low contrast, 0 root overflow after CH140.
- **Typography:** shared masthead ramp stays 30px/700 at 1280/1440/1920 and 36px/700 at 125% + 120% (`ch131-refinement-browser.cjs`: 6 masthead checks). Minimum heading 12px; minimum label 11px at 100% and 12px scaled; median label 13px at 100% and 15.6px scaled. Press masthead titles 38.4px (1280) / 41px (1440, 1920) / 46.08–49.2px scaled; Print/Broadcast root titles 41px desktop.
- **Contrast:** 0 low-contrast text nodes before and after in all 240 states; Elections hero title 16.69:1 against its new ground.
- **Overflow:** 0 clipped labels, 0 horizontal overflow elements, 0 root/view horizontal overflow before and after.
- **Geometry:** Elections hero heights and title sizes unchanged; Stories feed height reduced by 122px (1440), 302px (1920), 103px (1440-s125), 328px (1920-s125); Press views keep their column geometry with 34px controls.
- **Screenshots:** full same-save before/after corpus of 240 JPEGs (120 tabs + 60 Press × 2) is in the workspace at `.visual/ch140-final/{before,after}/`. This pack commits 68 representative pairs (34 per state): all 15 tabs at 1440, all 5 Press views at 1440, Elections and Stories at the other five configs, and Press Gallery/Folio at 1280-s125 and 1920-s125.

## Verification

All from worktree `ch140-visual-refinement-1222` with
`NODE_PATH="C:/Users/dquan/Projects/Republic/node_modules"`:

- `node candidate-qa/ch140-refinement-browser.cjs desktop-preview candidate-qa/ch140-refinement/receipt.json` → **PASS** 90 tab probes + 30 Press view probes across 6 configs, same-save save/RNG/DOM-text parity, Elections hero checks (no URL, ≥4 gradient layers, dark ground, contrast ≥7, no overlap, title one line, height caps), Stories checks (sticky position/top 8px, natural min-height, fit, no stretch, pins on scroll), Press button ≥34px checks. Log: `verification/ch140-browser.log`; receipt: `receipt.json`.
- `node candidate-qa/ch131-refinement-browser.cjs desktop-preview <tmp receipt>` → **PASS** 36 same-save overlay probes + 6 masthead checks. Stories assertions were updated from the superseded forced-fill expectation to natural-height fit ≤48px slack and sticky position; the 1440/1920 sticky scroll checks and all other CH131 assertions are unchanged. Log: `verification/ch131-refinement.log`.
- `node candidate-qa/verify-ch137-combined.cjs desktop-preview` → **exit 0**: `Verified all 1779 runtime files and launcher`, `All thirty-seven gameplay suites passed`, portrait/history/save checks passed. Pin, launcher hash and file count refreshed for the new overlay entry; no assertions removed. Log: `verification/verify-ch137-combined.log`.
- `node candidate-qa/ch126-graphics-browser.cjs desktop-preview` → **PASS** 24 same-state report graphics probes, text/save/RNG parity. Log: `verification/ch126-graphics.log`.
- `node candidate-qa/ch124-graphics-browser.cjs desktop-preview` → **PASS** 6 same-state overlay probes, save/RNG parity. Log: `verification/ch124-graphics.log`.
- Audit tool: workspace `.visual/ch140-audit.cjs` (fixed save: OH, D, seed 45123, ix -40, comp, 2 quarters advanced; same save for before/after; overlay disabled/enabled in the same page). Metrics: `metrics.json`, `summary.txt`, full audit: `audit-final.json`.

## Flags

- `candidate-qa/ch131-refinement-browser.cjs` was changed only in its Stories block because CH140 explicitly supersedes the forced tall chronology fill. No other historical verifier was changed; `verify-ch137-combined.cjs` is pin/count only. Earlier `verify-ch127-combined.cjs` and studio verifiers keep their historical pins unchanged.
- Press button heights were a pre-existing issue found by the extended Press-view audit, not caused by CH140; fixed in the CH140 overlay.
- The exported audit uses one fixed deterministic save; it does not cover other careers or mobile widths (out of scope).
