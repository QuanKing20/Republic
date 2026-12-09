# Independent art-critic and screening pilot (Lane 2)

This is a separate pilot. It does not modify `gallery.js`, `studio.js`, `review.js` or `preference.js`, and it does not
read or write Lane 1's feedback-learning files. It produces its own evidence under `qa-report/art-critic/`.

## What it does

Two decisions are kept apart on purpose.

1. **Functional hard gates** are objective and blocking: horizontal overflow, content clipped by a fixed box, a visible
   image that fails to decode, body contrast below 4.5:1, a workspace with almost no readable content, every decision
   exposing all of its options, and every control reachable. A failure rejects the candidate before the owner sees it.
2. **Artistic criteria** are advisory: hierarchy, focal competition, block repetition, generic-dashboard structure,
   text density, component variety, surface material, column balance, duplicated art and a declared reading-size
   floor. Two failures reject; one asks for a revision; too little evidence abstains. Every finding names its
   measurement, the threshold it crossed and one concrete action.

Each finding has one status: `pass`, `fail`, `abstain` (evidence missing), `invalid` (malformed evidence), or
`not-applicable` (the workspace has none of that gate's subject, declared explicitly). Acceptance needs every
**applicable** hard gate measured and passing. A missing or invalid hard gate blocks acceptance, but a confirmed
hard or artistic failure is still reported and keeps its priority. There is no synthetic N/A to protect a headline
result; the negative tests cover missing actions, missing reach, both missing, zero, invalid and malformed rows,
and an explicitly non-decision workspace.

`screening` and `acceptance` are separate. `screen()` gives an early `fail` / `review` / `clear` opinion and never
approves a design. `evaluate()` returns a decision (`accept` / `revise` / `reject` / `abstain`) plus
`acceptance.status` (`eligible` / `rejected` / `blocked`) with the missing, invalid and not-applicable gate lists.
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
- `candidate-j-evidence.js` - captures the real Executive Candidate J (ART-EVOLVE-DEC9) and one calibrated repair,
  then records its decision structure, type scale, materials, columns and duplicated art.
- `prototype/` - the exact Candidate J CSS and JS used by that capture, with digests in `evidence/candidate-j.json`.
- `tests/art-critic.test.js` - rubric, gate statuses, acceptance/screening split, measured type scale, decision truth,
  abstention and reversal logic (26 tests).

## Run

```bash
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/dom-evidence.js
<python with torch/transformers> tools/qa/art-critic/dino_embed.py
node tools/qa/art-critic/qwen_vision.js
node tools/qa/art-critic/calibrate.js
node tools/qa/art-critic/report.js
node tools/qa/art-critic/candidate-j-evidence.js --game=<game root> --publish
NODE_PATH=<playwright node_modules> node tools/qa/art-critic/heldout-office.js
node --test tests/art-critic.test.js
```

Local models used: `facebook/dinov2-small`, `facebook/dinov3-vits16-pretrain-lvd1689m` (HF cache, CUDA),
`qwen3-vl:4b-instruct` (Ollama, sequential). No image or prompt leaves the machine.

## Measured result (2026-12-09)

- 27 captured cases: 6 clean screens, 10 controlled defects, 10 repaired versions, 1 no-evidence control.
- Re-ran the 27-case DOM benchmark after the measured-body scale change: **0 decision or failure changes**.
- Re-ran it again after the mandatory-gate repair: **0 decision or failure changes**. The capture now records real
  actions, reach and applicability instead of leaving those channels absent.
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

### Candidate J calibration (ART-EVOLVE-DEC9)

The producer supplied the real Executive direction J at `a7819c68`, with a request for independent judgement and a
known request: the earlier critic failed it on hierarchy. The cause was the adapter, not the pack: it counted all 13
resolved font sizes (9 to 34px) as 13 type steps. The body copy measures **13.5px**, so the pack has **6 visual steps**
and a **2.52x** heading-to-body ratio. On the measured base, hierarchy **passes**; the pack is rejected for its actual
defects instead.

| case | decision | failures |
| --- | --- | --- |
| Candidate J, 1440x900 | **reject** | actions, reach, surface, balance, duplicate-art, type-size |
| Candidate J, 1920x1080 | **reject** | actions, surface, duplicate-art, type-size |
| Repaired control, 1440x900 | **accept** | none; artistic score 1.00 |

The decisive functional finding is exact: the third matter has three options, but the screen renders one generic
`Decide` button whose handler calls `inboxAct(id, opts[0].id)`. It approves the environmental rule as drafted and
hides "Negotiate a milder version" and "Shelve it", plus the 217-character body. The 1440 view is not scrollable, so
"Open the budget desk" sits under the fixed 72px footer. The artistic findings are the 0.86 luminance jump from the
cream sheet to the dark shell with no framing edge, a 33% column gap (589px desk vs 397px cabinet), the president's
portrait twice (shell chip and masthead), and 13.5px body copy.

The repair applies only the critic's actions: all options with explicit labels and body, one visible portrait, a
contrasting paper edge, a 70px cabinet roster with its own record, 14px body copy, and a scrollable workspace clear
of the footer. It is a calibration control, not an owner-facing design and not an approval of J.

Full numbers and per-defect criticism: `qa-report/art-critic/benchmark.md` (copy in `tools/qa/art-critic/evidence/`).

## Held-out Office screen (blind)

The Office screen was not in the 27-case calibration. Thresholds and gate semantics were frozen before it was
captured, and the findings below were committed before any reviewer note for that screen was read.

| case | decision | acceptance | screening | measured art |
| --- | --- | --- | --- | --- |
| Office, 1440x900 | **accept** | eligible | clear | 6/6 pass; 4 not measured |
| Office, 1920x1080 | **accept** | eligible | clear | 6/6 pass; 4 not measured |

The seven decisions on the desk expose every option with its own label; 37 controls are reachable through the
scrolling shell; body contrast is 7.72:1 / 7.34:1; the type scale is 5 / 6 steps from a 13px measured body. The
surface, column-balance, duplicate-art and reading-floor criteria abstain because this screen supplies no such
evidence. That is recorded, not converted to N/A; acceptance only needs every applicable **hard** gate measured and
passing, plus at least three measured artistic criteria. Files: `evidence/heldout-office.json`, `.md` and two
screenshots. No tuning followed from this result.

## Honest limits

- The "strong" label means an existing catalog screen, not an owner approval. There is no owner preference in this
  pilot and no AI answer is stored as an owner label.
- The defects are controlled mutations, not real rejected submissions. The benchmark is small.
- The generic heuristic was corrected after inspecting the Courts screen; Energy and Press are the only clean
  held-out screens. Do not claim generalisation to unseen families.
- Qwen3-VL 4B is advisory. It is not used in the hard gates and its flip is evidence that order matters.
- Candidate J was captured on the local 2026-12-08 alpha package; the exact game files and prototype bytes are
  hashed in `evidence/candidate-j.json`. It is not a production integration and no owner verdict exists.
- The Office acceptance is the critic's own screening result on one real screen, not an owner approval and not a
  claim of generalisation to every family. Four artistic channels were not measured on it.
- The repair is a controlled mutation for calibration. It is not a proposed design and has no owner approval.
- Nothing here merges or changes the staging Art Director. Reconciliation is a separate decision.
