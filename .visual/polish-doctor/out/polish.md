# Executive desk polish — before / after (corrected instrument)

Runner: `node tools/qa/art-director/executive-parity.js` (baseline with `EX_TREE` + `EX_BASELINE=1`) ·
Comparison: `node tools/qa/art-director/executive-polish.js`

- Baseline revision: `b52bbe90d6b3d31d4e8c14c1f6e71797a108bad0` (role `baseline`)
- Polished revision: `9fac5e8bf0d297d942f70629df52217d9ccf8219` (role `polished`)
- Desk blob: `af4f13d782e6` → `34a9aac421c0`
- Fold = dock top − ribbon, in the same coordinates as every rectangle below. Viewports: [[1280,720],[1440,900],[1920,1080],[2560,1440]].

| role @ width | fold | first option y | first option fully visible | option rows fully visible | titles above the dock | column height | measure |
|---|---|---|---|---|---|---|---|
| pres @1280 | 545 | 664 → 413 (-37.8%) | no → yes | 0 → 1 | 1 → 2 | 5674 → 4656 (-17.9%) | 53 |
| pres @1440 | 735 | 644 → 472 (-26.7%) | yes → yes | 1 → 1 | 1 → 2 | 5461 → 4377 (-19.8%) | 72 |
| pres @1920 | 915 | 557 → 391 (-29.8%) | yes → yes | 2 → 3 | 2 → 3 | 5308 → 4109 (-22.6%) | 74 |
| pres @2560 | 1221 | 746 → 524 (-29.8%) | yes → yes | 2 → 3 | 2 → 3 | 5368 → 4156 (-22.6%) | 74 |
| gov @1280 | 545 | 662 → 422 (-36.3%) | no → yes | 0 → 1 | 1 → 2 | 5854 → 4833 (-17.4%) | 52 |
| gov @1440 | 735 | 642 → 478 (-25.5%) | yes → yes | 1 → 1 | 1 → 2 | 5512 → 4421 (-19.8%) | 72 |
| gov @1920 | 915 | 685 → 397 (-42%) | yes → yes | 4 → 3 | 2 → 3 | 5569 → 4136 (-25.7%) | 74 |
| gov @2560 | 1221 | 917 → 532 (-42%) | yes → yes | 4 → 3 | 2 → 3 | 5634 → 4186 (-25.7%) | 74 |
| obs @1280 | 545 | — | no → no | 0 → 0 | 0 → 0 | 893 → 993 (11.2%) | 0 |
| obs @1440 | 735 | — | no → no | 0 → 0 | 0 → 0 | 895 → 983 (9.8%) | 0 |
| obs @1920 | 915 | — | no → no | 0 → 0 | 0 → 0 | 1009 → 1009 (0%) | 0 |
| obs @2560 | 1221 | — | no → no | 0 → 0 | 0 → 0 | 1010 → 1010 (0%) | 0 |
| em @1280 | 545 | 664 → 456 (-31.3%) | no → yes | 0 → 1 | 1 → 1 | 5820 → 4644 (-20.2%) | 53 |
| em @1440 | 735 | 644 → 524 (-18.6%) | yes → yes | 1 → 1 | 1 → 2 | 5570 → 4393 (-21.1%) | 72 |
| em @1920 | 915 | 557 → 442 (-20.6%) | yes → yes | 2 → 2 | 2 → 3 | 5417 → 4125 (-23.9%) | 74 |
| em @2560 | 1221 | 746 → 593 (-20.5%) | yes → yes | 2 → 2 | 2 → 3 | 5477 → 4171 (-23.8%) | 74 |

## Goals

- **pass** — `evidence.before.role`
- **pass** — `evidence.after.role`
- **pass** — `evidence.base`
- **pass** — `evidence.viewports`
- **pass** — `design.changed`
- **pass** — `instrument.pres@1280.ribbon`
- **pass** — `instrument.pres@1280.fold`
- **pass** — `instrument.before.pres@1280.fold`
- **pass** — `instrument.pres@1440.ribbon`
- **pass** — `instrument.pres@1440.fold`
- **pass** — `instrument.before.pres@1440.fold`
- **pass** — `instrument.pres@1920.ribbon`
- **pass** — `instrument.pres@1920.fold`
- **pass** — `instrument.before.pres@1920.fold`
- **pass** — `instrument.pres@2560.ribbon`
- **pass** — `instrument.pres@2560.fold`
- **pass** — `instrument.before.pres@2560.fold`
- **pass** — `instrument.gov@1280.ribbon`
- **pass** — `instrument.gov@1280.fold`
- **pass** — `instrument.before.gov@1280.fold`
- **pass** — `instrument.gov@1440.ribbon`
- **pass** — `instrument.gov@1440.fold`
- **pass** — `instrument.before.gov@1440.fold`
- **pass** — `instrument.gov@1920.ribbon`
- **pass** — `instrument.gov@1920.fold`
- **pass** — `instrument.before.gov@1920.fold`
- **pass** — `instrument.gov@2560.ribbon`
- **pass** — `instrument.gov@2560.fold`
- **pass** — `instrument.before.gov@2560.fold`
- **pass** — `instrument.obs@1280.ribbon`
- **pass** — `instrument.obs@1280.fold`
- **pass** — `instrument.before.obs@1280.fold`
- **pass** — `instrument.obs@1440.ribbon`
- **pass** — `instrument.obs@1440.fold`
- **pass** — `instrument.before.obs@1440.fold`
- **pass** — `instrument.obs@1920.ribbon`
- **pass** — `instrument.obs@1920.fold`
- **pass** — `instrument.before.obs@1920.fold`
- **pass** — `instrument.obs@2560.ribbon`
- **pass** — `instrument.obs@2560.fold`
- **pass** — `instrument.before.obs@2560.fold`
- **pass** — `instrument.em@1280.ribbon`
- **pass** — `instrument.em@1280.fold`
- **pass** — `instrument.before.em@1280.fold`
- **pass** — `instrument.em@1440.ribbon`
- **pass** — `instrument.em@1440.fold`
- **pass** — `instrument.before.em@1440.fold`
- **pass** — `instrument.em@1920.ribbon`
- **pass** — `instrument.em@1920.fold`
- **pass** — `instrument.before.em@1920.fold`
- **pass** — `instrument.em@2560.ribbon`
- **pass** — `instrument.em@2560.fold`
- **pass** — `instrument.before.em@2560.fold`
- **pass** — `desk.pres@1280.drawn`
- **pass** — `desk.pres@1280.optionInFold`
- **pass** — `desk.pres@1280.firstOption`
- **pass** — `desk.pres@1280.optionRows`
- **pass** — `desk.pres@1280.titles`
- **pass** — `desk.pres@1280.height`
- **pass** — `desk.pres@1280.measure`
- **pass** — `desk.pres@1280.decisions`
- **pass** — `desk.pres@1280.options`
- **pass** — `desk.pres@1280.memos`
- **pass** — `desk.pres@1280.noOverflow`
- **pass** — `headings.pres@1280.repeat`
- **pass** — `labels.pres@1280.repeat`
- **pass** — `labels.pres@1280.repeatWords`
- **pass** — `labels.pres@1280.count`
- **pass** — `a11y.pres@1280.contrast`
- **pass** — `a11y.pres@1280.overflow`
- **pass** — `a11y.pres@1280.names`
- **pass** — `a11y.pres@1280.handlers`
- **pass** — `desk.pres@1440.drawn`
- **pass** — `desk.pres@1440.optionInFold`
- **pass** — `desk.pres@1440.firstOption`
- **pass** — `desk.pres@1440.optionRows`
- **pass** — `desk.pres@1440.titles`
- **pass** — `desk.pres@1440.height`
- **pass** — `desk.pres@1440.measure`
- **pass** — `desk.pres@1440.decisions`
- **pass** — `desk.pres@1440.options`
- **pass** — `desk.pres@1440.memos`
- **pass** — `desk.pres@1440.noOverflow`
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
- **pass** — `desk.pres@1920.optionRows`
- **pass** — `desk.pres@1920.titles`
- **pass** — `desk.pres@1920.height`
- **pass** — `desk.pres@1920.measure`
- **pass** — `desk.pres@1920.decisions`
- **pass** — `desk.pres@1920.options`
- **pass** — `desk.pres@1920.memos`
- **pass** — `desk.pres@1920.noOverflow`
- **pass** — `headings.pres@1920.repeat`
- **pass** — `labels.pres@1920.repeat`
- **pass** — `labels.pres@1920.repeatWords`
- **pass** — `labels.pres@1920.count`
- **pass** — `a11y.pres@1920.contrast`
- **pass** — `a11y.pres@1920.overflow`
- **pass** — `a11y.pres@1920.names`
- **pass** — `a11y.pres@1920.handlers`
- **pass** — `desk.pres@2560.drawn`
- **pass** — `desk.pres@2560.optionInFold`
- **pass** — `desk.pres@2560.firstOption`
- **pass** — `desk.pres@2560.optionRows`
- **pass** — `desk.pres@2560.titles`
- **pass** — `desk.pres@2560.height`
- **pass** — `desk.pres@2560.measure`
- **pass** — `desk.pres@2560.decisions`
- **pass** — `desk.pres@2560.options`
- **pass** — `desk.pres@2560.memos`
- **pass** — `desk.pres@2560.noOverflow`
- **pass** — `headings.pres@2560.repeat`
- **pass** — `labels.pres@2560.repeat`
- **pass** — `labels.pres@2560.repeatWords`
- **pass** — `labels.pres@2560.count`
- **pass** — `a11y.pres@2560.contrast`
- **pass** — `a11y.pres@2560.overflow`
- **pass** — `a11y.pres@2560.names`
- **pass** — `a11y.pres@2560.handlers`
- **pass** — `desk.gov@1280.drawn`
- **pass** — `desk.gov@1280.optionInFold`
- **pass** — `desk.gov@1280.firstOption`
- **pass** — `desk.gov@1280.optionRows`
- **pass** — `desk.gov@1280.titles`
- **pass** — `desk.gov@1280.height`
- **pass** — `desk.gov@1280.measure`
- **pass** — `desk.gov@1280.decisions`
- **pass** — `desk.gov@1280.options`
- **pass** — `desk.gov@1280.memos`
- **pass** — `desk.gov@1280.noOverflow`
- **pass** — `headings.gov@1280.repeat`
- **pass** — `labels.gov@1280.repeat`
- **pass** — `labels.gov@1280.repeatWords`
- **pass** — `labels.gov@1280.count`
- **pass** — `a11y.gov@1280.contrast`
- **pass** — `a11y.gov@1280.overflow`
- **pass** — `a11y.gov@1280.names`
- **pass** — `a11y.gov@1280.handlers`
- **pass** — `desk.gov@1440.drawn`
- **pass** — `desk.gov@1440.optionInFold`
- **pass** — `desk.gov@1440.firstOption`
- **pass** — `desk.gov@1440.optionRows`
- **pass** — `desk.gov@1440.titles`
- **pass** — `desk.gov@1440.height`
- **pass** — `desk.gov@1440.measure`
- **pass** — `desk.gov@1440.decisions`
- **pass** — `desk.gov@1440.options`
- **pass** — `desk.gov@1440.memos`
- **pass** — `desk.gov@1440.noOverflow`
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
- **pass** — `desk.gov@1920.optionRows`
- **pass** — `desk.gov@1920.titles`
- **pass** — `desk.gov@1920.height`
- **pass** — `desk.gov@1920.measure`
- **pass** — `desk.gov@1920.decisions`
- **pass** — `desk.gov@1920.options`
- **pass** — `desk.gov@1920.memos`
- **pass** — `desk.gov@1920.noOverflow`
- **pass** — `headings.gov@1920.repeat`
- **pass** — `labels.gov@1920.repeat`
- **pass** — `labels.gov@1920.repeatWords`
- **pass** — `labels.gov@1920.count`
- **pass** — `a11y.gov@1920.contrast`
- **pass** — `a11y.gov@1920.overflow`
- **pass** — `a11y.gov@1920.names`
- **pass** — `a11y.gov@1920.handlers`
- **pass** — `desk.gov@2560.drawn`
- **pass** — `desk.gov@2560.optionInFold`
- **pass** — `desk.gov@2560.firstOption`
- **pass** — `desk.gov@2560.optionRows`
- **pass** — `desk.gov@2560.titles`
- **pass** — `desk.gov@2560.height`
- **pass** — `desk.gov@2560.measure`
- **pass** — `desk.gov@2560.decisions`
- **pass** — `desk.gov@2560.options`
- **pass** — `desk.gov@2560.memos`
- **pass** — `desk.gov@2560.noOverflow`
- **pass** — `headings.gov@2560.repeat`
- **pass** — `labels.gov@2560.repeat`
- **pass** — `labels.gov@2560.repeatWords`
- **pass** — `labels.gov@2560.count`
- **pass** — `a11y.gov@2560.contrast`
- **pass** — `a11y.gov@2560.overflow`
- **pass** — `a11y.gov@2560.names`
- **pass** — `a11y.gov@2560.handlers`
- **pass** — `obs.obs@1280.isObserver`
- **pass** — `obs.obs@1280.atmosphere`
- **pass** — `obs.obs@1280.height`
- **pass** — `obs.obs@1280.noPen`
- **pass** — `headings.obs@1280.repeat`
- **pass** — `labels.obs@1280.repeat`
- **pass** — `labels.obs@1280.repeatWords`
- **pass** — `a11y.obs@1280.contrast`
- **pass** — `a11y.obs@1280.overflow`
- **pass** — `a11y.obs@1280.names`
- **pass** — `a11y.obs@1280.handlers`
- **pass** — `obs.obs@1440.isObserver`
- **pass** — `obs.obs@1440.atmosphere`
- **pass** — `obs.obs@1440.height`
- **pass** — `obs.obs@1440.noPen`
- **pass** — `headings.obs@1440.repeat`
- **pass** — `labels.obs@1440.repeat`
- **pass** — `labels.obs@1440.repeatWords`
- **pass** — `a11y.obs@1440.contrast`
- **pass** — `a11y.obs@1440.overflow`
- **pass** — `a11y.obs@1440.names`
- **pass** — `a11y.obs@1440.handlers`
- **pass** — `obs.obs@1920.isObserver`
- **pass** — `obs.obs@1920.atmosphere`
- **pass** — `obs.obs@1920.height`
- **pass** — `obs.obs@1920.noPen`
- **pass** — `headings.obs@1920.repeat`
- **pass** — `labels.obs@1920.repeat`
- **pass** — `labels.obs@1920.repeatWords`
- **pass** — `a11y.obs@1920.contrast`
- **pass** — `a11y.obs@1920.overflow`
- **pass** — `a11y.obs@1920.names`
- **pass** — `a11y.obs@1920.handlers`
- **pass** — `obs.obs@2560.isObserver`
- **pass** — `obs.obs@2560.atmosphere`
- **pass** — `obs.obs@2560.height`
- **pass** — `obs.obs@2560.noPen`
- **pass** — `headings.obs@2560.repeat`
- **pass** — `labels.obs@2560.repeat`
- **pass** — `labels.obs@2560.repeatWords`
- **pass** — `a11y.obs@2560.contrast`
- **pass** — `a11y.obs@2560.overflow`
- **pass** — `a11y.obs@2560.names`
- **pass** — `a11y.obs@2560.handlers`
- **FAIL** — `em.em@1280.banner`: no emergency strip is rendered for an administration with emergency powers
- **FAIL** — `em.em@1280.bannerInFold`: the emergency strip is below the dock (null of a 545px fold)
- **FAIL** — `em.em@1280.bannerText`: the strip does not name the powers, the emergency and the quarter it runs to: 
- **FAIL** — `em.em@1280.panel`: the declaration panel is missing
- **FAIL** — `em.em@1280.panelInFold`: the declaration is below the dock (null of a 545px fold)
- **FAIL** — `em.em@1280.panelFirst`: the declaration is not the first block of the desk
- **FAIL** — `em.em@1280.panelLast`: the declaration is still after the last section
- **FAIL** — `em.em@1280.record`: the record does not name the emergency: 
- **pass** — `em.em@1280.drawn`
- **pass** — `em.em@1280.optionInFold`
- **pass** — `headings.em@1280.repeat`
- **pass** — `labels.em@1280.repeat`
- **pass** — `labels.em@1280.repeatWords`
- **pass** — `labels.em@1280.count`
- **pass** — `a11y.em@1280.contrast`
- **pass** — `a11y.em@1280.overflow`
- **pass** — `a11y.em@1280.names`
- **pass** — `a11y.em@1280.handlers`
- **FAIL** — `em.em@1440.banner`: no emergency strip is rendered for an administration with emergency powers
- **FAIL** — `em.em@1440.bannerInFold`: the emergency strip is below the dock (null of a 735px fold)
- **FAIL** — `em.em@1440.bannerText`: the strip does not name the powers, the emergency and the quarter it runs to: 
- **FAIL** — `em.em@1440.panel`: the declaration panel is missing
- **FAIL** — `em.em@1440.panelInFold`: the declaration is below the dock (null of a 735px fold)
- **FAIL** — `em.em@1440.panelFirst`: the declaration is not the first block of the desk
- **FAIL** — `em.em@1440.panelLast`: the declaration is still after the last section
- **FAIL** — `em.em@1440.record`: the record does not name the emergency: 
- **pass** — `em.em@1440.drawn`
- **pass** — `em.em@1440.optionInFold`
- **pass** — `headings.em@1440.repeat`
- **pass** — `labels.em@1440.repeat`
- **pass** — `labels.em@1440.repeatWords`
- **pass** — `labels.em@1440.count`
- **pass** — `a11y.em@1440.contrast`
- **pass** — `a11y.em@1440.overflow`
- **pass** — `a11y.em@1440.names`
- **pass** — `a11y.em@1440.handlers`
- **FAIL** — `em.em@1920.banner`: no emergency strip is rendered for an administration with emergency powers
- **FAIL** — `em.em@1920.bannerInFold`: the emergency strip is below the dock (null of a 915px fold)
- **FAIL** — `em.em@1920.bannerText`: the strip does not name the powers, the emergency and the quarter it runs to: 
- **FAIL** — `em.em@1920.panel`: the declaration panel is missing
- **FAIL** — `em.em@1920.panelInFold`: the declaration is below the dock (null of a 915px fold)
- **FAIL** — `em.em@1920.panelFirst`: the declaration is not the first block of the desk
- **FAIL** — `em.em@1920.panelLast`: the declaration is still after the last section
- **FAIL** — `em.em@1920.record`: the record does not name the emergency: 
- **pass** — `em.em@1920.drawn`
- **pass** — `em.em@1920.optionInFold`
- **pass** — `headings.em@1920.repeat`
- **pass** — `labels.em@1920.repeat`
- **pass** — `labels.em@1920.repeatWords`
- **pass** — `labels.em@1920.count`
- **pass** — `a11y.em@1920.contrast`
- **pass** — `a11y.em@1920.overflow`
- **pass** — `a11y.em@1920.names`
- **pass** — `a11y.em@1920.handlers`
- **FAIL** — `em.em@2560.banner`: no emergency strip is rendered for an administration with emergency powers
- **FAIL** — `em.em@2560.bannerInFold`: the emergency strip is below the dock (null of a 1221px fold)
- **FAIL** — `em.em@2560.bannerText`: the strip does not name the powers, the emergency and the quarter it runs to: 
- **FAIL** — `em.em@2560.panel`: the declaration panel is missing
- **FAIL** — `em.em@2560.panelInFold`: the declaration is below the dock (null of a 1221px fold)
- **FAIL** — `em.em@2560.panelFirst`: the declaration is not the first block of the desk
- **FAIL** — `em.em@2560.panelLast`: the declaration is still after the last section
- **FAIL** — `em.em@2560.record`: the record does not name the emergency: 
- **pass** — `em.em@2560.drawn`
- **pass** — `em.em@2560.optionInFold`
- **pass** — `headings.em@2560.repeat`
- **pass** — `labels.em@2560.repeat`
- **pass** — `labels.em@2560.repeatWords`
- **pass** — `labels.em@2560.count`
- **pass** — `a11y.em@2560.contrast`
- **pass** — `a11y.em@2560.overflow`
- **pass** — `a11y.em@2560.names`
- **pass** — `a11y.em@2560.handlers`
- **pass** — `width.pres-gov@1280`
- **pass** — `width.pres-gov@1440`
- **pass** — `width.pres-gov@1920`
- **pass** — `width.pres-gov@2560`
- **pass** — `capture.pres@1280.changed`
- **pass** — `capture.pres@1440.changed`
- **pass** — `capture.pres@1920.changed`
- **pass** — `capture.pres@2560.changed`
- **pass** — `capture.gov@1280.changed`
- **pass** — `capture.gov@1440.changed`
- **pass** — `capture.gov@1920.changed`
- **pass** — `capture.gov@2560.changed`
- **pass** — `capture.obs@1280.changed`
- **pass** — `capture.obs@1440.changed`
- **pass** — `capture.obs@1920.changed`
- **pass** — `capture.obs@2560.changed`
- **pass** — `capture.em@1280.changed`
- **pass** — `capture.em@1440.changed`
- **pass** — `capture.em@1920.changed`
- **pass** — `capture.em@2560.changed`
- **pass** — `capture.volume`
- **pass** — `capture.all`

## Captures

| view | before | after | bytes |
|---|---|---|---|
| pres@1280 | `QA/screenshots/art-executive-polish/before-pres@1280.png` | `QA/screenshots/art-executive-polish/pres@1280.png` | 284125 → 405420 |
| pres@1440 | `QA/screenshots/art-executive-polish/before-pres@1440.png` | `QA/screenshots/art-executive-polish/pres@1440.png` | 361667 → 553773 |
| pres@1920 | `QA/screenshots/art-executive-polish/before-pres@1920.png` | `QA/screenshots/art-executive-polish/pres@1920.png` | 442103 → 672902 |
| pres@2560 | `QA/screenshots/art-executive-polish/before-pres@2560.png` | `QA/screenshots/art-executive-polish/pres@2560.png` | 675384 → 1030493 |
| gov@1280 | `QA/screenshots/art-executive-polish/before-gov@1280.png` | `QA/screenshots/art-executive-polish/gov@1280.png` | 269833 → 396654 |
| gov@1440 | `QA/screenshots/art-executive-polish/before-gov@1440.png` | `QA/screenshots/art-executive-polish/gov@1440.png` | 340208 → 534819 |
| gov@1920 | `QA/screenshots/art-executive-polish/before-gov@1920.png` | `QA/screenshots/art-executive-polish/gov@1920.png` | 436123 → 664628 |
| gov@2560 | `QA/screenshots/art-executive-polish/before-gov@2560.png` | `QA/screenshots/art-executive-polish/gov@2560.png` | 665670 → 1017202 |
| obs@1280 | `QA/screenshots/art-executive-polish/before-obs@1280.png` | `QA/screenshots/art-executive-polish/obs@1280.png` | 226461 → 412728 |
| obs@1440 | `QA/screenshots/art-executive-polish/before-obs@1440.png` | `QA/screenshots/art-executive-polish/obs@1440.png` | 240695 → 462120 |
| obs@1920 | `QA/screenshots/art-executive-polish/before-obs@1920.png` | `QA/screenshots/art-executive-polish/obs@1920.png` | 246304 → 490349 |
| obs@2560 | `QA/screenshots/art-executive-polish/before-obs@2560.png` | `QA/screenshots/art-executive-polish/obs@2560.png` | 368248 → 753770 |
| em@1280 | `QA/screenshots/art-executive-polish/before-em@1280.png` | `QA/screenshots/art-executive-polish/em@1280.png` | 286334 → 428570 |
| em@1440 | `QA/screenshots/art-executive-polish/before-em@1440.png` | `QA/screenshots/art-executive-polish/em@1440.png` | 363759 → 585851 |
| em@1920 | `QA/screenshots/art-executive-polish/before-em@1920.png` | `QA/screenshots/art-executive-polish/em@1920.png` | 443891 → 711755 |
| em@2560 | `QA/screenshots/art-executive-polish/before-em@2560.png` | `QA/screenshots/art-executive-polish/em@2560.png` | 675704 → 1095018 |

Every view capture differs, and the total capture volume moved 61.5%.
