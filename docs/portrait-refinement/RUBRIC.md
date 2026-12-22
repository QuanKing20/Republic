# Portrait refinement and acceptance rubric

This policy covers Republic's painted portraits across all seven age stages and their desktop game rendering. It is a project-specific synthesis of the primary sources below, not a published aesthetic standard. An asset existing, decoding, or passing CI does not establish artistic quality.

## Review coverage and evidence

Maintain one record per identity and stage, plus a verdict for the complete seven-stage family. Derive the denominator from the inventory at a pinned repository commit; never count a materialized or automatically checked file as visually reviewed.

Record these three review statuses independently:

| Review | Purpose | Evidence required |
| --- | --- | --- |
| Contact screening | Find conspicuous defects and compare all seven stages, adjacent pairs, and the identity anchor | Contact-sheet filename, family/stage location, reviewer, date, and observed concerns |
| Native detail | Examine the source pixels and any repaired region | Native image or detail-crop reference; findings for anatomy, boundaries, texture, and identity |
| Actual game | Verify the real roster and dossier presentations | Screenshot reference, route/view, viewport, browser zoom, display scale/device pixel ratio, rendered image dimensions, and runtime asset path |

Each status is `unreviewed`, `held`, `rejected`, or `accepted`. Passing contact screening does not imply that native detail or gameplay was reviewed. Final acceptance requires all three reviews, all rubric categories, and the technical gates below to pass.

Bind evidence to the repository commit, asset path, identity/stage, source dimensions, original SHA-256, candidate SHA-256, reviewer, and decision. An image edit invalidates its earlier approval. A mapping or rendering change invalidates the affected actual-game approval even when the image bytes are unchanged. Evidence must identify which bytes and runtime presentation were viewed.

Report separate counts for inventoried, contact-screened, native-reviewed, game-reviewed, accepted, held, rejected, and repaired-and-rechecked assets. Report fully accepted families separately. Do not combine these into a single completion percentage.

## Scoring and hard gates

Use the same scale independently in every category:

| Score | Meaning |
| --- | --- |
| `U` | Unreviewed; no visual judgment recorded |
| `0` | Reject; a confirmed material defect is present |
| `1` | Hold; a potentially material concern or required evidence remains unresolved |
| `2` | Accept; meets the approved reference standard in the required views; nonblocking notes may remain |
| `3` | Strong; demonstrably polished beyond the acceptance baseline, with reasons recorded |

**Every category must score at least 2. No average, weighted total, or automated score can override a 0, 1, or U.** The family verdict is held until every required stage passes and the complete progression is reviewed.

| Category | Required checks | Reject/hold examples |
| --- | --- | --- |
| Anatomy and finish | Eyes, eyelids, pupils, nose, mouth, visible teeth, ears, glasses, hair boundaries, neck, and clothing intersections | Fused or duplicated structures; accidentally warped lenses; generation debris; abrupt seams; smeared facial detail |
| Identity fidelity | Compare each stage with the accepted identity anchor and adjacent stages; inspect facial geometry and intended recurring distinctive features | Reads as a different character; unexplained loss or movement of a defining mark; repair changes the intended eyes, nose, or jaw |
| Age continuity | Examine the complete ordered strip and adjacent pairs; judge the combined appearance against the intended stage progression | Apparent reversal, unexplained large jump, or indistinguishable stages where progression is intended |
| Art direction and lighting | Painterly treatment, detail level, color behavior, focal emphasis, and coherence with accepted references | Inconsistent rendering style; clipped highlights; important features lost in shadow; distracting background or texture |
| Framing and game readability | Native detail, actual roster and dossier views, and transitions between stages | Unexplained head-scale jump; unintended crop; stretched proportions; loss of recognizable character at the real display size |

Natural asymmetry is not automatically a defect. Hairstyle, facial hair, accessories, and hair-color changes are not automatic failures; evaluate them against the character's intended continuity. Do not normalize all faces toward identical proportions or appearance. Do not claim to infer exact chronological ages reliably from artwork or an age-estimation model.

Technical gates remain separate: correct identity/stage binding, successful decoding, required native dimensions/aspect, no unexpected border or transparency defects, preserved asset compatibility, and verified runtime loading. Preserve original assets, stable identifiers, saves, historical pins, and existing integration gates. A portrait review alone does not authorize production activation or merging.

## Repair workflow

1. **Pin the baseline.** Record original bytes and the accepted identity/stage references. Confirm ownership before changing assets assigned to another developer.
2. **Describe the observed defect.** Identify the region, severity, affected views, and a concrete acceptance condition before editing. Separate observation from suspicion.
3. **Repair the smallest justified region.** Use accepted images of the same identity as references. Retain valid anatomy, distinctive features, painterly texture, and framing. Do not substitute a different identity or indiscriminately smooth, regenerate, or upscale the collection.
4. **Compare like with like.** Present original and candidate at identical size and crop, then inspect the candidate with both neighboring stages and the full family. Check for regressions outside the repaired region.
5. **Verify actual desktop rendering.** Check the real roster and dossier at recorded display settings, including the actual crop and frame. A native-size preview cannot verify CSS or runtime asset selection.
6. **Review independently.** Record category scores, all three review statuses, evidence references, and the new hash. Keep candidates staged when any material concern or required evidence remains unresolved.
7. **Publish measurable results.** Report which defects were corrected and independently rechecked, which assets remain held, and exact next repairs. Never relabel technical success as visual acceptance.

## Automated checks: useful triage, limited authority

Automate inventory completeness, decode errors, dimensions/aspect, duplicate detection, and comparisons that flag exposure, crop, or perceptual-change outliers. Tune any numerical alerts against approved project examples. A flag requests inspection; it is not proof of a defect, and absence of a flag is not proof of artistic correctness.

LPIPS measures perceptual similarity, not anatomical correctness or aesthetic quality. A small distance can preserve a defect; a large distance can result from legitimate aging or framing changes [3]. Face-restoration models can invent plausible details rather than recover the intended character: CodeFormer explicitly separates quality from fidelity, reports remaining identity inconsistencies, and warns about hair-boundary damage during face/background fusion [2]. Restoration outputs therefore require the same independent acceptance gates as other edits.

## Research basis and limits

1. **Identity-preserving age progression:** Alaluf, Patashnik, and Cohen-Or, *Only a Matter of Style: Age Transformation Using a Style-Based Regression Model*, SIGGRAPH 2021 / ACM Transactions on Graphics. Aging is modeled as continuous, nonlinear change while retaining identity and separating attributes such as pose and hairstyle. This is photographic research, not a validator for painted game art. [Official project](https://yuval-alaluf.github.io/SAM/).
2. **Restoration fidelity:** Zhou et al., *Towards Robust Blind Face Restoration with Codebook Lookup Transformer*, NeurIPS 2022. The paper explains ambiguous reconstruction, the quality/fidelity tradeoff, and remaining accessory/side-face limitations. The official implementation documents possible hair-boundary damage. [Paper](https://proceedings.neurips.cc/paper_files/paper/2022/file/c573258c38d0a3919d8c1364053c45df-Paper-Conference.pdf); [official implementation](https://github.com/sczhou/CodeFormer).
3. **Perceptual difference:** Zhang et al., *The Unreasonable Effectiveness of Deep Features as a Perceptual Metric*, CVPR 2018. LPIPS is grounded in human perceptual-similarity judgments. Using it to prioritize changes is appropriate; treating it as an art-acceptance score is not established by the paper. [Official project](https://richzhang.github.io/PerceptualSimilarity/).
4. **Defect detection versus aesthetics:** NIST, *Face Analysis Technology Evaluation Part 11: Face Image Quality Vector Assessment: Specific Image Defect Detection*, 2023. NIST distinguishes evaluating defect analysis from judging whether a picture is aesthetically good. Its photographic/passport requirements must not be imposed on expressive game art. [Report record](https://www.nist.gov/publications/face-analysis-technology-evaluation-fate-part-11-face-image-quality-vector-assessment); [NIST explanation](https://www.nist.gov/news-events/news/2023/09/whats-wrong-picture-nist-face-analysis-program-helps-find-answers).
5. **Pixel-level inspection:** Adobe, *Zoom images in Photoshop*. Native 100% viewing supports pixel-level inspection; changing magnification does not change image dimensions. Our additional actual-game gate evaluates the final rendered result. No Adobe purchase is required to apply this principle. [Official documentation](https://helpx.adobe.com/photoshop/desktop/get-started/learn-the-basics/zoom-images.html).
