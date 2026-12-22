# CH129 portrait artistic acceptance and age correction

Review base: #549 `45b50fbd`. Correction branch: `claude/portrait-artistic-acceptance-ch129`. No production merge. **Technical verdicts** (decode, size, hashes, saves, allocation, browser) and **artistic verdicts** (age band, identity, framing, palette) are separate; the artistic ones are my visual review of the sheets in `sheets/` and the owner decides.

**CH128:** no separate CH128 findings had been published by me. CH128 as assigned in #63 (review #548 batch 1 and studio2035-2039) is done here and folded into CH129.

Legend per stage in true age order (18-24, 25-34, 35-44, 45-54, 55-64, 65-74, 75+, taken from `pface.js`, not filenames): **P** pass, **p** pass with advisory, **H** hold (shipped in #549 but not acceptable), **R** reject (staged art only), **X** held and restored to the original on the correction branch.

## Totals (163 paintings)
pass 107, pass with advisory 17, hold 6, reject 7, held and restored 26.

## Per-identity ladders
| Family | Identity | Ladder (18-24 to 75+) |
|---|---|---|
| PR546/549 replacement | c102_08 | - - X X - X - |
| PR546/549 replacement | c102_09 | - - P - P p - |
| PR546/549 replacement | c102_10 | - - P P - p - |
| PR546/549 replacement | c102_11 | - - P - P P - |
| PR546/549 replacement | c102_13 | - - X - X X - |
| PR546/549 replacement | c102_17 | - - X X - X - |
| PR546/549 replacement | c102_18 | - - X - X X - |
| PR546/549 replacement | c102_22 | - - P P - P - |
| PR546/549 replacement | c102_23 | - - P P - P - |
| PR546/549 replacement | c102_25 | - - P - P P - |
| PR546/549 replacement | c102_26 | - - X X - X - |
| PR546/549 replacement | c102_27 | - - P P - P - |
| PR546/549 replacement | c102_28 | - - X X - X - |
| PR546/549 replacement | c102_33 | - - X P - X - |
| PR546/549 replacement | c102_34 | - - X - X X - |
| PR546/549 replacement | c102_35 | - - P P - P - |
| PR546/549 replacement | c102_36 | - - X X - X - |
| PR546/549 replacement | cast220 | p p P P p P P |
| PR548 batch 1 | studio0015 | p P P R P P p |
| PR548 batch 1 | studio0016 | p P P P P P P |
| PR548 batch 1 | studio0017 | p P P P P P p |
| PR548 batch 1 | studio0018 | P P P p p R P |
| PR548 batch 1 | studio0019 | P P P P R P P |
| PR548 batch 1 | studio0020 | P P P R P P P |
| PR548 batch 1 | studio0021 | p P P P P P P |
| PR548 batch 1 | studio0022 | R P P P P P P |
| PR548 batch 1 | studio0023 | P P P R P P p |
| PR548 batch 1 | studio0024 | P P p R P P P |
| studio2035-2039 | studio2035 | p P P P P P H |
| studio2035-2039 | studio2036 | P P P P P P H |
| studio2035-2039 | studio2037 | P P P p H P H |
| studio2035-2039 | studio2038 | P P P P P P H |
| studio2035-2039 | studio2039 | P P P P P P H |

`-` = stage not part of this review (the c102 d-g stages are unchanged originals).

## Every non-pass stage with correction instruction
- `c102_08a` (35-44, 640x853, sha256 `fdd514e8ba4a`, original restored `5ba1e06ca6c2`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_08b` (45-54, 640x853, sha256 `688a40676a0e`, original restored `1c79d41dc777`) **hold-reverted**: Deepened wrinkles and sculpted cheek; lead hold
- `c102_08c` (65-74, 640x853, sha256 `ed1d037978ab`, original restored `2482c10b32ac`) **hold-reverted**: Deepened wrinkles; lead hold
- `c102_09c` (65-74, 640x853, sha256 `6788f195c57d`) **pass-advisory**: Skin tone more orange than the original (palette)
- `c102_10c` (65-74, 640x853, sha256 `be8c78c54926`) **pass-advisory**: Contrast higher than the original (palette)
- `c102_13a` (35-44, 640x853, sha256 `7b1889999f90`, original restored `69324a45b27c`) **hold-reverted**: Reads 50+, older than the unchanged 45-54 stage (age regression)
- `c102_13b` (55-64, 640x853, sha256 `a4ff8e07ff39`, original restored `d9e9d2ad8a93`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_13c` (65-74, 640x853, sha256 `96fd251599cb`, original restored `0964f9a53042`) **hold-reverted**: Deepened forehead and cheek lines; lead hold
- `c102_17a` (35-44, 640x853, sha256 `564918cbfe47`, original restored `2f640f242779`) **hold-reverted**: Reads about 50, older than unchanged 45-54 stage; lead hold
- `c102_17b` (45-54, 640x853, sha256 `b3f8a15c6281`, original restored `992df33198ab`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_17c` (65-74, 640x853, sha256 `f76820f6765f`, original restored `10622577b518`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_18a` (35-44, 640x853, sha256 `ef3bb20f9ec7`, original restored `a1de14ec3d8a`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_18b` (55-64, 640x853, sha256 `ad9f22b4ae69`, original restored `0c2d6cfeec9b`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_18c` (65-74, 640x853, sha256 `a46a8f5ab527`, original restored `33ac4fd8a1aa`) **hold-reverted**: Neck cords and wrinkles deepened; lead hold
- `c102_26a` (35-44, 640x853, sha256 `9c6c5926f025`, original restored `4aa6828b2df9`) **hold-reverted**: Gaunt cheeks and neck cords; reads 50+ at 35-44
- `c102_26b` (45-54, 640x853, sha256 `6c51c40c68ee`, original restored `785530ba1604`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_26c` (65-74, 640x853, sha256 `45d8bdd28182`, original restored `0e675c33d052`) **hold-reverted**: Neck cords deepened; lead hold
- `c102_28a` (35-44, 640x853, sha256 `5eb623e85212`, original restored `465f64c95006`) **hold-reverted**: Heavier lines, reads about 48 at 35-44
- `c102_28b` (45-54, 640x853, sha256 `a7e27cdbda38`, original restored `36e749789fad`) **hold-reverted**: Passes on my review; restored to honor the lead hold on this identity
- `c102_28c` (65-74, 640x853, sha256 `27d1ab1169b8`, original restored `731c8d8c01c8`) **hold-reverted**: Expression changed to a smile; lines deepened
- `c102_33a` (35-44, 640x853, sha256 `14ab1d6932bc`, original restored `0a6349ffd6c0`) **hold-reverted**: Face rounder and heavier than the original, reads older
- `c102_33c` (65-74, 640x853, sha256 `1ff389bac7c2`, original restored `86a121713387`) **hold-reverted**: New forehead mole and blemish
- `c102_34a` (35-44, 640x853, sha256 `58440f049a5b`, original restored `4f63b451868e`) **hold-reverted**: Over-sculpted cheek and jaw; lead hold
- `c102_34b` (55-64, 640x853, sha256 `2eba9ac507b4`, original restored `f0678ac5240d`) **hold-reverted**: Hair splits into two tones along a hard vertical line (artifact)
- `c102_34c` (65-74, 640x853, sha256 `e472233f740e`, original restored `51a9cdc02345`) **hold-reverted**: Deepened lines; lead hold
- `c102_36a` (35-44, 640x853, sha256 `01eb5f18cddd`, original restored `6724f8c778b3`) **hold-reverted**: Reads 55 at 35-44; older than unchanged stages after it (regression)
- `c102_36b` (45-54, 640x853, sha256 `19c979224424`, original restored `c42ee06c8fe1`) **hold-reverted**: Hair grayer and face older than the unchanged 55-64 stage (regression)
- `c102_36c` (65-74, 640x853, sha256 `30602fcef4ad`, original restored `330d7e74e591`) **hold-reverted**: Neck cords deepened; lead hold
- `cast220f` (18-24, 780x975, sha256 `e51ffb62aedf`) **pass-advisory**: Reads mid-20s at 18-24 (advisory)
- `cast220a` (25-34, 780x975, sha256 `3f85c9e25dff`) **pass-advisory**: Reads about 32 at 25-34 (advisory)
- `cast220g` (55-64, 1120x1400, sha256 `a8fdf8ad1c8a`) **pass-advisory**: Close to c in apparent age; more gray and lines recommended (advisory)
- `studio0015a` (18-24, 640x800, sha256 `7ebe92af8b06`) **pass-advisory**: Reads about 26; drop earrings differ from later pearls
- `studio0015d` (45-54, 640x800, sha256 `bcba50cca412`) **reject**: Three-quarter pose and lower crop break the frontal series; reads no older than c
- `studio0015g` (75+, 640x800, sha256 `d277e7f98756`) **pass-advisory**: Overshoots to about 90, gaunt; clothing changes
- `studio0016a` (18-24, 640x800, sha256 `f1535ec77eeb`) **pass-advisory**: Reads 28-30; head scale larger than later stages
- `studio0017a` (18-24, 640x800, sha256 `a38b86749863`) **pass-advisory**: Reads about 30
- `studio0017g` (75+, 640x800, sha256 `39bc916ee33a`) **pass-advisory**: Clothing and pose change
- `studio0018d` (45-54, 640x800, sha256 `337544600d11`) **pass-advisory**: Darker palette than neighbours
- `studio0018e` (55-64, 640x800, sha256 `74bc1195cf15`) **pass-advisory**: Head scale larger than neighbours
- `studio0018f` (65-74, 640x800, sha256 `2adf19ef7533`) **reject**: Style break: white backdrop, sketch rendering, different palette
- `studio0019e` (55-64, 640x800, sha256 `b803719c52ba`) **reject**: Hairstyle changes from afro to a side sweep, jewelry changes, hair reads younger than d
- `studio0020d` (45-54, 640x800, sha256 `1123b25f6111`) **reject**: Figure about 35% smaller than neighbours and darker palette
- `studio0021a` (18-24, 640x800, sha256 `68072436ff2e`) **pass-advisory**: Glasses frames reddish; later stages black
- `studio0022a` (18-24, 640x800, sha256 `7c4e96eb9e3a`) **reject**: Gray in temples and beard at 18-24; reads 35+, older than b (regression)
- `studio0023d` (45-54, 640x800, sha256 `feae6573e18d`) **reject**: Seated three-quarter pose with chair visible, small dark figure
- `studio0023g` (75+, 640x800, sha256 `a931514022c0`) **pass-advisory**: Tight crop breaks scale
- `studio0024c` (35-44, 640x800, sha256 `0d6cecba4ac5`) **pass-advisory**: Gray appears earlier than d; fix with d or tone c down
- `studio0024d` (45-54, 640x800, sha256 `6580ab448ee9`) **reject**: Age regression: dark hair and goatee, reads younger than c which has gray streaks
- `studio2035a` (18-24, 780x975, sha256 `90bc3050b9e7`) **pass-advisory**: Reads about 28
- `studio2035g` (75+, 1120x1400, sha256 `4f1c16885f30`) **hold**: Regression: reads about 65 and no older than f; 75+ not met
- `studio2036g` (75+, 1120x1400, sha256 `89acc71dad41`) **hold**: Not visibly older than f; 75+ not met
- `studio2037d` (45-54, 780x975, sha256 `c2f552980d4a`) **pass-advisory**: Abrupt red-to-gray hair step from c
- `studio2037e` (55-64, 1120x1400, sha256 `9c2fb546a05a`) **hold**: Regression: hair browner and fuller than d, reads younger
- `studio2037g` (75+, 1120x1400, sha256 `e7ece5eb6591`) **hold**: Nearly identical to f; 75+ not met
- `studio2038g` (75+, 1120x1400, sha256 `d73b064e7c17`) **hold**: Regression: reads about 65, hair less gray than f
- `studio2039g` (75+, 1120x1400, sha256 `dc7823b9c39a`) **hold**: Regression: face older but hair darker than f

## Exact correction instructions
- **Held c102 repaints (restored to originals here):** regenerate from the original at lower image-to-image strength; compare against the original at 50% overlay: eye spacing, nose, jaw, hairline and expression must match; skin lines must not exceed the original; a stage must never look older than the unchanged stage after it in its true age order (check against the `deafbcg`/`deabfcg` order, not a/b/c).
- **studio0015d, 0018f, 0019e, 0020d, 0022a, 0023d, 0024d (reject):** regenerate that stage only, anchored to the same identity's neighbouring stages: same pose (frontal, shoulders square), same head scale and crop as c and e, same backdrop palette, same hairstyle and jewelry. 0018f needs oil-paint rendering and the shared warm backdrop (not white). 0022a: remove all gray from hair and beard, target apparent age 22. 0024d: add graying temples and goatee at least equal to c (or tone c down) so apparent age rises monotonically. 0019e: restore the afro and hoop earrings.
- **studio2035g, 2036g, 2037e, 2037g, 2038g, 2039g (hold):** the 75+ stage must read at least 78: deeper nasolabial and neck lines, thinner lips, hair fully white. 2037e: restore auburn-gray proportion between d and f (less brown than d). 2039g: hair as white as f or whiter. (2038g and 2039g proposals are with the coordinator; this review adds the age numbers.) These remain in #549 runtime; with no earlier art to restore, they need regeneration.
- **Advisories** (listed above) are not blocking.

## Correction branch
26 held c102 stages restored to the exact original bytes (hash-verified against the recorded original SHA-256), 32 accepted replacements kept (7 cast220, 25 c102). Inventory regenerated (1770 entries, 26 digests changed back), launcher re-pinned (`2afa726c...`). New verifier `candidate-qa/verify-ch129-portraits.cjs`; historical verifiers and the CH127 verifier unchanged. Originals and saves preserved: allocator, chronology and catalog untouched.

## Gates run locally on the correction branch
- `verify-ch129-portraits.cjs` vs exact #545: PASS (26 gameplay suites, per-file dimensions, all other inventory entries unchanged)
- `studio-2041-cross-save.cjs` vs #549: PASS (recorded portraits and age frames identical, RNG intact)
- `portrait-ranking-2041-parity.cjs`: PASS (5 fixtures, exact)
- `studio-2041-browser.cjs` Linux Chromium: 1608 painted and decoded, 0 duplicates, 0 errors, 60 tab cases
- Windows and Linux: `.github/workflows/ch129-portraits.yml` runs on push; results in the PR.

Regeneration of #548 and studio2035-2039 stages could not be done here (no image model in this environment); only restoration of originals was possible.
