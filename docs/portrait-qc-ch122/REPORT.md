# CH122 portrait quality control and integration

Base `2a552c0`. Candidate branch `claude/portrait-quality-integration-ch122`. No production merge. Visual verdicts are an independent review of contact sheets in `sheets/`; automated similarity is supporting evidence only. **Owner retains final artistic approval.**

## Result
| Proposal | Submitted | Accepted | Rejected |
|---|---|---|---|
| #529 studio0003-0014 (84 files) | 12 identities | 0 | 12 (age floor) |
| #529 c102_07-36 a/b/c repaints (90 files) | 30 identities | 17 identities (51 files) | 13 identities (39 files) |
| #534 Marcus c102_20 d/e/f/g | 4 files | 0 | 4 (backdrop/lighting seam) |
| #539 cast220 a-g | 7 files | 7 | 0 |

Integrated: **58 files** (7 cast220, 51 c102). Same filenames, so no catalog, allocator, chronology or save-assignment change. CH120/CH121: no open batches found at review time (searched PRs and titles); the tooling reruns on any new batch.

## Accepted
- cast220 a-g (all seven). Same man, glasses, pose, coat; palette steady (background RGB spread under 20). Advisory: c (45-54) and g (55-64) are close in apparent age; g has grayer hair and stubble, ordering is still monotone.
- c102_08, 09, 10, 11, 13, 17, 18, 22, 23, 25, 26, 27, 28, 33, 34, 35, 36 at a/b/c: identity and apparent age preserved, native 640x853 detail.

## Rejected, with exact correction instructions
- **PR529 c102_07 (abc)**: Face re-aged: deeper brow/nasolabial lines and gaunt cheeks in a/b; original apparent age not preserved.
- **PR529 c102_12 (abc)**: a/b/c hollow cheeks and heavier lines; reads 8-10 years older than the original at a and b.
- **PR529 c102_14 (abc)**: b/c gain heavy eye bags and blotchy mottling; c skin texture diverges from the original.
- **PR529 c102_15 (abc)**: b/c: brow furrow and redder, harsher skin; expression changed from the original neutral look.
- **PR529 c102_16 (abc)**: Severe re-aging and bony cheeks at a/b; identity drifts (ears, jaw, brow) from the original.
- **PR529 c102_19 (abc)**: a reads younger and the beard is shorter than the original; b/c lose the original beard shape.
- **PR529 c102_20 (abc)**: Face reshaped at all three stages (narrower jaw, tighter smile); does not match the original Marcus a/b/c that the PR #534 d-g repaints are meant to join.
- **PR529 c102_21 (abc)**: Nose elongated and brows thickened at a/b/c; identity drift is obvious.
- **PR529 c102_24 (abc)**: b/c read about 8 years older than the original and hair loses curl definition; hold for repaint.
- **PR529 c102_29 (abc)**: Brow and scowl changed, collar and jacket changed at a; mustache shape differs.
- **PR529 c102_30 (abc)**: a/b/c re-aged with deep wrinkles; a no longer reads as the original mid-thirties face.
- **PR529 c102_31 (abc)**: c gains deeper creases and a new mole; a/b faces broaden; hold for repaint.
- **PR529 c102_32 (abc)**: Hairline and forehead lines re-aged at a/b; beard colour jumps at b.
- **PR529 studio0003 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0004 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0005 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0006 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0007 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0008 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0009 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0010 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0011 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0012 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0013 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR529 studio0014 (abcdefg)**: Stages a (18-24) and b (25-34) read about 35-50 years old; age floor not met. Stage d is lit and graded differently from its neighbours.
- **PR534 c102_20 (defg)**: Strong paintings, but backdrop is 25-40 luma levels darker than the unchanged a/b/c and warmer; visible jump between stages e, a, f, b. Manifest also mislabels f as 55-64: in the game f is band 45-54 and b is 55-64.

### Shared correction instructions
- **studio0003-0014**: repaint a at a true apparent age of 20 and b at 28 (smooth skin, no nasolabial or forehead lines, full hair colour, softer jaw, no heavy brow). Keep c-g as submitted only if the ladder a<b<c<d is visibly monotone afterward. Match stage d's lighting and backdrop grade to its neighbours (d is darker and vignetted in 0003, 0009, 0010, 0011). Resubmit all seven stages as one set. Pose, clothing and earrings must not change between ages (studio0003 earrings, studio0012 collar and tie).
- **c102 repaints (7, 12, 14, 15, 16, 19, 20, 21, 24, 29, 30, 31, 32)**: regenerate with a lower image-to-image strength so the original face is preserved; compare against the original at 25% overlay: eye spacing, nose length, jaw width, hairline, facial hair outline and expression must match; skin lines must not exceed the original. Reject any output where a younger stage looks older than its original.
- **Marcus c102_20 d/e/f/g**: regrade the backdrop to the original gray-olive (mean RGB about 100,90,80 from the unchanged a/b/c; candidates are 62-81) and match mean luma about 103 (candidates 89-94). Fix manifest chronology: this identity is `deafbcg`, so f is band 45-54 and b (unchanged) is 55-64. Do not integrate with #529's rejected c102_20 a/b/c; either repaint a/b/c to match or keep originals.

## Automated evidence
`automated-qc-all-proposals.json` covers 44 sets / 185 files. Every file decodes as static WebP at native size, with unique hashes and no collision with the 1,456 runtime portraits. Warnings are advisory: background-corner drift (noisy on painted textures), graying heuristic, one framing flag. Identity evidence: within-identity HOG similarity about 0.93-0.97 vs 0.86-0.91 for other identities. This separates only weakly, which is why it is not used as approval.

## Gates run on the candidate
- `candidate-qa/verify-portrait-ch122.cjs` (parent comparison, 1733 files, new inventory pin `b7ff0d16...`, 25 gameplay suites): PASS
- Historical `verify-studio-2036.cjs` untouched; PASS on parent worktree `2a552c0`. It is intentionally superseded for this candidate because it pins the old inventory hash and the 354x472 size of the 90 c102 stages.
- `studio-2035-cross-save.cjs` parent vs candidate (every fixture: recorded portrait and age frames identical, RNG intact): PASS
- `portrait-ranking-2035-parity.cjs` (5 fixtures, exact allocation, reload, RNG): PASS
- `studio-2035-browser.cjs`, Linux Chromium: 1608 portraits painted and decoded, 0 duplicates, 0 missing, 16 save cases, 60 tab cases, no overflow: PASS
- `tests/portrait-*.test.js`: 7/7 PASS. Full `npm test`: see PR.
- Windows: `.github/workflows/portrait-ch122.yml` runs the same chain on ubuntu and windows after push; results are reported in the PR.
