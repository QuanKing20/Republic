# CH137: combined development and portrait review

Exact parent #557 eb87101fe8378ad2ac3a52d52608ccbb7032c7ce. Runtime adds three complete seven-age portrait identities (226 -> 229; 1582 -> 1603 paths). Studio2041 is a new original blond, light-skin, clean-shaven male with glasses, generated natively in three pairs and one single; no resampling/upscale. The family has stable composition, distinctive glasses and tie. Implementer notes: 20/30 and 40/50 progression is intentionally subtle, oldest hair/body position slightly changes. Independent artistic approval pending.

Reviewed Freebuff #548 exact commit 8881b2b422ac5c954bcfdc38bbce61033d179817, group sheets 1–8, every one of 210 paintings in 30 families. Accepted two complete families for draft runtime after independent inspection of their actual 14 native files, Git blob verification and ages. 0017 consistent glasses/hair/mauve suit and chronological age; 0028 consistent clean-shaven dark side part, olive jacket, increasing silver/age lines. Advisory: painterly stylization is stronger than studio2041, and late stage pose/eyewear changes; no critical collage, edge, accessory or identity defect. All other 28 staged families remain OUTSIDE runtime until corrected/reviewed, not deleted.

## Per-family review notes (subjective ages; conservative holds)
- 0015: a/b juvenile, big c styling and maturity jump. Anchor adult 22, 28 and 38 to same teal formal portrait.
- 0016: a/b excessively youthful and clean-shaven, c/d abrupt facial hair and face shape. Rebuild mature young adult anchors.
- 0017: candidate pass, advisory above.
- 0018: c/d relative age/lighting inversion, regenerate d consistent with c and e.
- 0019: a/b/c age too similar; c/d face and styling shift; preserve afro and warm formal look.
- 0020: d severe wider framing than c/e, align shoulder/head size; otherwise strong.
- 0021: a/b/c age plateau and dramatic hairstyle/face change at d; mature c.
- 0022: b/c age plateau and beard/face abrupt change c/d, g beard drops; align features.
- 0023: a/b look prematurely mature; younger eyes/skin, age gradually, g larger crop.
- 0024: a/b/c read teen/young adult, no beard, d drastic body/face change; rebuild young adult with facial-hair consistency.
- 0025: a/b/c all middle-aged; create real 22/28/38 anchors.
- 0026: g reverses silver hair and face shape; build elderly g from f, soften c marks.
- 0027: a-c age plateau, f wide crop; align g pose and age stages.
- 0028: candidate pass, advisory above.
- 0029: a/b/c overly mature, inconsistent formal clothes, g changes setting.
- 0030: a/b/c mature early and shifting face size; younger anchors.
- 0031: a/b/c all read mature; g zoomed out.
- 0032: c-d age and face-shape reversal; b/c/d glasses consistent, progressively age forehead/eyes.
- 0033: a/b/c too mature and d/f framing too wide; anchor younger.
- 0034: b/c prematurely grey and old, d looks younger; f/g clean shaven inconsistent with metadata.
- 0035: a/b/c all young, different style/background from d; create c with visible maturation.
- 0036: a/b/c age plateau, curled moustache changes at d; align framing and beard.
- 0037: a/b/c all youthful, abrupt face/age jump at d; mature b/c and match jacket.
- 0038: a/b/c youth plateau, d pose and framing shift; mature c, preserve facial structure.
- 0039: a/b/c age plateau, d radically wider and style changes; consistent clothing/position.
- 0040: a/b/c age plateau, d/e waist-up vs head-and-shoulders; mature c and crop consistently.
- 0041: a/b/c strongly stylized and similar age, d identity/style jump, g much wider.
- 0042: a/b read teens, c too youthful, f distinctly zoomed out; mature anchors and align f.
- 0043: a/b/c age plateau, c/d style jump; mature c relative to b/d.
- 0044: a/b/c face styles and haircut inconsistent, d zoomed out, e/f/g framing changes; repair c/d.

Gameplay: ten independent #558/#560–568 fixes combined. All previous and ten new focused suites pass locally; added display-only apportionment and source-accurate sample margin labels. The historical sample is not rewritten. CH131 CSS is included exactly from #559, with independent before/after verifier. Full native Windows and Linux runs, regression checks and artistic sign-off remain required; no production merge.
