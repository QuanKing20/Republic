# Portrait screen for #582

The first 231 characters and studio2044 were reviewed in chronological contact sheets. The catalog now also includes studio2142 from #576 and original studio4101. review.json uses stable IDs, not page numbers. The original 231 consist of the 147 original core entries, 48 chamber and overlay entries, and 36 supplemental entries. The creator and individual saves may use subsets of the catalog.

## What changed

- 63 timeline revisions address apparent reversals in facial lines, hair, cheek volume and expression, especially at 35–44 to 45–54. These are visual judgments. The old and revised orders are recorded in review.json. No portrait assignment migration is needed.
- Replacements from #576 cover studio2035g, studio2036g, studio2037e and g, studio2038g, studio2039g and studio2040g. The two other candidates from the #578 workstream soften premature lines on new09g and new23g. Original files remain recoverable from #579 at 9dff2f78dbb4e83be2b89d42312294f400bee0b2.
- Original studio4101 was generated as eight painted cells. Each 392 by 490 crop is encoded from the source without enlargement. The optional smile is a reference outside the active catalog. Test larger dossier sizes before approval.
- Chromium supports an inset for images requested at 56 px and smaller. Browsers without object-view-box retain the existing crop.

## Reproduce

Run the catalog-screen workflow or run its commands from the repository root. The combined verifier needs git history including the original studio0017 import. The gallery test requires Playwright and Chromium. Open tools/catalog-screen/review.html locally in a full checkout. Use Revisions for the focused queue and All portraits to inspect any ID. Use Blind match for 12 adjacent and 12 career trials with randomized same-group alternatives. Enable 48 px before starting to check smaller screens. Export results after each session. Results stay local and disappear when the page closes. The test script deliberately answers four trials incorrectly to check scoring. Automated answers provide no evidence of player recognition.

## Remaining review

The proposed adjacent and career recognition thresholds are 95% and 85% respectively. Recruit independent players and compare first exposures at consistent sizes. Report sample counts by ID and age transition before considering acceptance. The game adjusts framing on 21 paintings across cast075, cast103, cast112, cast115, cast185, cast255, cast158 and cast253. The gallery intentionally shows the original composition. Inspect new22 midcareer line treatment and studio2040 hair and cheek detail at full resolution. Check for confusion between studio2023 and studio2027. No final native-scale or player approval is implied. The game reuses portraits across the wider population.
