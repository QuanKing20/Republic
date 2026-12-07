# Desktop visual quality sprint — career phases, long content and scaling

Date: 2026-12-07. Base: integrated candidate `9660308` (PR #145 head, includes the verified Freebuff desktop changes at
`a811cbe`). Branch: `freebuff/visual-sprint`. This sprint extends the existing 84-view audit and 90/90 desktop acceptance;
it does not restart the graphical direction or touch the approved Office frame, portraits, scenes or map art.

## What was measured

`tools/qa/probe-visual-sprint.js` registers 20 career-phase scenarios and runs Claude 2's audit engine
(`tools/qa/visual-audit.js`) unchanged in thresholds and judgement, at five views:

| View | Size | Scale |
| --- | --- | --- |
| `w1440` | 1440×900 | 100 % |
| `w1920` | 1920×1080 | 100 % |
| `w2560` | 2560×1440 | 100 % |
| `text125` | 1440×900 | 125 % text |
| `text150` | 1440×900 | 150 % text |

20 scenarios × 5 views = **100 views**, 0 page errors before and after.

Scenarios, all produced through the game's own public functions (`newGame`, `syncSeat`, `setExec`, `campElection`,
`an()/intro()`, `tick`, `talk`, `mnGo`, `openGuide`):

- governor Office, Executive, Courts, Legislature
- U.S. House Office, House chamber, Executive (oversight)
- President Office, Executive, Courts
- election night and official result after a **real defeat** (`se:"up"`, the engine counts the loss)
- a 46-character player name; a 149-character bill title carried through analysis and introduction
- 28 quarters of history
- a conversation with a bill's sponsor
- main menu, save/load slots, settings, the handbook

## Result

| Measure | Before | After |
| --- | --- | --- |
| Views complete | 100/100 | 100/100 |
| Page errors | 0 | 0 |
| Total findings | 173 | **108** |
| high | 7 | **0** |
| medium | 8 | **0** |
| low | 158 | 108 |
| `clip.text` | 5 | **0** |
| `contrast.text` (below AA) | 10 | **0** |
| `target.small` (< 24 px) | 42 | **1** |
| `contrast.comfort` (advisory 7:1) | 71 | 63 |
| `occlusion.edge-strip` | 8 | 7 |
| `occlusion.hit-test` | 36 | 36 |

## Defects fixed, with their measurements

1. **Hidden order label read as clipped text (4 highs, 318–338 px).** The governor's and President's "Sign" button carried
   its full order name in an `.sr-only` span. The label moved to `aria-label` on the button; no audit rule was changed.
2. **A counted campaign still labelled RUNNING (1 high, 1.68:1).** After a real loss the office card read RUNNING on the
   gold selected card with green ink. `candCard` now requires a live campaign (`G.camp && !G.camp.dead`), the status ink
   is class-based (`st-run/st-off/st-sig/st-bar`), and the selected card uses a dark proof colour.
3. **"Barred by law" at 3.46:1** — the status palette was retuned to `#ffa79b` on the dark card.
4. **Settings rows sliced at the panel edge (2 highs + 3 mediums).** 19 rows (1237 px) in an 826 px pane, cut mid-line and
   measured against the pane border. Rows are compacted (`.setr` 13→9 px, group margins), the pane declares a visible
   scrollbar, and slider tracks reach the 24 px target. The settings list now shows through "Audio" at 1440×900.
5. **Empty save slots at 3.67–3.79:1.** The card was painted at `opacity:.55`; the dimming is now on the card surface and
   border only, with readable text (`.slotc.empty`).
6. **18 px help plates and 20–21 px name links (41 targets).** `.hp` is 24×24 and inline name links carry 3 px padding in
   both `ui3.css` and `ui4.css` (the media-queried sheet loads last, which is why the first attempt did not take effect).

## Calibration change, for Claude 2's review

`tools/qa/visual/collect.js` now skips a text line that is **not fully inside a scrollable ancestor's visible box**
(`overflow-y: auto|scroll` with `scrollHeight > clientHeight`). Before this, rows parked below a scroll pane were measured
against the window edge (fake `clip.text` up to 12 px) and one sampled the pane's gold border as its background
(`contrast.text` 3.96:1 for "[" and "]").

This is not a relaxation of a genuine check: text clipped by a **non-scrollable** fixed-height box is still reported, the
thresholds are untouched, and the visual collector's own calibration still passes (`node tools/qa/visual-audit.js --calibrate`
→ PASS). It is proposed for Claude 2 to adopt or amend; the sprint tests pin the rule so it cannot silently widen.

## Remaining weaknesses (measured, not hidden)

- **`occlusion.hit-test` 36 (low).** Controls sit under the fixed command bar at first view on long pages (Election cards,
  Office lists, some headings). They are 60–80 % reachable and clear after scrolling; changing the bar would alter the
  approved frame, so this is left as an advisory.
- **`occlusion.edge-strip` 7 (low)** — the same bar overlapping a card's bottom edge at rest.
- **`contrast.comfort` 63 (advisory).** AA is met everywhere; these are small muted labels below the project's 7:1 comfort
  target.
- **Coverage limit.** The collector measures one scroll position per view; content deeper inside a scroll pane (settings
  below "Audio", long lists) is not scrolled and therefore not measured. A future pass should add a scrolled-pane view.
- **Scope limit.** Mobile remains paused by instruction; only desktop widths and text scaling were exercised.

## Reproduce

```bash
node tools/qa/probe-visual-sprint.js --out=qa-report/sprint          # 100 views
node tools/qa/probe-desktop-acceptance.js                             # 110/110 interactions
node --test tests/sprint-visual.test.js                               # 8 pins
node tools/qa/visual-audit.js --calibrate                             # PASS
```

Matched captures: `QA/screenshots/sprint-before/` and `QA/screenshots/sprint-after/` (governor and President Office, the
defeat result, settings, save/load, House chamber, a long bill title, a long name, and 150 % text).
