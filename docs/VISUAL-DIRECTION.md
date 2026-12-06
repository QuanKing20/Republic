# Republic visual direction — editorial political drama

Status: proposed art direction and interface candidate, not accepted shipping artwork. Owner considers present visual quality insufficient. No automatic approval based on existing DINOv2/Qwen score. Keep gameplay depth, real controls, saved careers and approved portrait identities intact.

## Design goals
- Professional political strategy rather than a generic statistics dashboard: large editorial headings, quiet institutional surfaces, purposeful contrast, restrained ornament, coherent illustration.
- The office is a stage for politics, not wallpaper behind every panel. Surface the next meaningful decision, the person involved, stakes, and current facts; secondary data remains discoverable.
- Distinct art for career stages and institutions; preserve stable character identity and aging. No photorealism, toy-like geometry, flat vector scenery, real-person likenesses, baked UI text, party logos or invented game data.
- Benchmark Victoria 3's actual developer art/UX diaries (https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-49-graphic-overview and https://www.paradoxinteractive.com/games/victoria-3/news/dev-diary-74-ux-improvements), Suzerain official press kit (https://www.torporgames.com/presskit), and character-centered political drama. Learn principles, not proprietary assets.
- Existing scene integrity/structural/neural gates were calibrated against four role scenes. They can verify integrity and reject old styles, not establish premium visual quality. Do not blindly extend their four-key assumptions; create independently reviewed new reference pairs and update validation deliberately.

## Production batches (proposals, not generated assets)
Common art brief: detailed contemporary painted editorial illustration, credible American civic architecture and materials, restrained warm neutral / slate palette, cinematic but natural light, original compositions, no text, no watermark, no visible real public figure, negative space appropriate to actual interface. Create several alternatives per scene using existing local SDXL environment and verified weights/license; review full images and crops before any integration. Keep original files and metadata (prompt, seed, model, license, hash). No simultaneous GPU QA/benchmark. Preserve current user-approved portrait identities.

| Batch | Scene | Required visual story | Placement |
|---|---|---|---|
| A | Title | Capitol avenue in late afternoon, recognizable architecture, distant city, civic scale | Main menu, left-side negative space |
| A | Citizen workspace | Modest home/community organizing room, local maps, notebooks | Citizen/organizer Office |
| A | Campaign headquarters | Active volunteer space, maps and phones, human-scale movement | Elections/campaign |
| A | State legislative office | Working legislator desk, district maps, restrained civic decor | State office |
| B | State chamber | Credible semicircular seating, wood and stone, galleries | Legislature, actual seat UI separately |
| B | Committee hearing | Witness table, dais, microphones, public seating | Hearings |
| B | Congressional office | Distinct federal office, Capitol view, books and staff working | U.S. House/Senate |
| B | Governor suite | State executive meeting table, restrained state symbolism | Governor Office |
| B | Presidential office | Credible executive workspace, no depicted real person | President Office |
| C | Debate stage | Public debate, podiums, audience, no candidate faces | Debate events |
| C | Press room | Camera crews and lectern, no legible branding | Press |
| C | Election night | Broadcast studio and campaign room, no baked results/map values | Live election results |
| C | Court | Marble chamber, judicial bench, restrained lighting | Courts |
| C | Town hall | School/civic hall, residents, local candidate podium | Grassroots |
| D | Industry, housing, energy, education | Four policy-specific editorial illustrations | Economic and policy reports |

## Interface implementation order
1. Real before/after screenshots at the same exact game state and viewport (1440x900 and 420x900); title, creator, Office, People, Legislature, election night, bill desk and map. Use current gameplay-art-preview.js and extend existing visual tests rather than duplicate a framework.
2. Main menu/creator: title art, hierarchy, readable controls, portrait selection and five age stages.
3. Office and People: focused decision layout, portraits, relationships and next steps. No fake buttons or stats.
4. Legislature: real chamber data, seats and vote groups, committee progress and explanatory tooltips. Keep keyboard access.
5. Election night: actual data-driven maps, counts and transition controls; reduced motion mode; do not consume simulation RNG during animation.
6. Broader UI: consistent chart language and document typography. No visual clutter by default.

## Acceptance, not just screenshots
- Exact candidate and selected art hashes in reports, real loaded assets with raster evidence, no silent fallback.
- Preserve action handlers, legal constraints, state integrity, offline operation, saved-state equality for presentation-only changes.
- Use actual screenshots for creative review (including owner feedback). Model screening supplements rather than replaces judgment. Reference positive set must reflect accepted target quality, not merely currently shipped images.
- WCAG 2.2 contrast as a design baseline (https://www.w3.org/TR/WCAG22/): normal text 4.5:1, large text 3:1; visible focus and adequate targets. Test at 420 and 1440 widths. Avoid overflow, clipping, unlabelled icons or interactions.
- No unreviewed mass asset promotion. Candidate branch, approved art and manifest validation, full tests before integration; zero additional spend. Do not restart the portrait factory or destroy prior artwork.
