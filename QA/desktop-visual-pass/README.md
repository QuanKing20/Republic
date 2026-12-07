# Desktop visual pass — batch 1 (Office, People, Elections, Economy, Executive, History)

Branch `freebuff/office-release-review`. Revision under review: `bde8f72` + this batch
(`src/ui4.css`, `src/screens.js`, `src/almanac.js`, `src/art.js`).

## What this batch changes

A shared presentation layer (`src/ui4.css`, loaded after `ui3.css`) plus four small
renderer corrections. No simulation value, save field, portrait or approved painting is
touched.

1. **The canvas uses the screen.** `.view` was capped at 1380 px, so at 1920 and 2560 a
   third of the window was empty margin — the single strongest "browser page" signal.
   It now widens to 1700 px at ≥1600 and 1880 px at ≥2150.
2. **One control grammar.** Primary actions are filled brass keys; secondary actions are
   raised slate keys with a 1 px edge (they used to be transparent outlines that read as
   card borders); tabs are an index with a filled current page; disabled keys keep a
   bounded surface instead of fading into the panel. Paper surfaces (`.doc`, `.paper`,
   `.memo`) keep their own pencilled inks.
3. **One panel grammar.** Every panel opens with a masthead rule, so a column of cards
   reads as a document instead of floating boxes. Rows are ruled; figures are tabular.
4. **Workspace identity.** Six institutional accents: Career (brass), People (verdigris),
   Elections (campaign red), Legislature (leather), Government (steel), The Nation
   (verdigris-green), Information (archive sepia). All 15 tabs declare one.
5. **Composition fixes**
   - Office: at ≥1600 the content column no longer splits into two half-empty columns
     with a tall void under the desk; it is one reading column beside the dossier rail.
   - People: person cards use a fixed 96 px portrait column and put the trust reading on
     the card's baseline, removing the dead space that made cards uneven.
   - Executive: the duplicate full-width painting band above the Oval Office hero is
     gone; cabinet rows are a roster (portrait / department / gauge) instead of a
     paragraph per agency.
   - Booked tasks (`career-task`) are a sentence with one compact key on the right, not a
     full-width button bar under a paragraph.
6. **Corrections**
   - `lineChart` drew a lone dot on an empty grid when a series had values but no
     two consecutive quarters; it now shows the reading on a ruled card.
   - The platform chips carried inline colours; they are now a classed toggle with a
     chosen state (`aria-pressed`) the design layer can style.
   - The history record's five figures are a ruled instrument row instead of an inline
     flex row.

## Evidence

Deterministic capture: `tools/qa/screen-shots.js`, pinned world seed 21, portrait index
−40, one character (Dana Whitfield, Ohio), fixed revision check, waits for fonts, image
decoding and finite animations instead of sleeping. 6 screens × 3 desktop widths per
side.

- `before/*.webp` — the same revision with `src/ui4.css` removed from the page.
- `after/*.webp` — this batch.
- `before/capture-report.json`, `after/capture-report.json` — the measurements behind the
  table (overflow, broken images, resolved text contrast, control affordance, page height).

| Screen | Page height 1920 (before → after) | Weak controls 2560 | Contrast failures | Overflow | Page errors |
|---|---|---|---|---|---|
| Office | 2306 → 2147 | 1 → 0 | 0 → 0 | none | 0 |
| People | 2781 → 2545 | 0 → 0 | 0 → 0 | none | 0 |
| Elections | 4080 → 3662 | 1 → 4 (open) | 0 → 0 | none | 0 |
| Economy | 1955 → 2179 | 0 → 0 | 0 → 0 | none | 0 |
| Executive | 2624 → 2294 | 0 → 0 | 0 → 0 | none | 0 |
| History | 1080 → 1080 | 0 → 0 | 0 → 0 | none | 0 |

At 1440 the same comparison is 0 weak / 0 contrast failures on both sides, which is the
honest reading: the older affordance decision was mostly already legible, and the measured
gain is composition (less scrolling, wider canvas, one control language), not a rescue
from unusable contrast.

## Gates

- `npm test` — 996 pass, 0 fail (7 new in `tests/desktop-design.test.js`).
- `node tools/audit-m16.js` — no defects, no overflow.
- `node tools/qa/screen-shots.js --tag=after2` — 18 captures, 1 remaining measured defect
  (Elections staff-hire keys at 2560).
- `node tools/qa/office-perf.js` — desktop Office render 4.2 ms (was 6.7), nav 31.8–36.3 ms,
  CLS 0, 0 long tasks, FCP 84 ms; mobile render 2.5 ms.
- `node tools/package.js` — playable build in `dist/Republic` (62 source files);
  `tools/qa/build-check.js` BUILD OK, 59 files, 0 errors, portrait 640 px.

## Reproduce

```
node tools/qa/screen-shots.js --tag=after --only=Office,People,Elections,Economy,Executive,History
# baseline for comparison: move src/ui4.css aside, run with --tag=before, restore it
node --test tests/desktop-design.test.js
```

## Open defects and next batch

1. Elections staff-hire keys are flagged at 2560 by the affordance metric; inspect the
   staff panel's paper/slate context before changing colour.
2. Not yet given their own composition pass: Stories, Legislature, Draft, Laws, Courts,
   Justice, State, Energy, News. Each has a declared accent and inherits the panel,
   control and canvas rules, but its own layout has not been redesigned yet.
3. Legislature capture takes ~3 minutes because of the hemicycle; the harness bounds the
   animation wait, but that screen needs its own capture pass.
4. 2560 captures of People/Office exceed the image-attachment limit; the WebP set is the
   reviewable artefact.
