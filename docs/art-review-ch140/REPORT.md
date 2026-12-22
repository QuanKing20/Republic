# Art review: #548 batches 1-3, studio2041-2043 (#575), pilot3001-3020

Reviewed 231 paintings (33 identities x 7). Pass 170, advisory 39, hold 21, reject 1. Artistic verdicts are my visual review at full size and in seven-age strips in true age order (a=18-24 ... g=75+). The owner decides. Technical results are separate (automated-qc.json): all 231 files decode as 640x800 WebP.

**Pilot3001-3020:** not reviewed. `chatgpt/portrait-pilot-20-1222` was at 47aacf05 (same as #575) with no pilot30xx files when checked. To review once they land.

**Duplicate faces:** none found visually; the HOG tripwire (max cross-identity 0.88, below the 0.93 line) is not approval.

Key: `.` pass, `A` advisory, `H` hold, `R` reject; letters a-g left to right.

| Identity | a-g | Findings | Exact fix |
|---|---|---|---|
| studio0015 | `HHA....` | a/b are a pale, ornate, teenage-looking girl (reads 16-19, drop earrings, updo) with a different face and hair from c-g (brunette adult). Style jump at b->c. Earlier d reject is resolved. | Regenerate a and b from the c face reference: same brow, nose, mouth, brunette hair; apparent age 20-30; same green-ochre backdrop. c: keep, but loosen the tight crop to match d. |
| studio0016 | `HA.....` | a reads 17-19 and b about 21 with rounder jaw than c-g (bearded adult). a/b do not read as the same man as c. | Regenerate a with the c jaw, brow and nose, age 20-24; b advisory: narrow the jaw slightly and keep the short flat-top hair of c. |
| studio0017 | `A......` | Unchanged since CH129 review. a reads about 30 for 18-24. | Optional: soften a's face to read 22-25. |
| studio0018 | `.......` | All seven regenerated and now on one warm backdrop. d about 48, e about 55, the white-background sketch defect on f is gone. Earlier f reject resolved. |  |
| studio0019 | `HHH.A..` | a-c: gray-brown, powdery afro and different face from d-g (black, tight curls); hair colour and style discontinuity c->d. e keeps a side-swept curl absent from d and f. | Regenerate a-c with black tight-curl hair like d, same face structure and hoop earrings, backdrop like d. e: remove the side sweep. |
| studio0020 | `...R...` | Unchanged. d is a small-figure, darker-palette outlier (CH129 reject stands). | Regenerate d at the same head scale and warm backdrop as c and e. |
| studio0021 | `HHH....` | a-c: gold wire glasses, updo, drop earrings, teenage-looking face; d-g: black-frame glasses and a black bob, different face. Identity discontinuity at c->d. | Regenerate a-c with the d face, black-frame glasses and bob (shorter, darker hair); apparent age 22-34. |
| studio0022 | `.AA....` | a fixed (goatee, no gray hair; earlier reject resolved). Beard shape changes from a to c. | Hold beard shape constant across a-c (full beard as in d). |
| studio0023 | `.......` | Consistent identity, hair and pearls; earlier d reject resolved. |  |
| studio0024 | `.AAH...` | b and c are near-identical and read about 22, too young for 35-44. d is a different man (straight hair, heavier brow) and was a CH129 reject; unchanged. | Regenerate c at 38-44 with first lines and slightly receding hair; regenerate d from the c face with the same wavy hair, then mustache and gray. |
| studio0025 | `A......` | a reads about 40-45 for 18-24. | Regenerate a at 20-24: smoother skin, no brow lines. |
| studio0026 | `.......` | Consistent. |  |
| studio0027 | `A......` | a reads about 26. | Optional. |
| studio0028 | `.......` | Consistent. (Already in runtime as the earlier accepted set.) |  |
| studio0029 | `AA.....` | a and b close in age (about 30). | Optional: make a younger. |
| studio0030 | `A......` | a reads about 28 for 18-24; goatee early. | Optional. |
| studio0031 | `A......` | a reads about 38 for 18-24. | Regenerate a at 20-24. |
| studio0032 | `A......` | a face fills 75% of the frame, tighter than b-g. | Re-crop a to match b. |
| studio0033 | `A..A...` | a reads about 33. d hair is shorter than c and e (age reversal in hairstyle). | Give d the same afro volume as c and e. |
| studio0034 | `AA.....` | a goatee, b clean-shaven, c-e full beard; a reads about 25. | Add the same beard to b; make a younger. |
| studio0035 | `HHH....` | a-c: plain curtain backdrop, pale doll-like style with saturated red lips and standing pose; d-g: dark painterly backdrop and a different face. | Regenerate a-c in the d-g backdrop and paint style, softer lips, d face structure and bob, age 22-40. |
| studio0036 | `AAA....` | Mustache style changes across a-c (full beard, then handlebar), d is trimmed. a reads about 22. | Keep the same beard cut a-c and trim as d. |
| studio0037 | `HHH....` | a-c read about 15-20 (a looks under 18), photographic style, reddish backdrop; d-g painted, different face. | Regenerate a-c in the d painted style, adult faces 20-35, backdrop like d. |
| studio0038 | `HHH....` | a-c read 16-19, glossy photographic style, abstract block backdrop; d-g bald adult on warm backdrop, different face. | Regenerate a-c in the d-g backdrop, with the d face, short hair and glasses, age 20-40. |
| studio0039 | `AAAH...` | a reads about 17. c has clipped shadows (automated lo 0.10). d is a small figure on a different backdrop and the face differs from c. | Regenerate d at the head scale of c and e, same backdrop; lift c shadows. |
| studio0040 | `...AAAA` | d-g are seated, smaller and wider than a-c. | Re-crop d-g to head and shoulders at a-c scale. |
| studio0041 | `AA.....` | a and b read 16-18. | Regenerate a and b at 20-26. |
| studio0042 | `A......` | a reads about 17. | Regenerate a at 20-24. |
| studio0043 | `A......` | a reads about 18-20. | Optional. |
| studio0044 | `AA.H...` | a and b near-identical; b beard shows white speckle artifacts. d is a small figure with a different face and shorter curly hair. | Regenerate d at the head scale of c and e with the c face; remove speckles in b beard. |
| studio2041 | `A.A....` | a/b step subtle; c reads about 33, close to b. Lighting and framing consistent. Byte-identical FAIL in the automated tool is expected: these files are already in the #575 runtime. |  |
| studio2042 | `.A.....` | b face wider than a and c. Lighting and framing consistent. Byte-identical FAIL in the automated tool is expected: these files are already in the #575 runtime. |  |
| studio2043 | `A......` | a reads about 27, close to b. Lighting and framing consistent. Byte-identical FAIL in the automated tool is expected: these files are already in the #575 runtime. |  |

Full per-stage SHA-256 and size are in `stage-verdicts.json`. Automated QC in `automated-qc.json`. Note: 'byte-identical to original' FAILs for studio0017, 0028 and 2041-2043 are expected (already in runtime).
