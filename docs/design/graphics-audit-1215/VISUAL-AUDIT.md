# Whole-game visual audit, 2026-12-15

Baseline: commit `145e968a` (frozen #264 candidate). Method: real Chromium via `tools/graphics/capture.js`, four seeded careers (state legislator AL, citizen OH, governor OH, president TX) × all 15 tabs at 1440×900, plus 1280×720 and 1920×1080 for Office, People, Elections and Chamber. Screenshots: `screens/` (contact sheets `sheet1-5.jpg`, `title-baseline.jpg`). Raw layout metrics: `baseline-metrics.json`. Prototype metrics: `measure.json`.

## Summary
The game is consistently dark navy with gold, but it reads as "AI dashboard": every tab opens with a painted plate whose subject is generic, labels are tiny capitals, almost every region is a bordered gradient card, and the sticky chrome takes a quarter of a laptop screen. The shell is not wrong; the **repetition and noise** are.

## Ranked defect register
Source locations point at the baseline.

### P0 (blocks enjoyment or use)
1. **Sticky chrome eats the window.** Ribbon 104 px + Advance bar 72 px = 176 px of 720 (24%); at 200% zoom 145 of 360 px remain for content. `src/ui.js:82` (`dossierRibbonH`), `src/ui3.css`/`ui4.css` §9, `.cmd` in `src/style.css:29`. Seen on every screen (`sheet*.jpg`). Fixed in prototypes A/B: 614/620 px and 306/308 px.
2. **Painted plate on 10 of 15 tabs, mostly unrelated to the screen.** Elections shows a generic office as "campaign HQ" (`src/menu.js:273`, `src/scenes.js:151` `distinct.hq`); Economy and Press use business-meeting photographs; Drafting/Laws/People/Chamber each have a different artistic style (painted oil, photo-real, procedural SVG). Scene kinds per tab: `metrics.json` (`scene`, 11 distinct kinds). This is the "mismatched AI artwork" the owner objects to. Prototypes remove all plates except Office's (B keeps one dimmed strip, A none).
3. **Executive screen stacks three headers**: a text banner, a second painted plate ("The Governor's Mansion"/"Oval Office") and a third "Administration priorities" card, so the first decision is pushed below the fold (`src/menu.js:272`, `src/govui.js`). The Executive design lock requires one hero on governor/president, so prototypes keep that plate and only the redundant text banner is a candidate for removal (not changed here).
4. **Primary content below the fold on Office.** The 260 px hero precedes "What needs a decision"; at 1280×720 only one decision is visible and its buttons sit under the Advance bar (`src/screens.js:258`, `office-head`). Prototypes shrink the hero to a 72–90 px identity strip.

### P1 (hurts polish and readability)
5. **Micro-typography.** Text nodes under 12 px per screen: Office 37, People 70, Economy 49, News 40 (smallest 10.5 px); 1,044 of 7,390 text nodes (60 screens) at 11 px. Letter-spaced gold capitals for kickers and group labels. Prototype floor: 12 px, 0–3 stragglers remain.
6. **Everything is a bordered gradient card.** Nested cards on People, Justice, Energy, Executive; no rest areas. A uses flat panels, B uses ruled sections.
7. **Duplicate identity.** The player's portrait appears in the ribbon and again in the hero (Office, Elections, Governor, President).
8. **Empty space with no content.** Laws shows a half-empty page under one sentence; Stories header is a plate with nothing in it; Courts "Nominees" and Energy "Where the power comes from" are empty boxes ("The chart fills in as quarters pass").
9. **People list is slow to scan.** 36 tall cards (120 px portrait) per page; relationship, the one thing that changes, is a 2 px bar. Fully visible colleagues above the Advance bar at 1440×900 (measured): baseline 2, A 4, B 4. B rows are not yet as compact as intended (relationship text wraps); a markup change would be needed for a true table.
10. **Map color.** Nation map uses a saturated teal that clashes with the navy and the party red/blue elsewhere (`src/art.js` map ramp).
11. **Keyboard focus not visible** on the first tabbable controls in the baseline (probe: three Tab presses, no outline). Prototypes add a 2 px focus ring. Probe is shallow; a full keyboard audit is missing.

### P2 (consistency)
12. Three serif/sans mixes: headings in serif at several sizes (21, 22, 24, 30, 36 px all occur) with no scale.
13. Chart headings and tags at 11 px, e.g. `.ch`, `.pb`, `.kick`.
14. Title screen is the strongest piece (clean, one plate, readable) but its plate (legislative office) is not the one the game later shows, so identity is not carried through.
15. Gold on navy for body-adjacent text (links, "Why it matters") is the lowest-contrast text pair that is actually used.

## Contrast (automated)
`measure.js` computes WCAG contrast per text element. Limitation: it cannot see CSS gradients or images behind text, so it reports false failures for gold buttons ("Advance a quarter" 1.08:1 is wrong; the real ratio is about 10:1). Excluding those, the baseline's genuine low-contrast pairs are muted labels on cards; the prototypes raise muted text to `#a3aebb`/`#a9a395` (about 7:1 on panel). A hand audit with a color picker is still needed before any shipping decision.

## Measurements (1440×900 unless stated; baseline / A / B)
| Measure | Baseline | A Ledger | B Dispatch |
| --- | --- | --- | --- |
| Sticky chrome at 1280×720 (px) | 176 | 106 | 100 |
| Content visible at 1280×720 (px) | 544 | 614 | 620 |
| Content visible at 200% zoom (640×360) | 145 | 306 | 308 |
| Mean median `render0` over 6 tabs (ms) | 1.93 | 1.85 | 1.75 |
| Max JS heap over 6 tabs (MB) | 9.9 | 9.6 | 9.9 |
| Text nodes < 12 px, Office / People | 37 / 70 | 2 / 3 | 2 / 3 |
| Page errors | 0 | 0 | 0 |
| Nav → People, open dossier, advance quarter | pass | pass | pass |
| Visible focus ring after Tab | no | yes | yes |
| Horizontal scroll at 1280 | no | no | no |
Render cost, heap and DOM size are unchanged within noise (CSS-only prototypes; DOM +6 nodes from the switcher). Timings are headless Chromium on a shared CPU, indicative only.

## Coverage and limits (what this audit did NOT do)
- Not examined: election-night view, crises/moments modals, character-creation wizard, drawers (guide, dossier) and the Save/Settings screens (FB2 owns Elections; another lane owns first impressions). Stories detail views, Drafting results, Court cases, Energy projects, mid-game states with many bills, and long-career (20-year) states were not captured.
- Only desktop at 1280/1440/1920. 2560×1600 and DPR 2 not captured.
- Prototypes restyle with CSS over the existing markup; they do not change which information is shown. Deeper layout changes (for example a true People table with sortable columns, or removing the Executive text banner) need markup work and were left out deliberately.
- Prototype pass covers shell, Office, People and incidentally every tab's header; other tabs inherit tokens but were not hand-tuned (see `screens/` Elections and Chamber for how they look).
- Suzerain: no written art direction was available; nothing about it is claimed.

## Prototype comparison and recommendation
- **A Ledger** keeps the left rail and all current wording, drops every plate, and is the safest change. Weakness: still a lot of boxed cards; the Executive plate remains by design lock.
- **B Dispatch** changes navigation to a top bar (gains width, loses the grouped labels), turns cards into ruled sections and People into a ledger; keeps one dimmed plate on Office. Weakness: 15 tabs in one row is tight below 1280 px (it clips at ~1200), and it departs more from the established feel.
Recommendation: adopt **A's chrome and type floor first** (lowest risk, fixes P0 1, 2, 4 and P1 5), then trial B's People ledger inside A. The owner decides; nothing is enabled by default.
