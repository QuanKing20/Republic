# Laws registry — source-only candidate after V12 Courts
Claim #65 comment 7894523214. Exact parent #472 6b6b78dad94793e819bd3fc190051943628bab11, exact V12 Courts inventory 8e3907d761e3be2ddb98e5d51ab7b315a3b0713f191c9cf25c9c4cc980e6a831. This is a source-only candidate, **not permission to download or launch the game**. Defender investigation/hold #65 comment 7894487441 remains in effect. Do not create a new ZIP, install/restore quarantined files, change Defender settings, launch the game or distribute a build until the safety owner clears the hold.

## Changes
- Default desktop Laws view: register first, four live summary figures, searchable law titles/number/provisions, eight status filters, proportion bars with textual counts and actual jurisdiction. Other reports remain below. Native search is view-only; CH52 optional comparison still receives the full records.
- Distinguish recorded court strike, temporary suspension, completed repeal action, known supersession, withdrawal and unknown cause. Avoid presenting internal aggregate flags or superseded boolean as measured outcomes. Read exact historical court/order references where available rather than inventing a cause.
- Exact `Repeal law #101` / `Amend law #101 to ...` refers to the local register ID, preserving federal fid for cross-state enactment. Unknown, wrong jurisdiction, inactive, executive-order, and multiple explicit reference rejection. Duplicate title matches now require explicit number. Previously documented fuzzy type fallback remains unchanged (including its warning); no broad parser refactor.
- No save schema, policy arithmetic, assets, historical pins or existing stored state changed. Draft syntax and card layout are new and intentionally pending qualification.

## Static receipts
Applied guarded patch to disposable copies of already-recovered source files only. JS syntax checks passed on policy.js, ui.js, chamber-ch52.js and check.cjs. New inventory comparison retained all 852 paths; only four registered source hashes changed, all 693 asset hashes unchanged. No runtime, browser, or security clearance claimed.

## After hold is lifted, on a disposable verified checkout
1. Apply `python tools/combined/law-record/patch.py Game` only to exact #472 emitted source (six input SHA pins checked). Game is an isolated copy, never an installed user career.
2. Run `node tools/combined/law-record/check.cjs Game patched` (planned 12 assertion groups, not run during hold); run all previous established test suites, including drafting exact/fuzzy repeal behavior, court and save regressions.
3. Play a fresh disposable career on native Laws and CH52-on separately, check empty, mixed, federal and state law cases, duplicate and unique titles, status counts, search and clearing, keyboard tab/focus, 1280/1600/1920 widths, scale 100–150%, no clipping. Verify actual repeal and amendment on intended laws after enactment, exact target survives save/load, other same-titled law unchanged. Check historic save round-trip, rendered text and filters.
4. Independently review screenshots and all previous acceptance gates before package creation or any production merge. If established suite reveals a conflict, correct it before advancing.
