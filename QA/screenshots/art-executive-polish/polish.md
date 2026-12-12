# Executive desk polish — before / after

Runner: `node tools/qa/art-director/executive-parity.js` (baseline with `EX_TREE` + `EX_BASELINE=1`) ·
Comparison: `node tools/qa/art-director/executive-polish.js`

- Baseline revision: `b52bbe90d6b3d31d4e8c14c1f6e71797a108bad0` (role `baseline`)
- Polished revision: `7094d0a94d30dbf5568a75614ddb0e71406c98bd` (role `polished`)
- Desk blob: `af4f13d782e6` → `e9f50cdb7f4b`
- Styles blob: `06aa049d2622` → `f4fd11bd4e08`

| role @ width | first option y | in fold | titles in fold | column height | measure (est. chars) | document width | duplicate section names |
|---|---|---|---|---|---|---|---|
| pres @1440 | 644 → 472 (-26.7%) | yes → yes | 2 → 2 | 5461 → 4421 (-19%) | 72 | 1162 → 1164 | none |
| pres @1920 | 557 → 413 (-25.9%) | yes → yes | 2 → 3 | 5308 → 4105 (-22.7%) | 74 | 1218 → 1220 | none |
| gov @1440 | 642 → 478 (-25.5%) | yes → yes | 2 → 3 | 5512 → 4449 (-19.3%) | 72 | 1162 → 1164 | none |
| gov @1920 | 685 → 419 (-38.8%) | yes → yes | 3 → 4 | 5569 → 4117 (-26.1%) | 74 | 1298 → 1220 | none |
| obs @1440 | — | no → no | 0 → 0 | 895 → 1002 (12%) | 0 | 0 → 0 | none |
| obs @1920 | — | no → no | 0 → 0 | 1009 → 1009 (0%) | 0 | 0 → 0 | none |

## Goals

- **pass** — `evidence.before.role`
- **pass** — `evidence.after.role`
- **pass** — `evidence.base`
- **pass** — `design.changed`
- **pass** — `desk.pres@1440.drawn`
- **pass** — `desk.pres@1440.optionInFold`
- **pass** — `desk.pres@1440.firstOption`
- **pass** — `desk.pres@1440.titles`
- **pass** — `desk.pres@1440.optionsInFold`
- **pass** — `desk.pres@1440.optionsInFoldGain`
- **pass** — `desk.pres@1440.height`
- **pass** — `desk.pres@1440.measure`
- **pass** — `desk.pres@1440.decisions`
- **pass** — `desk.pres@1440.options`
- **pass** — `desk.pres@1440.memos`
- **pass** — `headings.pres@1440.repeat`
- **pass** — `labels.pres@1440.repeat`
- **pass** — `labels.pres@1440.repeatWords`
- **pass** — `labels.pres@1440.count`
- **pass** — `a11y.pres@1440.contrast`
- **pass** — `a11y.pres@1440.overflow`
- **pass** — `a11y.pres@1440.names`
- **pass** — `a11y.pres@1440.handlers`
- **pass** — `desk.pres@1920.drawn`
- **pass** — `desk.pres@1920.optionInFold`
- **pass** — `desk.pres@1920.firstOption`
- **pass** — `desk.pres@1920.titles`
- **pass** — `desk.pres@1920.optionsInFold`
- **pass** — `desk.pres@1920.height`
- **pass** — `desk.pres@1920.measure`
- **pass** — `desk.pres@1920.decisions`
- **pass** — `desk.pres@1920.options`
- **pass** — `desk.pres@1920.memos`
- **pass** — `headings.pres@1920.repeat`
- **pass** — `labels.pres@1920.repeat`
- **pass** — `labels.pres@1920.repeatWords`
- **pass** — `labels.pres@1920.count`
- **pass** — `a11y.pres@1920.contrast`
- **pass** — `a11y.pres@1920.overflow`
- **pass** — `a11y.pres@1920.names`
- **pass** — `a11y.pres@1920.handlers`
- **pass** — `desk.gov@1440.drawn`
- **pass** — `desk.gov@1440.optionInFold`
- **pass** — `desk.gov@1440.firstOption`
- **pass** — `desk.gov@1440.titles`
- **pass** — `desk.gov@1440.optionsInFold`
- **pass** — `desk.gov@1440.optionsInFoldGain`
- **pass** — `desk.gov@1440.height`
- **pass** — `desk.gov@1440.measure`
- **pass** — `desk.gov@1440.decisions`
- **pass** — `desk.gov@1440.options`
- **pass** — `desk.gov@1440.memos`
- **pass** — `headings.gov@1440.repeat`
- **pass** — `labels.gov@1440.repeat`
- **pass** — `labels.gov@1440.repeatWords`
- **pass** — `labels.gov@1440.count`
- **pass** — `a11y.gov@1440.contrast`
- **pass** — `a11y.gov@1440.overflow`
- **pass** — `a11y.gov@1440.names`
- **pass** — `a11y.gov@1440.handlers`
- **pass** — `desk.gov@1920.drawn`
- **pass** — `desk.gov@1920.optionInFold`
- **pass** — `desk.gov@1920.firstOption`
- **pass** — `desk.gov@1920.titles`
- **pass** — `desk.gov@1920.optionsInFold`
- **pass** — `desk.gov@1920.height`
- **pass** — `desk.gov@1920.measure`
- **pass** — `desk.gov@1920.decisions`
- **pass** — `desk.gov@1920.options`
- **pass** — `desk.gov@1920.memos`
- **pass** — `headings.gov@1920.repeat`
- **pass** — `labels.gov@1920.repeat`
- **pass** — `labels.gov@1920.repeatWords`
- **pass** — `labels.gov@1920.count`
- **pass** — `a11y.gov@1920.contrast`
- **pass** — `a11y.gov@1920.overflow`
- **pass** — `a11y.gov@1920.names`
- **pass** — `a11y.gov@1920.handlers`
- **pass** — `obs.1440.isObserver`
- **pass** — `obs.1440.atmosphere`
- **pass** — `obs.1440.height`
- **pass** — `headings.obs@1440.repeat`
- **pass** — `labels.obs@1440.repeat`
- **pass** — `labels.obs@1440.repeatWords`
- **pass** — `a11y.obs@1440.contrast`
- **pass** — `a11y.obs@1440.overflow`
- **pass** — `a11y.obs@1440.names`
- **pass** — `a11y.obs@1440.handlers`
- **pass** — `obs.1920.isObserver`
- **pass** — `obs.1920.atmosphere`
- **pass** — `obs.1920.height`
- **pass** — `headings.obs@1920.repeat`
- **pass** — `labels.obs@1920.repeat`
- **pass** — `labels.obs@1920.repeatWords`
- **pass** — `a11y.obs@1920.contrast`
- **pass** — `a11y.obs@1920.overflow`
- **pass** — `a11y.obs@1920.names`
- **pass** — `a11y.obs@1920.handlers`
- **pass** — `width.pres-gov@1440`
- **pass** — `width.pres-gov@1920`
- **pass** — `capture.pres@1440.changed`
- **pass** — `capture.pres@1920.changed`
- **pass** — `capture.gov@1440.changed`
- **pass** — `capture.gov@1920.changed`
- **pass** — `capture.obs@1440.changed`
- **pass** — `capture.obs@1920.changed`
- **pass** — `capture.volume`
- **pass** — `capture.all`

## Captures

| view | before | after | bytes |
|---|---|---|---|
| pres@1440 | `QA/screenshots/art-executive-polish/before-pres@1440.png` | `QA/screenshots/art-executive-polish/pres@1440.png` | 361667 → 393127 |
| pres@1920 | `QA/screenshots/art-executive-polish/before-pres@1920.png` | `QA/screenshots/art-executive-polish/pres@1920.png` | 442103 → 473187 |
| gov@1440 | `QA/screenshots/art-executive-polish/before-gov@1440.png` | `QA/screenshots/art-executive-polish/gov@1440.png` | 340184 → 377667 |
| gov@1920 | `QA/screenshots/art-executive-polish/before-gov@1920.png` | `QA/screenshots/art-executive-polish/gov@1920.png` | 436123 → 465928 |
| obs@1440 | `QA/screenshots/art-executive-polish/before-obs@1440.png` | `QA/screenshots/art-executive-polish/obs@1440.png` | 240695 → 320757 |
| obs@1920 | `QA/screenshots/art-executive-polish/before-obs@1920.png` | `QA/screenshots/art-executive-polish/obs@1920.png` | 246304 → 333035 |

Every view capture differs, and the total capture volume moved 14.3%.
