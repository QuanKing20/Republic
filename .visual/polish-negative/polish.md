# Executive desk polish — before / after (corrected instrument)

Runner: `node tools/qa/art-director/executive-parity.js` (baseline with `EX_TREE` + `EX_BASELINE=1`) ·
Comparison: `node tools/qa/art-director/executive-polish.js`

- Baseline revision: `d2b168cd34495f20136c7c0ce43daed307419965` (role `polished`)
- Polished revision: `d2b168cd34495f20136c7c0ce43daed307419965` (role `polished`)
- Desk blob: `34a9aac421c0` → `34a9aac421c0`
- Fold = dock top − ribbon, in the same coordinates as every rectangle below. Viewports: [[1280,720],[1440,900],[1920,1080],[2560,1440]].

| role @ width | fold | first option y | first option fully visible | option rows fully visible | titles above the dock | column height | measure |
|---|---|---|---|---|---|---|---|
| pres @1280 | 558 | 414 → 414 (0%) | yes → yes | 1 → 1 | 2 → 2 | 4687 → 4687 (0%) | 53 |
| pres @1440 | 735 | 472 → 472 (0%) | yes → yes | 1 → 1 | 2 → 2 | 4399 → 4399 (0%) | 72 |
| pres @1920 | 915 | 413 → 413 (0%) | yes → yes | 2 → 2 | 3 → 3 | 4083 → 4083 (0%) | 74 |
| pres @2560 | 1221 | 553 → 553 (0%) | yes → yes | 2 → 2 | 3 → 3 | 4172 → 4172 (0%) | 74 |
| gov @1280 | 558 | 444 → 444 (0%) | yes → yes | 1 → 1 | 2 → 2 | 4805 → 4805 (0%) | 52 |
| gov @1440 | 735 | 478 → 478 (0%) | yes → yes | 1 → 1 | 2 → 2 | 4427 → 4427 (0%) | 72 |
| gov @1920 | 915 | 419 → 419 (0%) | yes → yes | 2 → 2 | 3 → 3 | 4095 → 4095 (0%) | 74 |
| gov @2560 | 1221 | 561 → 561 (0%) | yes → yes | 2 → 2 | 3 → 3 | 4186 → 4186 (0%) | 74 |
| obs @1280 | 558 | — | no → no | 0 → 0 | 0 → 0 | 1000 → 1000 (0%) | 0 |
| obs @1440 | 735 | — | no → no | 0 → 0 | 0 → 0 | 1002 → 1002 (0%) | 0 |
| obs @1920 | 915 | — | no → no | 0 → 0 | 0 → 0 | 1009 → 1009 (0%) | 0 |
| obs @2560 | 1221 | — | no → no | 0 → 0 | 0 → 0 | 1010 → 1010 (0%) | 0 |
| em @1280 | 558 | 457 → 457 (0%) | yes → yes | 1 → 1 | 1 → 1 | 4674 → 4674 (0%) | 53 |
| em @1440 | 735 | 524 → 524 (0%) | yes → yes | 1 → 1 | 2 → 2 | 4415 → 4415 (0%) | 72 |
| em @1920 | 915 | 465 → 465 (0%) | yes → yes | 2 → 2 | 3 → 3 | 4099 → 4099 (0%) | 74 |
| em @2560 | 1221 | 622 → 622 (0%) | yes → yes | 2 → 2 | 3 → 3 | 4188 → 4188 (0%) | 74 |

## Goals

- **FAIL** — `evidence.before.role`: the baseline evidence is not marked as the baseline
- **pass** — `evidence.after.role`
- **pass** — `evidence.base`
- **pass** — `evidence.viewports`
- **FAIL** — `design.changed`: the desk source is byte-identical on both sides, so nothing was polished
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
- **FAIL** — `desk.pres@1280.firstOption`: the first option is not 25% closer to the top (414 → 414)
- **pass** — `desk.pres@1280.optionRows`
- **pass** — `desk.pres@1280.titles`
- **FAIL** — `desk.pres@1280.height`: the column is not 12% shorter (4687 → 4687)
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
- **FAIL** — `desk.pres@1440.firstOption`: the first option is not 25% closer to the top (472 → 472)
- **pass** — `desk.pres@1440.optionRows`
- **pass** — `desk.pres@1440.titles`
- **FAIL** — `desk.pres@1440.height`: the column is not 12% shorter (4399 → 4399)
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
- **FAIL** — `desk.pres@1920.firstOption`: the first option is not 25% closer to the top (413 → 413)
- **pass** — `desk.pres@1920.optionRows`
- **pass** — `desk.pres@1920.titles`
- **FAIL** — `desk.pres@1920.height`: the column is not 12% shorter (4083 → 4083)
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
- **FAIL** — `desk.pres@2560.firstOption`: the first option is not 25% closer to the top (553 → 553)
- **pass** — `desk.pres@2560.optionRows`
- **pass** — `desk.pres@2560.titles`
- **FAIL** — `desk.pres@2560.height`: the column is not 12% shorter (4172 → 4172)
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
- **FAIL** — `desk.gov@1280.firstOption`: the first option is not 25% closer to the top (444 → 444)
- **pass** — `desk.gov@1280.optionRows`
- **pass** — `desk.gov@1280.titles`
- **FAIL** — `desk.gov@1280.height`: the column is not 12% shorter (4805 → 4805)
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
- **FAIL** — `desk.gov@1440.firstOption`: the first option is not 25% closer to the top (478 → 478)
- **pass** — `desk.gov@1440.optionRows`
- **pass** — `desk.gov@1440.titles`
- **FAIL** — `desk.gov@1440.height`: the column is not 12% shorter (4427 → 4427)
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
- **FAIL** — `desk.gov@1920.firstOption`: the first option is not 25% closer to the top (419 → 419)
- **pass** — `desk.gov@1920.optionRows`
- **pass** — `desk.gov@1920.titles`
- **FAIL** — `desk.gov@1920.height`: the column is not 12% shorter (4095 → 4095)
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
- **FAIL** — `desk.gov@2560.firstOption`: the first option is not 25% closer to the top (561 → 561)
- **pass** — `desk.gov@2560.optionRows`
- **pass** — `desk.gov@2560.titles`
- **FAIL** — `desk.gov@2560.height`: the column is not 12% shorter (4186 → 4186)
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
- **pass** — `em.em@1280.banner`
- **pass** — `em.em@1280.bannerInFold`
- **pass** — `em.em@1280.bannerText`
- **pass** — `em.em@1280.panel`
- **pass** — `em.em@1280.panelInFold`
- **pass** — `em.em@1280.panelFirst`
- **pass** — `em.em@1280.panelLast`
- **pass** — `em.em@1280.record`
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
- **pass** — `em.em@1440.banner`
- **pass** — `em.em@1440.bannerInFold`
- **pass** — `em.em@1440.bannerText`
- **pass** — `em.em@1440.panel`
- **pass** — `em.em@1440.panelInFold`
- **pass** — `em.em@1440.panelFirst`
- **pass** — `em.em@1440.panelLast`
- **pass** — `em.em@1440.record`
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
- **pass** — `em.em@1920.banner`
- **pass** — `em.em@1920.bannerInFold`
- **pass** — `em.em@1920.bannerText`
- **pass** — `em.em@1920.panel`
- **pass** — `em.em@1920.panelInFold`
- **pass** — `em.em@1920.panelFirst`
- **pass** — `em.em@1920.panelLast`
- **pass** — `em.em@1920.record`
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
- **pass** — `em.em@2560.banner`
- **pass** — `em.em@2560.bannerInFold`
- **pass** — `em.em@2560.bannerText`
- **pass** — `em.em@2560.panel`
- **pass** — `em.em@2560.panelInFold`
- **pass** — `em.em@2560.panelFirst`
- **pass** — `em.em@2560.panelLast`
- **pass** — `em.em@2560.record`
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
- **FAIL** — `capture.pres@1280.changed`: the before and after captures are the same image
- **FAIL** — `capture.pres@1440.changed`: the before and after captures are the same image
- **FAIL** — `capture.pres@1920.changed`: the before and after captures are the same image
- **FAIL** — `capture.pres@2560.changed`: the before and after captures are the same image
- **FAIL** — `capture.gov@1280.changed`: the before and after captures are the same image
- **FAIL** — `capture.gov@1440.changed`: the before and after captures are the same image
- **FAIL** — `capture.gov@1920.changed`: the before and after captures are the same image
- **FAIL** — `capture.gov@2560.changed`: the before and after captures are the same image
- **FAIL** — `capture.obs@1280.changed`: the before and after captures are the same image
- **FAIL** — `capture.obs@1440.changed`: the before and after captures are the same image
- **FAIL** — `capture.obs@1920.changed`: the before and after captures are the same image
- **FAIL** — `capture.obs@2560.changed`: the before and after captures are the same image
- **FAIL** — `capture.em@1280.changed`: the before and after captures are the same image
- **FAIL** — `capture.em@1440.changed`: the before and after captures are the same image
- **FAIL** — `capture.em@1920.changed`: the before and after captures are the same image
- **FAIL** — `capture.em@2560.changed`: the before and after captures are the same image
- **FAIL** — `capture.volume`: the captures moved by only 0% of their bytes
- **FAIL** — `capture.all`: 0 of 16 view captures changed

## Captures

| view | before | after | bytes |
|---|---|---|---|
| pres@1280 | `QA/screenshots/art-executive-polish/pres@1280.png` | `QA/screenshots/art-executive-polish/pres@1280.png` | 291546 → 291546 |
| pres@1440 | `QA/screenshots/art-executive-polish/pres@1440.png` | `QA/screenshots/art-executive-polish/pres@1440.png` | 393116 → 393116 |
| pres@1920 | `QA/screenshots/art-executive-polish/pres@1920.png` | `QA/screenshots/art-executive-polish/pres@1920.png` | 472664 → 472664 |
| pres@2560 | `QA/screenshots/art-executive-polish/pres@2560.png` | `QA/screenshots/art-executive-polish/pres@2560.png` | 696378 → 696378 |
| gov@1280 | `QA/screenshots/art-executive-polish/gov@1280.png` | `QA/screenshots/art-executive-polish/gov@1280.png` | 281268 → 281268 |
| gov@1440 | `QA/screenshots/art-executive-polish/gov@1440.png` | `QA/screenshots/art-executive-polish/gov@1440.png` | 377676 → 377676 |
| gov@1920 | `QA/screenshots/art-executive-polish/gov@1920.png` | `QA/screenshots/art-executive-polish/gov@1920.png` | 465966 → 465966 |
| gov@2560 | `QA/screenshots/art-executive-polish/gov@2560.png` | `QA/screenshots/art-executive-polish/gov@2560.png` | 686841 → 686841 |
| obs@1280 | `QA/screenshots/art-executive-polish/obs@1280.png` | `QA/screenshots/art-executive-polish/obs@1280.png` | 292564 → 292564 |
| obs@1440 | `QA/screenshots/art-executive-polish/obs@1440.png` | `QA/screenshots/art-executive-polish/obs@1440.png` | 320757 → 320757 |
| obs@1920 | `QA/screenshots/art-executive-polish/obs@1920.png` | `QA/screenshots/art-executive-polish/obs@1920.png` | 333035 → 333035 |
| obs@2560 | `QA/screenshots/art-executive-polish/obs@2560.png` | `QA/screenshots/art-executive-polish/obs@2560.png` | 496063 → 496063 |
| em@1280 | `QA/screenshots/art-executive-polish/em@1280.png` | `QA/screenshots/art-executive-polish/em@1280.png` | 302550 → 302550 |
| em@1440 | `QA/screenshots/art-executive-polish/em@1440.png` | `QA/screenshots/art-executive-polish/em@1440.png` | 409902 → 409902 |
| em@1920 | `QA/screenshots/art-executive-polish/em@1920.png` | `QA/screenshots/art-executive-polish/em@1920.png` | 486477 → 486477 |
| em@2560 | `QA/screenshots/art-executive-polish/em@2560.png` | `QA/screenshots/art-executive-polish/em@2560.png` | 722591 → 722591 |

Every view capture differs, and the total capture volume moved 0%.
