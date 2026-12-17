# CH40 — Desktop visual and UX depth (comparison-only, no default switch)

Base: #318 head `3bdc07f2b96939666c4f3e64745ba74b1f03846b` (V8.1). Branch `claude/chamber-desktop-ux-depth-1217`. Author-only evidence; **not** independently verified, no self-certification of #320, no default change, no merge. Refs #63 #65 #311 #318.

## What was done
- Rebuilt V8.1 locally from the pinned commits (`python3 tools/qa/comparison-v8_1/build.py`, Linux, Node 22, Chromium via Playwright) and captured its **default** (Designs preset "dusk") for a citizen start (OH, D, seed 5) → `baseline/`. This is a rebuild from the pins, not the owner's ZIP; ZIP hash not compared (ZIP unavailable here).
- New isolated overlay `tools/qa/comparison-ch40/` (`build.py` → `dist/ChamberCH40/Game`, V8.1 untouched). `?ch40=off` (default, = V8.1) `|A|B`; Alt+Shift+K cycles. CSS plus a small read-only DOM decorator; no `src/` change, no `G` writes, no `rnd()`, no new art (swaps People/Stories to existing approved scenes `campaign-hq` / `news-room`).
- Matched captures: `matched/{off,A,B}/<variant>-<width>-<Screen>.jpg` at 1280×720, 1440×900, 1920×1080, 2560×1600 (DPR 1; Office, People, History, Stories + opening/creator).

## Baseline findings (V8.1 default, citizen)
1. Office: 263 px hero plus 315 px briefing push the decision desk below the fold at 1440×900; right rail has two empty-looking bars, a collapsed "Your platform" panel with a blank body, and a generic filler sentence in "Your district".
2. People/Stories/History all reuse the same Archives painting; Stories title is all caps sans while every other title is serif.
3. People for a citizen: "99 colleagues" with a 100% neutral bar, three filter rows and 4 portrait cards per row show one row of people above the fold; the right column says "No record yet" four times.
4. History: three near-empty cards each take full height; Stories rail: three "Nothing in this paper yet" cards.
5. Creator: Portrait step right panel is an empty 450 px dashed frame; Identity step is half blank. (Assessed only; no effective change made — my CSS for it did not match this screen and was removed.)

## Candidates
- **A "Working desk"**: slim Office identity band, action-first column, sticky narrow rail, press echo hidden; People summary folded to one line, 5-up smaller portraits, sticky side column; History empties folded; Stories slim hero, mixed-case title, papers folded to one line.
- **B "Briefing & roster"**: large art band kept; Office briefing becomes a full-width two-zone card then desk beside standing; People as two-column roster rows (56 px portrait, role, relationship); History empties as one-line dashed rows with timeline first; Stories filing index left, one case right.
Trade-offs: A hides the Office press echo and the secondary district sentence; B hides the per-person background line in People. Both fold empty paper cards into one sentence (the outlets' names are no longer shown until they have coverage). Neither was blind-reviewed; preference is the owner's.

## Checks (`audit.json`, 72 rows = 3 variants × 6 viewport settings × 4 screens)
Settings: the four required sizes plus emulated 200% zoom (640×360 and 720×450 at DPR 2, i.e. 1280×720 and 1440×900 at 200%).
- axe-core (wcag2a/2aa/22aa, `main.view` only): 0 violations in all 72 rows.
- Sideways overflow: 0. Interactive targets under 24 px: 0. Page errors: 0.
- Keyboard: Tab sequence from main; every stop inside main shows an outline or shadow. Limitation: the harness stops at the first repeated stop, so Office (6 stops), History (5) and Stories (15) are partial traversals; it does not prove complete reachability or order.
U1/U2 (#311): **not graded**. U1 needs independent first-use task trials (none run); U2 needs screen-reader and real browser zoom (only emulated zoom here, no AT, no contrast recompute for the overlay). Evidence above is supporting data only.

## Limitations
Citizen start only (office holder, governor, president views untouched); one seed; no real Chromium page-zoom run; no Windows/DPR 1.25 run (2560 captured at DPR 1); no performance measurement; creator not improved; B's Office rail ordering depends on `display:contents` and was seen at 1280/1440 only by eye.
