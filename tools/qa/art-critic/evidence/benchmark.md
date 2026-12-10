# Independent art-critic benchmark

Generated 2026-12-10T14:17:36.788Z from 27 captured cases at 1440x900.
Hard gates are objective and blocking. Artistic criteria are advisory. AI opinions are never owner labels.

## Screening

| set | n | accept | revise | reject | abstain | false approval | false rejection | functional fail | artistic fail |
|---|---|---|---|---|---|---|---|---|---|
| defects | 10 | 0 | 6 | 4 | 0 | 0% | - | 2 | 8 |
| strong | 6 | 6 | 0 | 0 | 0 | - | 0% | 0 | 0 |
| repairs | 10 | 10 | 0 | 0 | 0 | - | - | 0 | 0 |

| split | defects flagged | strong accepted | repairs accepted |
|---|---|---|---|
| calibration | 5/5 | 2/2 | 5/5 |
| heldout | 5/5 | 2/2 | 5/5 |
| extra | - | 2/2 | 0/0 |

The abstention control (no DOM evidence) returned **abstain**: Missing mandatory functional evidence: overflow, clip, images, contrast, content, actions, reach. No confirmed defect was measured.

## Failure locations and repairs

| defect | criterion that fired | defect decision | repair accepted | score before -> after |
|---|---|---|---|---|
| clip | clip | flagged | 2/2 | 1 -> 1 |
| repeat | repetition | flagged | 2/2 | 0.833 -> 1 |
| focal | focal | flagged | 2/2 | 0.833 -> 1 |
| flat | hierarchy | flagged | 2/2 | 0.833 -> 1 |
| generic | generic, density, variety | flagged | 2/2 | 0.4 -> 1 |

## Developer-facing criticism (two samples)

### justice-generic - reject

- **generic** (subjective, fail): The layout reads as a generic dashboard: equal cards in a grid, little narrative text. Action: Replace the card grid's top row with the screen's own record: a lede, a named actor and one dominant decision surface.
- **density** (subjective, fail): The screen is mostly empty (0.23 chars / 1000px2). Action: Give the record more substance; an empty shell cannot lead.
- **variety** (subjective, fail): Only 2 component types: the screen is one repeated shape. Action: Introduce one contrasting component (a timeline, a roster, a ruling) that the screen's own content needs.

### justice-focal - revise

- **focal** (subjective, fail): 4 blocks compete at the same scale and weight. Action: Keep one primary block; demote the others to a quiet surface, smaller heading or muted accent.

## Local Qwen3-VL comparison

- Model: qwen3-vl:4b-instruct; 12 calls in both orders; mean 1921 ms per call.
- Answered 12, abstained 0. Consistent pairs 5, inconsistent 1.
- Visible pairs: 1/2 correct (1 flipped when the order reversed).
- DOM-only pairs (clip, repetition): 2/2 tied or chose the clean screen. Clip and repetition below the fold are DOM facts; a vision model that calls them ties confirms it cannot see them.
- Identical controls tied: 2/2.
- Runs that chose a defective image: 1. First-position answers: 17% of answered runs.

## DINOv2/v3

- Models: dinov2, dinov3; load errors: none.
- Variant pairs at or above 0.995 cosine: 82 (a defect often leaves the first viewport unchanged).
- Cross-screen pairs at or above 0.995: 2; mean cross-screen cosine 0.786.
- DINO measures visual similarity and structure only. It never sets a quality verdict or a screen's score.

## Limits

- Strong screens are existing catalog designs, not owner-labelled approvals; defects are controlled mutations, not real rejections.
- The benchmark is small (6 screens, 10 defects) and synthetic; it cannot certify the critic on unseen families.
- Qwen3-VL is a local 4B model; its opinion is advisory and excluded from the hard gates.
- DINO is used for similarity and near-duplicate checks only, never for beauty or a pass/fail verdict.
- The calibration/heldout split reports families, but the generic heuristic was corrected after inspecting the Courts screen. Energy and News (the rail's Press tab) were captured after thresholds were frozen. The News generic/variety failure was an evidence-capture error: bare <article> columns were counted as dashboard cards. The layout fingerprint now counts newspaper semantics; no threshold moved. The Courts repair hierarchy failure was a scroll-position capture error, fixed by resetting the page before every sample.

## Reproduce

1. `node tools/qa/art-critic/dom-evidence.js` (Playwright).
2. `python tools/qa/art-critic/dino_embed.py` (local interpreter with torch and transformers).
3. `node tools/qa/art-critic/qwen_vision.js` (Ollama qwen3-vl:4b-instruct, sequential).
4. `node tools/qa/art-critic/calibrate.js` then `node tools/qa/art-critic/report.js`.
5. `node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js`.
