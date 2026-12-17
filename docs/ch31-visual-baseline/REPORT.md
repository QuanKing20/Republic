# CH31 — V7/V8 visual quality baseline (rubric v1.0, #311)

Branch `claude/rubric-visual-baseline-1217`, base `156f6d1efd98c27453448afc173e7e9ff5dcf71f`. Nothing was redesigned or changed in the game. All work is evaluation evidence.

## 1. Authorship conflicts and independence (read first)

- The reviewer is Claude (Sonnet 5.5). Claude lanes authored parts of the evaluated builds: the Chamber theme (#287, `claude/chamber-design-system-1215`), Executive refinement (#277), career action parity (#285), and the national screens (#306 CH19, #309 CH22: `claude/chamber-national-*`). The V8-only visuals are Claude lane work.
- The V7 and V8 integrations (#303, #305, final V8) were authored by the Freebuff lane.
- I did not author any of it in this session, but I am **not independent of the project's AI team**. Every grade below is **author-side / provisional**, from **one reviewer perspective**. The rubric asks for at least two independent perspectives and for the owner's preference to take precedence. Neither exists here, so no grade is an independent approval.
- No blind, order-randomized panel was run. Pairs were shown in fixed order (V7, then V8). I did not run the approved-Chamber-reference comparison blind. "Approved Chamber standard" below means the Opening C and Chamber foundation look the builds themselves ship.

## 2. Artifact, environment and settings

- **V7:** built from release commit `e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b` with `tools/qa/comparison-v7/build.py`.
- **V8:** built from `156f6d1` with `tools/qa/comparison-v8/build.py`.
- **Not the author's ZIPs.** The author-reported ZIP hashes (V7 `d305…b24`, V8 `8652…488`) were not available to me. I built from source, so the packaged artifact is **not independently verified**. The builds are `file://` offline, as the player uses them.
- **Environment:** Linux container, Playwright Chromium, Node v22.23.5. This is not the authors' Windows / Node 26 / Chromium 159 setup, and system fonts differ. Do not compare pixel-for-pixel with the authors' screenshots.
- **Sizes:** 1280×720, 1440×900 and 1920×1080 at DPR 1, and 2560×1600 at DPR 1.25.
- **Variants, identical for both versions:**
  - `?look=dusk` (the shipped default).
  - `?look=original` (legacy baseline).
  - V8 only: `?look=ink&nat=A` and `?look=studio&nat=B` (the opt-in national screens). V8's national field is `original` in every preset, so **V8 at default looks almost like V7**.
- **Determinism control:** V7 captured twice gave a 0.00% pixel difference. V7 vs V8 differences are therefore real, not noise.
- **Fixtures vs natural play.**
  - Every tab screenshot uses an **injected diagnostic fixture**: an Ohio governor (13 quarters advanced) and a Pennsylvania state representative for Legislature and Draft. These are `newGame` plus `setExec` calls, not a normal player journey.
  - Only the opening screen, the character creator, the first-day Office and the U1 task runs are natural, UI-driven play.
  - Empty, long-content and late-career states were not sampled.

## 3. What the paired screens show

Annotated images are in `annotated/`. Paired and triple comparisons are in `pairs/`. All captures are in `screens/<version>-<variant>/`, including `*-lower` scrolled views.

1. **At default, V7 and V8 are visually near-identical.**
   - Opening, Courts, Economy, Energy, History, Laws, News and Justice are 0.00% different at 1440, except the lower scroll position of Justice and Courts.
   - Office, Elections, People, Stories, Draft, Legislature and Executive differ by 0.02–1.8% of pixels. In the pairs I inspected (Office, Elections), the V8 right column and cards sit slightly wider than V7. I did not confirm the cause.
   - The only substantive V7→V8 change is the opt-in national screens (Nation, Economy, Energy, Justice, History).
2. **V8 national A/B is a different visual identity** (`A3`, `pairs/nat-*`).
   - Painted hero banners are replaced by a typographic header with a one-sentence verdict, then data.
   - Nation gets labeled layer chips, an Albers/equal-area toggle and a ranked "Your state" panel.
   - Justice gets an offense-to-prison Sankey and an "of every 100 released" dot grid.
   - Economy gets a shared-axis stack with a 2% inflation target line.
   - These are clearly better as **information design** than the default hero-plus-card dashboards. They also **drop the painted-art layer** that the other tabs keep.
3. **Strong anchors (both versions):** painted-portrait creator with 100 portraits, the Chamber-lit Office hero (`V8-t2-after`), and the Courts bench portrait row. The opening is locked byte-exact to Opening C, and the two builds' opening screens are identical.
4. **Weaknesses found:**
   - **Hero art is reused.** People and History use the same archive-shelf photo, and Stories uses a near-identical one (`A2`). Energy's hero is a dim, low-detail grid photo. Legislature and Elections have no painted layer at all.
   - **Office dead space** (`A1`): below the promise tracker the left column is empty for about 600 px while the right column continues.
   - **Truncation:** the "In the papers" excerpts end mid-sentence with "mi...", and a roll-call excerpt ends "Passed...".
   - **Generic, repetitive dashboards:** at default, Economy, Energy, Justice and Nation are all hero banner → tab pills → six-metric strip → two cards. This matches negative items #169 PT-013 and PT-014.
   - **Unlabeled "Designs" control:** on the opening menu it renders as an empty-looking input-sized box above the menu.
   - **Creator:** both "Next →" (portrait page) and "Identity →" (continue) are arrow buttons on one screen. The age previews ("Age 39/49/61") look identical to the portrait. The creator's disabled-continue hint text ("Select a portrait to continue") is good.

## 4. Grades (0–4 or U; all provisional, author-side)

| ID (weight) | V7 | V8 default | V8 national A/B (opt-in) | Basis and limits |
|---|---|---|---|---|
| V1 art coherence (8) | 3 (bound 2–3) | 3 (bound 2–3) | 2–3 | Mature painted portraits and scenes are coherent and match the Chamber look. Hero reuse and missing art on some tabs are a minor-to-moderate shortfall. National A/B swaps art for charts, which is coherent in itself but breaks the family. No blind panel, so 4 is impossible. |
| V2 hierarchy and type (7) | 3 | 3 | 3 (stronger on data tabs) | Main evidence and action are visible at all four sizes. The top status strip uses small labels (about 11 px). Dense body text in the first-day briefing is heavy. Dense and edge states were not reviewed independently. |
| V3 layout, charts, identity (6) | 2 | 2 | 3 | Default dashboards are generic and repetitive, and Office has a large dead column. Opt-in charts carry units, targets and legends. Empty and long-content cases were not tested, so 3 for the opt-in rests on a partial panel. |
| V4 consistency and finish (4) | 3 | 3 | 2–3 | The shell, controls and portraits are consistent. The opt-in national family uses a different header pattern from the other tabs. Settings and Designs worked in my runs, but dialogs, error states and scroll/zoom journeys were not exhaustively sampled. |
| U1 first-use tasks (5) | **U** | **U** | – | Scripted journey of 6 tasks (open creator, complete creation, open People, open Drafting, advance a quarter, open Guide): **6/6 pass in both**. This was automated and run by an agent that already knew the UI. It is not the preregistered independent first-use panel the rubric requires. No core action was inaccessible in these runs. |
| U2 desktop accessibility (5) | **U** | **U** | – | My independent probes found no horizontal overflow on any of 15 tabs at an emulated 200% (640×360 and 960×540 viewports), and 40 of 40 keyboard tab stops on Office had a visible outline or shadow. Screen-reader names and real browser zoom were not tested. Author-reported axe and contrast runs (V7: 65 scans, 0 violations, minimum contrast 5.56:1; V8: 71 scans, 0 violations, 88 contrast screens, 60 zoom screens, 0 failures) were **not re-run**. They would support about 3 if verified. |
| G4 narrative/immersion (4) | **U** | **U** | – | The natural first-day briefing is specific and coherent (named district, speaker, governor and platform). Only the first scene was reviewed, plus fixture-driven Stories and Press. There is no role, time or multi-career panel. |

Rubric arithmetic, treating the provisional grades as if they were rated:

- **V7:** V1 6.0, V2 5.25, V3 3.0, V4 3.0 = 17.25 of 25 visual weight (69% observed subset).
- **V8 default:** the same, 17.25 of 25.
- **V8 opt-in national A/B:** V1 ≈ 4–6, V2 5.25, V3 4.5, V4 2–3 ≈ 16–19.
- **Coverage, author-side provisional:** rated weight is 25 of 100 (V1–V4 only). U1, U2 and G4 stay **unrated**, so coverage with them is still 25/100.
- **Independently qualified coverage: 0/100.**
- **Do not read 17.25/25 as a game score.** The whole-index interval is [17.25, 92.25].
- **V7→V8 delta at default (common criteria):** 0 points. At opt-in: roughly +1.5 (V3 up, V1 and V4 uncertain).

## 5. Artistic quality vs automated accessibility

I kept these separate and did not turn contrast, pixel diffs or similarity into a beauty score. The V1–V4 grades above come only from my viewing. The only automated results I produced are the overflow and keyboard-ring probes under U2. The author-reported axe and contrast numbers are cited, not re-measured.

## 6. Limitations

- One reviewer, Claude, with authorship conflict.
- Fixed review order, no blind or reversed pairs, no owner preference recorded.
- Built from source, not the authors' ZIPs.
- Linux fonts and Chromium differ from the authors' setup.
- Fixture states, not natural mid or late careers.
- Emulated 200% zoom, not browser zoom.
- No performance, save or security checks were part of this scope.

## 7. Three most important remaining improvements

1. **Make the national information design the default and give it a painted anchor.**
   - V8's default still shows the generic hero dashboards (#169 PT-012 to PT-014), while the better screens are hidden behind Designs. Promote them after an owner decision.
   - Restore a restrained painted or hero layer on those tabs so the family stays coherent.
2. **Fix art reuse and empty space.**
   - Give People, History and Stories distinct scene art, lift Energy's dim hero, and add art or structure to Legislature and Elections.
   - Fill the Office left column dead zone (`A1`) and replace the mid-sentence truncated excerpts with clean clamps.
3. **Run the independent evidence this baseline lacks.**
   - Run a blind, order-reversed pairwise review against the owner-approved Chamber references with a second perspective.
   - Run a preregistered first-use task panel with humans.
   - Re-run axe, contrast and true-zoom checks on the actual packaged ZIPs.

## 8. Files

- `annotated/` — A1 Office lower, A2 hero repetition, A3 default vs national A.
- `pairs/` — V7 | V8 diff boxes and V7 | V8 | national A triples.
- `screens/` — 302 JPEGs. Dusk at four sizes for both versions; original, national A and national B at 1440.
- `u1/` — creator and first-day captures.
- `scripts/` — `cap.cjs`, `u1.cjs`, `u2.cjs`, the exact capture scripts.
