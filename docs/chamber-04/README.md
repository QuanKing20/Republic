# CHAMBER 04 · Character immersion and judicial design (isolated preview)

Branch `claude/chamber-people-justice-1215`, from CHAMBER 01 `529e9109` (draft #287). Desktop only. No production `src/`, `index.html`, shared CSS or released Chamber 01 file is edited. No assets, spending, mobile, engine work or merge.

**Play it:** open `chamber/people-justice.html` by double-click (Chamber 01 entry `chamber/index.html` is unchanged). On **People** and **Courts** a small `A / B / Original` pill sits beside the Chamber pill; **Alt+Shift+P** cycles it. `?people=a|b|off` and `?courts=a|b|off` also work. Regenerate with `node tools/qa/chamber-04/build-entry.js`. Choices are stored under `republic.chamber04.people|courts`; game saves are never touched.

## The four treatments (real DOM, real handlers, real portraits)
Each is scoped CSS on the existing markup, pinned to Chamber C tokens (`--ch-*`); no new colours, no artwork.
- **People A · Portrait gallery.** Faces lead: large painted portraits with a party-coloured top edge instead of a "D/R" badge, serif name, tracked role, thin relationship bar; no card boxes; tab row as underlines; one cinematic banner with the Chamber serif title.
- **People B · Influence roll.** A ruled roll for working through 99 colleagues: round portrait, name and office, background, trust bar on one line each; no wallpaper, double-rule masthead; the memory/alliance rail is separated by a column rule.
- **Courts A · The bench.** Institutional: banner kept, then the nine justices as one row of faces with the Chief Justice at centre, party-coloured edges, philosophy bands above, docket and case file below, nominees and precedent side by side.
- **Courts B · Docket first.** Case-file reading: the docket and live cases lead (22px serif case names, filled current stage), the bench becomes a compact ruled list with appointment history; masthead instead of wallpaper.

Why they differ: People A optimises for recognition and emotional investment (who is this person?), B for scanning and influence (who matters this quarter?). Courts A makes the bench the image of authority, Courts B makes the consequence (case, stage, next ruling) the lead.

Each political environment keeps its own identity: People is warm and portrait-led, Courts is cooler, ruled and procedural; both reuse Chamber type, spacing, hairlines and the single gold accent.

## Evidence
- `screens/`: 30 JPEGs, People and Courts, Original / A / B at 1280x720, 1440x900, 1920x1080, 2560x1440; 1440 full-length.
- `checks.json` (`tools/qa/chamber-04/checks.cjs`, real game, 4 sizes x 2 screens x 3 modes): saved game byte-identical after switching modes, no horizontal overflow, real clicks open a dossier / case, Tab reaches portraits and justices with a visible focus ring, text contrast >= 4.5 for A and B (7.0 People, 6.87 Courts), render median 7-17 ms, zero page errors.
- `node --test tests/chamber-04.test.js tests/chamber-01.test.js`: 11 pass.

## Prioritised audit of the remaining desktop screens
Seen at 1440x900 in the Chamber shell (`audit/` not stored; reproduce with the shoot script). Ordered by impact on first impressions and immersion.
1. **Stories (5,470 px tall):** longest screen, three-deep boxed cards, many small icon chips; needs one lead story with the rest as a ruled list.
2. **Elections (12 boxed sections):** wallpaper plate (`campaign-hq`) mismatched with the dossier; steps stacked as panels. Owned by FB2; not touched.
3. **Laws (15 boxes, 3,784 px):** repeated bordered law cards with 4 chips each; reads as a dashboard. Ruled ledger with an expand per law.
4. **Executive:** three nested panels deep for the first action ("Review decisions" buttons sitting in cards); decisions should be the page.
5. **Economy / Justice / Energy:** identical "report hero + tab + six-stat strip" template; redundant stat strips (the same figure appears in the strip, chart and briefing). Differentiate Justice (civic, ruled) from Energy (infrastructure).
6. **Nation:** map is strong, right-hand figures are an unstructured text block.
7. **Draft:** plain form on dark; good function, no sense of a legislative desk. Low urgency.
8. **History / Press:** acceptable; Press masthead is already editorial.
9. **Shipped People contrast:** original People fails 4.5:1 (measured 1.88:1 on some text); fixed by A and B, still open for the shipped screen.
10. **Chamber pill + top bar:** the preview pills crowd the bottom bar on 1280 wide; production needs a settings control, not a pill.

## Limits
Linux Chromium only; no native Windows or screen-reader testing. Dossier / case drawers and the Ohio (state) court tab, Former & candidates tab and Justice dossier were exercised for opening but not restyled. Justice appointment detail lines are hidden on Courts A (kept in the dossier and shown on Courts B). Full suite not rerun: no production file changed. Owner choice among A / B for each screen is still required; nothing is selected.
