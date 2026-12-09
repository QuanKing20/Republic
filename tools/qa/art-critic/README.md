# Independent art-critic and screening pilot (Lane 2)

This is a separate pilot. It does not modify `gallery.js`, `studio.js`, `review.js` or `preference.js`, and it does not
read or write Lane 1's feedback-learning files. It produces its own evidence under `qa-report/art-critic/`.

## What it does

Two decisions are kept apart on purpose.

1. **Functional hard gates** are objective and blocking: horizontal overflow, content clipped by a fixed box, a visible
   image that fails to decode, body contrast below 4.5:1, and a workspace with almost no readable content. A failure
   rejects the candidate before the owner sees it.
2. **Artistic criteria** are advisory: hierarchy, focal competition, block repetition, generic-dashboard structure,
   text density and component variety. Two failures reject; one asks for a revision; too little evidence abstains.
   Every finding names its measurement, the threshold it crossed and one concrete action.

A screen that is accepted has passed both lists. A screen that is revised or rejected never reaches the owner as-is.

## Files

- `rubric.js` - pure rubric. Hard gates and artistic criteria; no model calls.
- `dom-evidence.js` - Playwright capture of real screens at 1440x900, five controlled defects and their repairs.
- `dino_embed.py` - DINOv2-small and DINOv3-vits16 embeddings from the local Hugging Face cache. Similarity and
  near-duplicate checks only; DINO never sets a quality verdict.
- `qwen_vision.js` - sequential local Qwen3-VL (Ollama) comparisons in both orders and identical controls.
- `compare.js` - strict answer parsing, identity mapping and reversal summary.
- `calibrate.js` - benchmark JSON: split metrics, per-defect locations, repairs, Qwen and DINO summaries.
- `report.js` - the Markdown receipt.
- `tests/art-critic.test.js` - rubric, abstention and reversal logic (9 tests).

## Run

```bash
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/dom-evidence.js
<python with torch/transformers> tools/qa/art-critic/dino_embed.py
node tools/qa/art-critic/qwen_vision.js
node tools/qa/art-critic/calibrate.js
node tools/qa/art-critic/report.js
node --test tests/art-critic.test.js
```

Local models used: `facebook/dinov2-small`, `facebook/dinov3-vits16-pretrain-lvd1689m` (HF cache, CUDA),
`qwen3-vl:4b-instruct` (Ollama, sequential). No image or prompt leaves the machine.

## Measured result (2026-12-09)

- 27 captured cases: 6 clean screens, 10 controlled defects, 10 repaired versions, 1 no-evidence control.
- Defects accepted: **0/10** (false approval 0%). 4 rejected, 6 sent back for revision.
- Strong existing screens accepted: **6/6** (false rejection 0%), including Energy and Press captured after the
  thresholds were frozen.
- Repairs accepted: **10/10**. Mean artistic score rose from 0.78 to 1.00; generic went 0.40 to 1.00.
- Abstention control with no DOM evidence: **abstain**.
- Qwen: 12/12 answered, 5/6 pairs consistent when the order reversed; the focal pair flipped (one run chose the
  defective screen). Identical controls tied 2/2. DOM-only defects were tied or called clean, as expected for a
  vision model that cannot read the DOM.
- DINO: both models loaded; 82 within-screen near-duplicates at 0.995 (defects often leave the first viewport
  unchanged), 2 cross-screen near-duplicates. Mean cross-screen cosine 0.786. Advisory only.

Full numbers and per-defect criticism: `qa-report/art-critic/benchmark.md` (copy in `tools/qa/art-critic/evidence/`).

## Honest limits

- The "strong" label means an existing catalog screen, not an owner approval. There is no owner preference in this
  pilot and no AI answer is stored as an owner label.
- The defects are controlled mutations, not real rejected submissions. The benchmark is small.
- The generic heuristic was corrected after inspecting the Courts screen; Energy and Press are the only clean
  held-out screens. Do not claim generalisation to unseen families.
- Qwen3-VL 4B is advisory. It is not used in the hard gates and its flip is evidence that order matters.
- Nothing here merges or changes the staging Art Director. Reconciliation is a separate decision.
