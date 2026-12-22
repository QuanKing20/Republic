# Republic portrait refinement — December 22, 2026

## Outcome and scope

Ten confirmed intermediate-age portrait defects have been repaired and integrated into an isolated desktop candidate. All ten replacements pass independent native-image review and the inspected creator, Office, People-roster and player/NPC dossier views. The original paintings, identity keys, age mappings, allocation code, gameplay code and historical pins are preserved.

The audited baseline is PR #574 at `1273a42582c2ce146fef4530e7f6c9be4e93ab25`. This is an immutable source reference, not a statement that the entire historical build passed every unrelated gameplay/layout gate. The work is published through draft [PR #578](https://github.com/QuanKing20/Republic/pull/578). Production merging remains subject to the project's existing integration and acceptance gates.

The complete frozen catalog received a visual overview. Native inspection then focused on suspected defects and their neighbors. This report distinguishes that coverage from final artistic acceptance; it does not turn an overview, successful decode or green technical check into a claim that every painting is flawless.

**Final status, December 22, 2026:** the scoped portrait qualification passed on Windows and Ubuntu 24 in [hosted run 51069331327](https://github.com/QuanKing20/Republic/actions/runs/51069331327), testing implementation commit `9bd67b6a7ea712e3363f1790b247291a285ccb23`. The latest retained local evidence-tool suite passed **88/88 tests**, with no failures or skips. These results and the independent visual records approve the ten exact repaired stages within their inspected scope. The creation manifests retain their original statuses and hashes; this dated outcome does not rewrite them or grant whole-family, whole-game or production acceptance.

Both hosted artifact archives were downloaded and verified against GitHub's SHA-256 digests. Their actual test outputs also record **88 passed, zero failed, zero skipped** on each operating system. Each hosted browser run completed the same 180 age/reload cases, 90 cross-arm state checks, 60 dossier geometry cases and 80 NPC captures with zero page/HTTP errors. The [hosted run and job record](evidence/hosted/run-51069331327.json), [extracted receipt manifest](evidence/hosted/extracted-receipts.json), and retained Windows/Linux logs bind those results to the implementation commit. The hosted screenshots are technical evidence; independent artistic decisions remain bound to the explicitly reviewed local images.

## Measured coverage

| Evidence level | Actual coverage |
| --- | ---: |
| Frozen identities inventoried and contact-screened | 230 / 230 |
| Original age paintings in those contact screens | 1,610 / 1,610 |
| Chronological contact pages actually viewed | 58 / 58 |
| Distinct original files named in native partition/triage records | 106 |
| Newly repaired, independently native-reviewed stages | 10 |
| Additional concurrent families inspected natively | 4 families / 28 paintings |
| Previously staged correction proposals independently compared | 6 |
| Additional changed studio2040g payload independently compared | 1 |
| Blanket full-family approvals granted by this sprint | 0 |

The original contact screening recorded 90 families with no material issue apparent at that scale, 123 advisories and 17 holds. Native comparison downgraded seven of those holds to advisory/uncertain and confirmed ten material continuity defects. Those ten received replacements. The original contact reports remain bound to the original hashes; candidate verdicts are separate records. The resulting 130 advisory families are a follow-up queue, not 130 proven broken characters.

The catalog also contains mixed source dimensions. Before these repairs, 649 paintings were below 640 × 800. That is a screening signal, not an automatic failure: the actual displayed size and visible result determine whether resolution is a practical problem. All ten repaired originals were in the small-source group. Their replacements are native 1122 × 1402 paintings, exported without cropping or geometric resampling.

## What was repaired

| Stage | Intended band | Confirmed issue addressed |
| --- | --- | --- |
| new09g | 35–44 | Forehead, eye and lower-face aging overshot the following 45–54 portrait. |
| new23g | 35–44 | Premature facial weathering made the sequence become visibly younger at the next stage. |
| cast049g | 35–44 | Strong upper-face folds and mature lower-face treatment broke the relative progression. |
| cast175g | 35–44 | Combined eye, cheek, forehead and neck aging exceeded the fuller following stage. |
| cast047g | 35–44 | Upper-face creasing and leaner lower-face treatment diminished again in the next portrait. |
| cast095g | 35–44 | Narrowed eyes and a longer, thinner lower face drifted from the neighboring likeness. |
| cast195g | 35–44 | Neck and under-eye treatment was disproportionately mature relative to the next stage. |
| cast261g | 45–54 | The inserted stage looked more weathered than its 55–64 successor and used inconsistent framing. |
| cast263g | 35–44 | Facial and neck aging exceeded the following portrait's intended position in the sequence. |
| cast267g | 35–44 | Strong brow/cheek/neck treatment made the next stage appear younger. |

Each repaint uses the same identity's existing chronological neighbors. Nine use a/b references and the `fagbcde` sequence. **cast261 uses b/c references and `fabgcde`; its g is the fourth, 45–54 band.** Filename letters were never used as chronological sort keys.

Independent reviewers checked anatomy, individual likeness, relative age progression, painted style, lighting and framing. Native scores are 2, meaning acceptable in the inspected views. They are not perfection scores. The finer facial finish in some replacements was checked at actual game sizes. A tiny lower-cheek mark in cast047 remains a minor recorded detail whose presence is not established in the low-detail anchors.

The before/after gallery contains all ten complete seven-stage sequences. Its 140 image references are checked: ten archived originals, ten candidates and 120 unchanged sibling references. The generator correctly handles several repairs within the same family, so a later Before row cannot silently display another already-replaced stage.

## Actual-game verification

The initial expanded Chromium run completed:

| Check | Result |
| --- | ---: |
| Age-boundary and save/reload cases | 180 |
| Exact before/after state comparisons | 90 |
| Dossier geometry cases | 60 |
| Baseline-produced save fixtures imported into the candidate | 10 |
| Hashed screenshots | 140 |
| Page or HTTP errors | 0 |

The tested desktop conditions include 1280 × 900 and 1920 × 1080 at normal scale, plus 1440 × 1000 at 125% game scale and 120% text scale. Fixtures compare portrait IDs, current and legacy assignment maps, random-generator state, age and birth year. They demonstrate compatibility for those exact saves and boundaries, not universal certification of every historical user save.

An independent reviewer caught a problem that those numeric checks missed: the last creator screenshot had an empty unchanged 75+ tile even though decoding, source hashes and geometry had passed. The exact failed PNG, receipt and original runner were preserved. Targeted reproduction again produced empty timeline tiles before the compositor finished painting.

The capture harness now examines the pixels in each expected portrait rectangle. Flat or hidden regions fail readiness; failed attempts are saved; normal frames are allowed to complete within a bounded deadline. Persistent failure still fails the run. The harness does not change the visible CSS, image source or game artwork. A captured image being nonblank still does not establish artistic quality.

All 20 creator states were recaptured with this gate. All 140 timeline portrait rectangles passed, with one rejected intermediate attempt retained. The earlier blank capture is a negative control, and the complete capture is a positive control. Independent review of the corrected creators and original Office/dossier evidence approves the ten changed payloads within those inspected views. The formal record contains 39 exact screenshot references.

### Completed NPC roster and dossier review

The focused probe exercised the actual unfiltered CH80 People roster and opened each target NPC's pinned dossier by clicking its real row. It captured **80 before/after screenshots**, all individually visually reviewed: 40 at 1280 × 900 with 100% game/text scale, and 40 independently reviewed at 1440 × 1000 with 125% game and 120% text scale. All ten replacements remained readable, correctly paired and fully framed; no new target clipping, stretching, blank portrait or material style regression was observed. The run passed **80 geometry checks and 42 assignment/RNG/state checks**, with **zero page/HTTP errors and zero rejected paint attempts**.

One deterministic baseline world naturally allocated all ten target portrait identities. Five NPCs already displayed the required age stage; five used disclosed disposable fixtures through the game's existing `bornAt()` function. A recursive save comparison proves **exactly five `birthYear` changes and no other decoded changes**. Both isolated arms imported identical fixture bytes. All 747 effective NPC portrait assignments, portrait maps and RNG state remained unchanged; there were no portrait reassignments or production-save edits. The adjusted stages are fixture coverage, not claims of natural allocation at those ages.

The [roster evidence summary](evidence/roster-probe/README.md), [machine receipt](evidence/roster-probe/roster-probe-receipt.json), [standard visual review](evidence/roster-probe/visual-review-1280.json), [enlarged visual review](evidence/roster-probe/visual-review-1440.json) and [exact fixture diff](evidence/roster-probe/fixture-delta.json) preserve the scope and source/screenshot hashes. Machine capture status remains separate from the reviewers' artistic decisions. The enlarged review also records a pre-existing sticky-header/HUD overlap, described below; no UI correction is claimed.

## Preservation and prevention

The candidate retains all **1,807 inventoried paths and all 1,813 complete runtime file paths**. Exactly ten portrait payloads change. All **1,797 other inventoried payloads** remain byte-identical. The current inventory and its launcher pin change together; every other launcher byte and historical pin is preserved.

Every original is archived byte-for-byte. Each candidate has a native PNG, encoded WebP, dimensions, byte count, source references and SHA-256 records. Runtime portrait payload grows by **810,246 bytes** for the ten replacements. No file is represented as a new high-resolution original by enlarging the old small artwork.

Two kinds of preventive tooling are now enforced:

1. The review validator separates contact, native and actual-game evidence. Missing evidence, stale file hashes, wrong stage order and hard holds cannot be overridden by averages or optimistic family labels.
2. The identity preflight rejects reused or removed character keys, changed identity metadata, changed chronology and unapproved artwork edits. An exact art-repair allowlist cannot authorize changing a person's identity metadata. Uniquely named new families remain permitted.

The final local evidence-tool regression suite passed **88/88 tests**, including the additional upper-bound identity regression; see the [retained test output](evidence/roster-probe/final-tool-tests.txt). The older 87-test checkpoint remains unchanged as historical evidence. Hosted qualification is pinned to the implementation commit and run identified above; its success does not relax unrelated acceptance gates.

## Concurrent work and remaining weaknesses

The independent delta review inspected all seven native paintings in studio2043 at #575 `7fffdac716efc0faa5a7b58267c7977616a71409`, studio2044 at #579 `9dff2f78dbb4e83be2b89d42312294f400bee0b2`, and studio2142 at #576 `87a5a69266dfdd18cabf447fb70db963378d2e43`. No new conspicuous anatomy or identity blocker was found in those three families. Mild studio2044 d/e finish variation and studio2142 early-age/framing continuity remain advisory. Those 21 paintings have separate pins and do not silently enlarge the frozen denominator. A subsequent exact-head review inspected all seven studio4101 originals at #582 `39ba0da30a26cf18e365663e73168a0de055b36a`, bringing the separately pinned new-family coverage to 28 paintings across four families. The 392 × 490 studio4101 files preserve a coherent likeness and age sequence in native review; tight crown headroom and large-display clarity still need actual-game review. See the [studio4101 delta report](evidence/delta-native-review-studio4101.md).

The six previously staged corrections for studio2035g, studio2036g, studio2037e/g, studio2038g and studio2039g received favorable independent native comparisons. Their integration is owned by #576; this lane did not duplicate activation or claim to have painted them.

### Newer branch integration is explicitly held

The [exact-head #582 comparison](evidence/integration-pr582-39ba0da-review.md) identifies a semantic conflict that a clean Git merge would miss. #582 already contains the exact new09g and new23g repair bytes. It retains the original paintings for the other eight repaired stages. For **cast047, cast049, cast095, cast175, cast195, cast263 and cast267**, it changes the sequence from `fagbcde` to `fabgcde`, moving g from the reviewed 35–44 position to 45–54. Combining the new g paintings with that changed order would invalidate the existing age-specific approval. Cast261g retains its compatible 45–54 position.

The integration owner must preserve the reviewed order for those seven when adopting the replacements, or obtain a new explicitly pinned native/game review for an alternative. The other 56 existing-family chronology revisions in #582 also require their own review. Its general compact crop affects all ten paintings at requested sizes of 56 pixels or less, so the combined presentation needs fresh actual-game evidence. Do not overwrite #582's newer inventory with this branch's frozen-base inventory, and do not weaken the identity guard to make the conflict pass.

The established studio2041 metadata, chronology and all seven hashes are preserved in this exact #582 head. The conflicting variant on #576 remains a source-branch issue; it is not a defect imported by #582. Coordination details are recorded in [ledger #65 comment 7953095888](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7953095888).

The following work remains explicit:

| Finding | Next implementation or review step |
| --- | --- |
| Seven overlapping chronology revisions in #582 | Reconcile the exact age order before combining the seven repaired g stages; recapture compact views affected by the new crop. See the pinned comparison above. |
| Enlarged People sticky-header overlap | At 125% game / 120% text, scrolled roster column labels partly sit beneath the fixed HUD in both baseline and candidate. Align the sticky offset with the actual HUD height in a separate UI change, then recheck the same scrolled states at both tested scales. Target portraits remain correctly framed. |
| **studio2041 key collision** | Preserve the established identity and both source variants. Coordinate a newly reserved ID for the conflicting character and any source-specific save migration, then run identity, save, allocation and browser gates. Never overwrite the established key during a wholesale import. |
| cast185e smaller painted head | The change remains visible in real Office/dossier views but is readable. Review intended framing before a narrowly scoped crop/repaint; it is not an established anatomy or CSS defect. |
| Signature-like marks in cast261b/cast309b | Source-path history leads to a byte-exact V12 snapshot import, which does not establish whether the marks were intentional. Resolve original-art provenance before removal. |
| Canvas-like edge strips and finer/coarser painting treatments | Compare the exact native sources and their real rendered footprints, prioritizing visible discontinuities. Avoid blanket smoothing or upscaling. |
| 130 advisory families | Continue targeted native and actual-game comparisons using the file-specific observations in the screening register. Repair confirmed defects; retain natural differences that are not defects. |
| Complete family acceptance | Finish native/category evidence for all seven stages and required actual-game views before granting a full-family verdict. Ten successful replacement stages do not certify the entire catalog. |

The studio2041 collision is directly visible: the frozen source's light-haired character with glasses and #576's dark-haired character without glasses share the same key but have different faces and metadata. Both are retained unchanged. The preflight regression prevents this exact class of import from passing after merely refreshing inventory hashes.

The earlier studio2040g “missing mole” claim was also corrected. The original image retains the image-right cheek mole, and native f/g comparison supports facial and neck aging. This correction preserves the historical report while preventing an unnecessary repaint based on a false observation.

A separate [changed-source review of #582 studio2040g](evidence/delta-native-review-studio2040g-pr582.md) verifies its different replacement hash against the unchanged b/f references and frozen g. Both versions visibly retain the mole. The replacement has brighter hair, more pronounced aging and a head scale closer to f, with no obvious native anatomy or likeness blocker. This is acceptance of the inspected native payload, not agreement with the false original diagnosis or approval of its new compact rendering.

## Research applied to the workflow

The rubric is a project-specific synthesis, not a claimed universal aesthetic standard. Identity-preserving aging research treats age transformation as continuous and nonlinear while separating pose and hairstyle. That supports evaluating the whole face and sequence rather than requiring hair to become steadily whiter in every frame. See [SAM, SIGGRAPH 2021](https://yuval-alaluf.github.io/SAM/).

Blind restoration has an explicit quality/fidelity tradeoff and can damage boundaries or invent details. That is why these repairs use the same character's accepted neighbors and independent comparison instead of applying a face enhancer across the collection. See the [CodeFormer official implementation](https://github.com/sczhou/CodeFormer).

Perceptual similarity is useful for finding outliers but is not an anatomy or art-acceptance score. See [LPIPS, CVPR 2018](https://richzhang.github.io/PerceptualSimilarity/). NIST likewise distinguishes specific image-defect analysis from aesthetic judgment; its passport rules are not imported into painted game art. See [NIST's explanation](https://www.nist.gov/news-events/news/2023/09/whats-wrong-picture-nist-face-analysis-program-helps-find-answers).

The complete rubric, exact source/candidate manifests, screening registers, native findings, preserved failures, gameplay receipts and reproduction commands accompany this report. No additional spending or production merge was authorized by these technical or artistic results.
