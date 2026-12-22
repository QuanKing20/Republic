# Independent contact screening: pages 021–040

Reviewer: `/root/portrait_visual_review`  
Review date: 2026-12-22  
Source: `1273a42582c2ce146fef4530e7f6c9be4e93ab25` (#574 baseline)  
Inventory SHA-256: `b165536c936d53c81f87ec287c711758885f5f1719cfaf1f5530ed8c15078dcc`

## Coverage and result

All **20 assigned contact pages** were actually opened and visually examined, covering **80 families and 560 displayed stages**, in manifest order 80–159. The explicit per-family chronology was preserved, including sequences such as `fagbcde`, `fabgcde`, `deafbcg` and `abcdfeg`. Alphabetical suffix order was not substituted for age order.

| Screening classification | Families | Meaning |
| --- | ---: | --- |
| No material issue seen | 24 | No conspicuous issue apparent at contact size; not full native or game acceptance. |
| Advisory | 53 | A specific framing, finish, lighting, apparent-age or art-direction concern is recorded. Many require native or game comparison before changes are justified. |
| Hold | 3 | Native adjacent-stage comparison supports an apparent facial-age/finish discontinuity requiring reconciliation before these stages receive artistic acceptance. |

The accompanying JSON contains one explicit record per family, all seven source hashes, chronology, exact contact-page hash and all native inspection filenames. All **560 baseline image hashes** were checked against the manifest. This is source qualification, not a visual quality metric.

**42 baseline native images** were visually inspected, covering selected targets and comparison anchors. Six staged replacements were inspected separately and are described in `independent-staged-review.md`; their bytes do not replace the baseline audit records. No new art edits, repository changes or overlapping assignments were made by this reviewer.

## Strongest new findings

| Family/stage | Age transition | Native evidence | Recommended disposition |
| --- | --- | --- | --- |
| `cast261g` | 45–54 g → 55–64 c | Native b/g/c comparison: g has stronger eye, brow, cheek and neck aging than the following smoother c. | Hold g artistic acceptance; create a reference-guided candidate reconciled with b/c, retaining face, identity and current mapping. |
| `cast263g` | 35–44 g → 45–54 b | Native a/g/b comparison: g has markedly more pronounced facial age cues than the smoother subsequent b. | Hold g artistic acceptance; use a/b as identity and finish anchors. |
| `cast267g` | 35–44 g → 45–54 b | Native a/g/b comparison: g has substantially stronger eye/cheek/neck aging; b returns to a smoother, fuller treatment. | Hold g artistic acceptance; preserve the curls and identifiable face while reconciling age/finish with a/b. |

All three g files are 268×336, while their adjacent original anchors are 640×800. Resolution alone is **not** the reason for the holds. The visible differences in facial-age cues and rendering treatment survive the contact comparison. No attempt was made to infer a person's exact age from a portrait, and no general rule that every wrinkle or gray hair must increase was used.

Several other inserted g stages show a related but milder finish mismatch, including `cast262`, `cast280`, `cast295`, `cast299`, `cast301`, `cast306` and `cast309`. Native comparison did not support giving these the same severe classification automatically. They remain individually described advisories.

Two native originals contain faint signature-like marks: `cast261b` in its lower-right corner and `cast309b` in the lower-right background. `cast267a`/`cast267b` show thin tan canvas-like edge strips. These are concrete visible features, but intentional painted signatures/borders have not been ruled out. Establish art direction/provenance before cleanup.

## False positives and boundaries

`studio2040g` retains the image-right cheek mole visible in its earlier anchors. The earlier missing-mole claim is unsupported by native inspection. Face/neck aging progresses from f to g, and dark hair underlayers are also present in f. Do not regenerate this image just to restore a mole that is already present or to make all hair uniformly white.

Native `studio2028d/e` and `studio2030d/e` show hairline/color and pose variation, but both later stages retain facial age cues. Their advisories do not establish an anatomy error or justify rejection on hair color alone.

The six already owned PR #576 corrections are favorable after separate native comparison, but the baseline originals retain genuine old-age cues too. The improvement is clearer and more consistent progression; it would overstate the evidence to label every original as anatomically defective. Existing ownership and historical acceptance gates remain unchanged.

This section has **zero final artistic acceptances and zero accepted gameplay transitions**. Small contact views can miss eye details, jewelry, stray text or crop problems. The baseline and candidate hashes make subsequent native and in-game checks reviewable without repeating the entire catalog sweep.

## Next implementation steps

1. Assign the three confirmed holds only after checking the live coordination ledger for ownership. Do not replace or rescale the source anchors.
2. Make candidate versions preserving the filename identity, save assignment keys and source assets. Compare each against both adjacent ages at equal display size.
3. Review the native candidate for anatomy, recognizable identity, eye direction, hairline, fabric, face occupancy and background seams. Judge a natural aging sequence rather than a monotonic gray-hair rule.
4. Display the selected candidate in the actual creator, small roster portrait and an opened dossier at desktop sizes. Record the source commit, asset hash, actual displayed dimensions and screenshot.
5. Keep unresolved advisories open until the relevant evidence exists. A load/decode check cannot close an artistic concern, and a static asset review cannot close a gameplay transition gate.

