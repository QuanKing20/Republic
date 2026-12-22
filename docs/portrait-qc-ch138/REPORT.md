# CH138 independent portrait acceptance

Base #570 `4b204ed1`. No artwork activated, no production merge. Technical verdicts (decode, size, hashes, byte-exactness, gates) are separate from artistic verdicts (identity, age, lighting, framing), which are my visual review; the owner decides.

## Technical results
- All 26 restored c102 portraits in #570 are byte-exact against the original SHA-256 recorded in #545/#546: **26/26**. The 32 retained replacements are intact: **32/32**. Same 26/26 in #556.
- The six proposals (#551 x2, #553 x3, #554 x1) are staged only: 1120x1400 WebP, 4:5, none present in the #570 runtime inventory (1778 entries) and none activated.
- studio2040 (#556) is already in #570 runtime (780x975 for a-f, 1120x1400 for g). The checker's 'byte-identical to original' failure for it is expected, because there is no earlier original; all other automated checks pass.
- `verify-ch137-combined.cjs` on #570: exit 0 (27 gameplay suites, inventory, dimensions). Historical gates untouched.

## Artistic verdicts per stage (identity / age / lighting / framing)
| Stage | Size | sha256 | Identity | Age | Lighting | Framing | Overall |
|---|---|---|---|---|---|---|---|
| studio2038g (75+, #551) | 1120x1400 | `c3ac7dc52bc1` | pass | pass (reads ~80, older than f) | pass | pass-advisory (face 0.54 of frame vs 0.51 at f) | **accept** |
| studio2039g (75+, #551) | 1120x1400 | `114890f563fc` | pass | pass (reads ~80) | pass | pass | **accept** |
| studio2035g (75+, #553) | 1120x1400 | `e8fe338400b2` | pass | pass (reads ~80) | pass (luma 58 vs 57) | pass | **accept** |
| studio2036g (75+, #553) | 1120x1400 | `b76f134fb659` | pass | pass (reads ~78) | pass | pass | **accept** |
| studio2037e (55-64, #553) | 1120x1400 | `c972804f639f` | pass | pass-advisory (reads ~56; step from d is subtle, still auburn-heavy) | pass | pass | **accept** |
| studio2037g (75+, #554) | 1120x1400 | `916e46fdcd30` | pass | pass (reads ~83) | pass-advisory (luma 66 vs 61 at f, from white hair; backdrop matches) | pass | **accept** |
| studio2040a (18-24, #556) | 780x975 | `d74b80b22268` | pass | pass (reads ~26) | pass | pass | **pass** |
| studio2040b (25-34, #556) | 780x975 | `cac274afde8f` | pass | pass-advisory (reads ~29, close to a) | pass | pass | **pass** |
| studio2040c (35-44, #556) | 780x975 | `f0cdb1dc6db3` | pass | pass (~38) | pass | pass | **pass** |
| studio2040d (45-54, #556) | 780x975 | `f73ac307af8f` | pass | pass (~48) | pass | pass | **pass** |
| studio2040e (55-64, #556) | 780x975 | `1e7ec9de14e1` | pass | pass (~57) | pass | pass | **pass-advisory** |
| studio2040f (65-74, #556) | 780x975 | `964bd8af95a4` | pass | pass (~68) | pass | pass | **pass-advisory** |
| studio2040g (75+, #556) | 1120x1400 | `df9d65892519` | pass-advisory (cheek mole missing) | pass (reads ~78) | pass | pass-advisory (1120x1400 vs 780x975; head 0.47 of frame vs 0.50) | **hold** |

## Outcome
- **Accept for activation (technically verified, artistic approval is the owner's):** studio2035g, 2036g, 2037e, 2037g, 2038g, 2039g. Full seven-age before/after ladders: `sheets/ba_a.jpg`, `sheets/ba_b.jpg`; oldest-stage pairs: `sheets/g_pairs.jpg`.
- **studio2040 a-f: accept; g: hold** (see ladder `sheets/s2040.jpg`, faces `sheets/s2040_faces.jpg`).

## Correction instructions
- **studio2040g:** repaint at 780x975 to match a-f scale (or crop the 1120x1400 so the head is 0.50 of frame width). Hair must be whiter and at least as light as f (white or silver, same length and part as f). Restore the small mole on the right cheek (same position as in a-f). Keep the lighting and olive backdrop unchanged.
- **studio2040f (advisory):** reduce hair volume and length to the same bob as e; keep the silver color.
- **studio2040e (advisory):** even out the gray so both sides show gray, or keep the asymmetry only if it is mirrored in f.
- **studio2037g (advisory):** lower the overall brightness slightly (luma 66 to about 61) so the white hair does not lift the whole frame.

Technical note: only restoration or acceptance was done; no art was regenerated.
