# Independent native review of two portrait repair candidates

Reviewer: `/root/portrait_research`  
Date: 2026-12-22  
Baseline source commit: `1273a42582c2ce146fef4530e7f6c9be4e93ab25`

## Decision

Both candidates pass this independent native-detail review and may proceed to controlled export and actual-game testing. **Neither receives final asset, family, runtime, or production acceptance here.** The original catalog screening verdicts remain attached to the original asset hashes.

The reviewer inspected both raw candidate PNGs and the native a/original-g/b references for each family using `view_image`. This is a visual judgment of continuity and craft, not an exact-age estimate or an automated metric result.

| Gate | new09g candidate | new23g candidate |
| --- | --- | --- |
| Anatomy and finish | 2 | 2 |
| Identity fidelity | 2 | 2 |
| Age continuity against a/b | 2 | 2 |
| Art direction and lighting | 2 | 2 |
| Framing at native view | 2 | 2 |
| Actual roster and dossier rendering | U | U |

Scores use `docs/portrait-refinement/RUBRIC.md`; no averaging is applied. These are native-review scores only.

## new09g

Candidate: `/workspace/scratch/5911303a9338/generated_images/exec-12098f48-4d4c-4bd6-9247-27628597f2c5.png`  
Candidate SHA-256: `d4ce07a646a7d0b52de27f5d0fa073940b46ae29f954988179c9b075ca5993eb`  
Native dimensions: 1122 × 1402 pixels

### Observed improvement

The original g showed more pronounced forehead/under-eye creases, a thinner mouth, and more hollow cheeks than the following b. The candidate reduces those cues while retaining a recognizable bridge between a and b. Its cheek volume, nose, closed-mouth shape, curls, brown jacket, and light inner garment remain coherent with the references.

Mild forehead and under-eye detail remains rather than a uniformly smoothed face. The eyes have coherent iris/pupil placement; no duplicated facial structures or new hair/clothing seams were observed. The finish is finely painted and somewhat smoother than the original g; verify its relative sharpness and contrast against a/b at the real game sizes.

### Reference bindings

| Reference | SHA-256 |
| --- | --- |
| `assets/portraits/new09a.webp` | `673c54b250c89c767cdb4c460759a044cdf84b88f113c6455f164d086781c647` |
| `assets/portraits/new09g.webp` | `c37fd188c8b9c775d9dd8748475a169ece87fe877a99f1367e6144135871eaed` |
| `assets/portraits/new09b.webp` | `dbeb9a2fec5b841ac8904fe3bdc9f8758525944bf0c2b000b69243febecae927` |

## new23g

Candidate: `/workspace/scratch/5911303a9338/generated_images/exec-36075516-9a1a-4c7b-9a00-725afd725d1a.png`  
Candidate SHA-256: `28e1a96ce685c6b943e94f0603478fe6ac331134a9a3b741e73d184cdd33a98d`  
Native dimensions: 1122 × 1402 pixels

### Observed improvement

The original g had deeper forehead/outer-eye creasing and sharper cheek/mouth folds than the following b. The candidate softens this overstatement while preserving the recognizable face, side-parted dark bob, navy jacket, light inner garment, and three-quarter composition. It reads plausibly between a and b without claiming an exact inferred age.

Both eyes and the closed mouth read coherently at native resolution; no material new anatomy error was observed. Natural facial asymmetry remains. Background and garment brushwork remain painted, with intact hair boundaries. Confirm final exported framing and the degree of smoothing against a/b in the actual roster and dossier.

### Reference bindings

| Reference | SHA-256 |
| --- | --- |
| `assets/portraits/new23a.webp` | `efe0c65970292490dac6abecb7135bc6fd0cb498da5ff7b5f5af1dd66cc9e8b0` |
| `assets/portraits/new23g.webp` | `76407fe4b09d55baf81ee272b261c95965061c3e30b3ebf90375bdd3d335f00c` |
| `assets/portraits/new23b.webp` | `52856f43187b64032b395fd520e5e52d20992f3f904da83fbf1e9bb20acff586` |

## Required remaining gates

- Export to the approved runtime format/aspect without upscaling or altering identity. The raw 1122 × 1402 outputs are not exactly the same aspect ratio as a strict 4:5 target. Record the exported hashes and inspect the export; this review is bound to the raw PNG hashes above.
- Show each exported candidate in the full seven-stage family and in the actual desktop roster and dossier with recorded viewport, zoom, and rendered image dimensions. Confirm crop, face scale, readability, and contrast.
- Preserve all original bytes and stable identifiers. Keep candidates reversible and separate from the baseline until the remaining engineering and integration gates pass.
