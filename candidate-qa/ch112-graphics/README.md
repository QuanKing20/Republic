# CH112 — Independent graphical and artistic quality audit

Presentation-only audit and correction of all 15 desktop tabs at 1280, 1440 and 1920 widths, including scaled desktop interfaces (125% interface, 120% text).

- Base branch: `chatgpt/studio-campaign-portrait-alignment-1221` at `c55b53d79070d2c259c811713ec08405164e62db` (includes #527 `9e03d64fef8ab816d8466f26dd8a89c449d509c3` and #528 `8a7b7117e09705055795627bee8a6fc0ad2e1a56`).
- Work branch: `freebuff/ch112-graphics-audit-1221` — draft PR only, no production merge.
- Claim in #65: https://github.com/QuanKing20/Republic/issues/65#issuecomment-7925798072 and addendum (pre-edit findings + pin path): https://github.com/QuanKing20/Republic/issues/65#issuecomment-7926470265

## Scope and changed files

All corrections live in one new final overlay, `desktop-preview/src/ch112-graphics.css`, linked after `src/ch111-graphics.css` in `desktop-preview/index.html`. No existing CSS layer, JS, gameplay, save, catalog, portrait asset or test assertion was changed.

| Path | Change |
| --- | --- |
| `desktop-preview/src/ch112-graphics.css` | New scoped presentation overlay (all fixes below) |
| `desktop-preview/index.html` | One stylesheet link after CH111 |
| `desktop-preview/tools/runtime-profile/inventory.json` | Register overlay; refresh `index.html` hash (1706 entries, 1538 assets) |
| `desktop-preview/tools/runtime-profile/launch.cjs` | Refresh inventory SHA pin |
| `candidate-qa/verify-studio-2031.cjs` | Pin-only refresh of inventory SHA, launcher SHA and 1706 file count |
| `candidate-qa/ch112-graphics/` | Evidence pack: metrics, provenance, before/after screenshots, test receipts |

## Measured corrections

Probe values compare the same saved state (OH / Democrat / seed 45123, two quarters advanced) with the overlay disabled (before) and enabled (after) on the same page. Raw values: `metrics/defect-probe.json`, `metrics/audit-summary.json`, `metrics/scroll-summary.json`.

| # | Screen | Defect | Before | After |
| --- | --- | --- | --- | --- |
| D1 | Legislature | Chamber masthead tabs swallowed by the foundation button rule; all four rendered solid gold | 4 solid gold tabs; tab height 30px | 0 solid gold tabs; 3 transparent inactive tabs + 1 translucent active tab with gold underline and star; height 34px |
| D1 | Legislature | Active "your chamber" star gold on gold | Star contrast **1.00** (gold `rgb(244,205,133)` on same) | Star contrast **10.36** on translucent backdrop (`rgb(34,36,36)`) |
| D1 | Legislature | "Open profile" / "Project vote" secondary buttons rendered as primary gold | Solid gold fill `rgb(244,205,133)`, dark text, 30px | Dark secondary gradient `rgb(33,50,67)→rgb(24,37,51)`, light text, 34px |
| D1 | Legislature | Chamber actions and name links below target | 18 short buttons; name links 24px | 0 short buttons; links 34px |
| D2 | Legislature @1280, 125%/120% | Seating panel refused to shrink and spilled into Chamber business | Column scrollWidth 234 vs clientWidth 198 (+36px); seating 233 vs 196 (+37px); seating plan right edge 942 vs business column left 912.5 (**29.5px overlap**) | Column 198/198; seating 196/196; plan right edge 881.5 (**30.5px clear**); overflowing elements 0 |
| D3 | History | "Allies and rivals" text spilled below its card border | clientHeight 159 vs scrollHeight 183; text spill **22.8px** | clientHeight = scrollHeight = 198; text spill **0px** |
| D4 | Stories | CH67 decision options touched; disabled label ran into lock reason; cost on its own block line | display block, gap normal, option gap 0px, label/reason gap 0px, cost display block | flex, gap 8px, option gap 8px, label/reason gap 8px + 1px divider, cost inline pill, min height 38px |
| D5 | Draft | Suggested-provision chips were 23px tall | 10 buttons, min/max height **23px**, padding 2px | 10 buttons, min/max height **34px**, padding 6px 12px |
| D6 | Office | Desk tabs, "Hide" control and name links below target | tabs 32px, Hide 19.4px, links 24px, 8 short buttons | tabs 36px, Hide 34px, links 34px, 0 short buttons |
| D7 | People | Segments, group rows, column keys, quick chips and links below target | 32 / 30 / 28 / 33.5 / 24px; 19 short buttons | 36 / 34 / 34 / 34 / 34px; 0 short buttons |
| D8 | Elections | Race controls below target; help glyph under 11px | 21 short buttons; help glyph 10.5px | 0 short buttons; help glyph 11.5px |
| D9 | Executive | Cabinet name actions below target | 28.4px; 7 short buttons | 34px; 0 short buttons |

## Audit results — all 15 tabs, 6 configurations

Each configuration covers Office, Stories, People, Elections, Legislature, Draft, Laws, Executive, Courts, Justice, State, Economy, Energy, News, History.

| Config | Tabs | Clipped text | Short controls (<34px) | Overflowing elements | Low contrast | Visible tiny text (<11px) | Root overflow | Errors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1280×800 unscaled, before → after | 15 | 0 → 0 | 84 → **0** | 0 → 0 | 1 → **0** | 1 → **0** | 0 → 0 | 0 |
| 1440×900 unscaled, before → after | 15 | 0 → 0 | 83 → **0** | 0 → 0 | 1 → **0** | 1 → **0** | 0 → 0 | 0 |
| 1920×1080 unscaled, before → after | 15 | 0 → 0 | 85 → **0** | 0 → 0 | 1 → **0** | 1 → **0** | 0 → 0 | 0 |
| 1280×800 @125%/120%, before → after | 15 | 0 → 0 | 29 → **0** | 2 → **0** | 1 → **0** | 1 → **0** | 0 → 0 | 0 |
| 1440×900 @125%/120%, before → after | 15 | 0 → 0 | 29 → **0** | 0 → 0 | 1 → **0** | 1 → **0** | 0 → 0 | 0 |
| 1920×1080 @125%/120%, before → after | 15 | 0 → 0 | 29 → **0** | 0 → 0 | 1 → **0** | 1 → **0** | 0 → 0 | 0 |

Before short-control distribution at 1440: Office 8, People 19, Elections 21, Legislature 18, Draft 10, Executive 7. At scaled widths: Office 4, People 4, Elections 2, Legislature 9, Draft 10 (rendered at 1.25× zoom; CSS targets were still under 34px after scaling).

Portrait presentation: every configuration loads 142 portrait elements with 0 monograms and 0 broken images. Square 26×26 committee/leadership thumbnails use `object-fit: cover` (crop, not stretch) — logged intentionally as `portraitCrops: 6`. `studio-2031-browser.cjs` confirms 1608/1608 painted and decoded.

## Scroll sweep — 0/25/50/75/100% of every tab

| Config | Captured states before → after | Short controls | Overflow | Low contrast | Visible tiny text | Clipped |
| --- | --- | --- | --- | --- | --- | --- |
| 1280 | 75 → 75 | 420 → **0** | 0 → 0 | 5 → **0** | 5 → **0** | 0 → 0 |
| 1440 | 71 → 71 | 415 → **0** | 0 → 0 | 5 → **0** | 5 → **0** | 0 → 0 |
| 1920 | 67 → 67 | 425 → **0** | 0 → 0 | 5 → **0** | 5 → **0** | 0 → 0 |
| 1280 @125%/120% | 75 → 75 | 145 → **0** | 10 → **0** | 5 → **0** | 5 → **0** | 0 → 0 |
| 1440 @125%/120% | 75 → 75 | 145 → **0** | 0 → 0 | 5 → **0** | 5 → **0** | 0 → 0 |
| 1920 @125%/120% | 71 → 71 | 145 → **0** | 0 → 0 | 5 → **0** | 5 → **0** | 0 → 0 |

Scroll state count differs by width because lazily rendered People rows alter max scroll. Pending lazy image decode is unchanged and not an error; the studio browser suite decodes every portrait.

## Screenshots

- `screenshots/before/<cfg>-<tab>.jpg` and `screenshots/after/<cfg>-<tab>.jpg`: all 15 tabs at all 6 configurations (90 before + 90 after, JPEG q82 from lossless Playwright PNG captures; dimensions unchanged).
  - Config names: `1280`, `1440`, `1920`, `1280-s125-t120`, `1440-s125-t120`, `1920-s125-t120`.
- `screenshots/before/history-1440-p100.png` and `screenshots/after/history-1440-p100.png`: full-resolution scrolled comparison of the History "Allies and rivals" card spill.
- Key visual comparisons: `screenshots/before/legislature-1440-s125-t120.jpg` vs `after/...` (masthead tabs, star, secondary buttons); `legislature-1280-s125-t120` (seating fit); `stories-1440` (option spacing and lock reason); `draft-1440` (suggestion chips); `people-1440-s125-t120`; `elections-1440-s125-t120`.

## Regression receipts

All commands run against this branch; logs and JSON receipts are in `tests/`.

| Check | Result | Receipt |
| --- | --- | --- |
| `node candidate-qa/graphics-showcase/graphics-review.cjs desktop-preview candidate-qa/ch112-graphics/tests/graphics-review.json` | PASS exit 0 — 6 native pairs, 45 tab/config cases, 386 controls, 567 decoded images, 0 clips/overflow/broken images, exact save/RNG parity, 0 font/HTTP/page errors | `tests/graphics-review.log`, `tests/graphics-review.json` |
| `node candidate-qa/verify-studio-2031.cjs desktop-preview` | PASS exit 0 — 1706 runtime files, 1538 assets, 20 gameplay suites, 1512 distinct portrait paths, 90 repainted stages, all studio generation checks | `tests/verify-studio-2031.log` |
| `node candidate-qa/studio-2031-browser.cjs desktop-preview candidate-qa/ch112-graphics/tests/studio-2031-browser.json` | PASS exit 0 — 60 tab cases, 16 portrait cases, 1608/1608 rows painted/decoded, 0 tab overflow, 0 clipped controls, 0 focus failures, 0 errors | `tests/studio-2031-browser.log`, `tests/studio-2031-browser.json` |
| `node candidate-qa/campaign-depth-browser.cjs desktop-preview` | PASS exit 0 — real campaign portrait beside name, rival refusal, profile navigation, exact save/RNG (`id 27, Dana Lombardi`) | `tests/campaign-depth-browser.log` |
| `node candidate-qa/executive-portrait-readability-2029.cjs desktop-preview candidate-qa/ch112-graphics/tests/executive-portrait-readability-2029.json` | PASS exit 0 — 4 configs; same portrait sources, larger faces (54×68 at 1280, 62×78 at 1440/1920, 68×85.5 scaled) and larger text | `tests/executive-portrait-readability-2029.log`, `.json` |
| `node candidate-qa/archive-polish-browser.cjs desktop-preview` | PASS exit 0 — 6 cases, 7 events, exact save parity, 0 errors | `tests/archive-polish-browser.log`, `tests/archive-polish-receipt.json` |
| `node tools/qa/repository-audit.js` | PASS exit 0 — JS 1181 pass/0 fail, JSON 488 pass/0 fail, Python 150 pass/0 fail, 100 findings, 0 high | `tests/repository-audit.log` |

## Notes

- People `.r80-party` spans are intentionally `font-size: 0` duplicate party labels in the compact layout; they are reported separately as `hiddenZeroSizeTiny` (98 at 1440 and scaled configs) and excluded from visible tiny text. They were unchanged.
- Legislature "62 of 99 likely yea" is the complete label generated by `legislature.js`; it is not clipped.
- The CH112 unlabeled-button, focus-visible outline, contrast, clipping and overflow checks are all zero; keyboard focus behavior is additionally exercised by `studio-2031-browser.cjs`.
- Only desktop was in scope. No gameplay, state, save, catalog, JS, asset or production-merge changes.
