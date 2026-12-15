# Republic • Opening collection

Internal comparison on #264 at 145e968aa46f916a3ae4a51c2b2bff29cf031a03. No owner selection. No shared shell or campaign edits. Build ID and hashes in the playtest manifest. Screens in reading order show original, A, B, C.

![Opening comparison](title.webp)

**Recommendation — B, Gazette.** An illustrated masthead turns the career review into a local headline. Its warm paper is the lightest option. Try it beside A for glare-sensitive sessions. A has the fastest measured title and clearest separation of commands but less historical character. C gives the chamber an immediate purpose and the strongest sense of place. The legislative setting anticipates a citizen’s future, while B also fits a career outside office. The original title competes with a second heading and a block of equal-weight commands. The original creator repeats an empty portrait, buries the next decision in text, and presents fourteen issues in one long form.

Design references included the [Paradox character designer](https://www.paradoxinteractive.com/games/crusader-kings-iii/legends-of-crusader-kings-iii/ruler-designer), [Civilization setup](https://support.civilization.com/hc/en-us/articles/37236418646675-Civilization-VII-Game-Modes), [Suzerain story navigation](https://store.steampowered.com/news/posts/?appids=1207650&enddate=1747236622&feed=steam_community_announcements) and [Xbox navigation guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/112). Keep the person in view, explain the stakes of each start, group advanced choices and keep a consistent keyboard path. Original emblem and Capitol SVG, existing chamber and portraits, system fonts.

![Portrait comparison](portrait.webp)
![Summary comparison](review.webp)

## Reproduction

In a clean candidate with Node 24, run these from the repository root. The standalone build is unchanged. Only its preview copy loads the adapter. Playwright and axe-core 4.14.1 are development probes only. BASE points to a separate #264 checkout, OUT to a fresh folder outside the repository, CHROME to the desktop executable.

    node tools/package.js
    node tools/qa/opening/build.cjs
    node tools/qa/first-impressions.cjs
    node tools/qa/opening/alloptions.cjs
    node tools/qa/opening/axe.cjs
    node tools/qa/opening/perf.cjs
    node tools/qa/opening/probe.cjs
    python tools/qa/opening/bundle.py "$OUT" ../Opening.zip

Choose Game/index.html?opening=A, B or C via START HERE.html. The original remains available without the parameter. Delete the separate preview output before rebuilding. Source controls are still owned by the game. Revalidate after changes to wizard markup or save handlers.

## Evidence and limits

- checks.json records 16 offline Chromium 158 journeys, 10 captures each. Dimensions list viewport width, height, DPR, body zoom, app client width. 2560 uses the existing auto zoom 1.333 and effective width 1920. The other widths use 1.0. Each run selects a painted identity, checks gating, changes age, party, caucus, ideology, background, promises, state, district and position, reviews and enters the first quarter. Manual save reload and original #264 JSON import compare exact serialized state. No page errors or HTTP requests. Original reference shots use the original entry point. Name, age, portrait and world seed are matched. Date and UI detail may differ by environment.
- All 100 portraits, 50 states, 97 drawn-editor selections, 14 five-position issues and other choices exercised by DOM activation per preview. Selection coverage is broader than career coverage. End-to-end fixture is a sitting Ohio legislator. No claim of a complete career for each combination. Tab, Enter, Space, Escape, range keys and policy arrows exercised. Automated WCAG A/AA tag scan at 1280 on title, six setup views and load in each edition reported zero violations. Screen reader and native Windows judgments remain open.
- Focused Node tests 78/78 (autosave, citizen budget, nominee save, portrait matching and presentation, governor integrity, accessibility, Executive opt-in and resilience, sprint visual). Static checks clean. Kept the shared harness and measured menu file unchanged to preserve pinned evidence.
- render.json records 1440×900 warm synchronous render + forced layout, four warmups then 21 samples per view. Steps −1 through 5 are title through review. Sum of single-screen medians in ms: reference 27.1, A 23.1, B 25.1, C 22.5. These exclude image decode, painting and storage. Highest post-GC review JS heap by design is 3.28 / 3.36 / 3.43 / 3.36 MB rounded upward. No heap increase over 10% vs reference. This is not process memory.
- Investigated >10% local increases. Removed duplicate parsing of map and portrait grid. Remaining p50 deltas include A portrait +0.4 ms, A/C background +0.9/+1.0 ms, B state +1.2 ms and review +0.3 ms. Probe separates markup generation from insertion/layout over 37 measured iterations. Selected job detail and editable review add template work. B review column layout costs 2.5 ms vs 1.4 in the isolated probe. Map timing changed sign in isolation, so attribution to a single cause is unsafe. Tail variation remains, including B portrait 5.7 vs 3.8 ms and B state 11.4 vs 9.5 ms p95. Recheck on target hardware before adoption. No new runtime dependency or live remote request.
