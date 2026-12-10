# Institutional critic pilot: measured result

Generated from `institutional-capture.json` (1440×900 and 1920×1080), `dino-institutional.json`,
`qwen-institutional-4b.json` and `qwen-institutional-8b.json`. Universal functional gates are the existing frozen
critic. Institutional fit is a separate review. L `19174101` is the Executive reference only.

## Family decisions

| set | n | accept | revise | reject | abstain | what it proves |
|---|---|---|---|---|---|---|
| actual workspaces | 8 | **8** | 0 | 0 | 0 | Executive, Legislature, Courts and Press each carry their own record at both widths |
| generic dashboards | 4 | 0 | 0 | **4** | 0 | equal-card dashboards fail `generic-dashboard` and `institutional-composition` in every family |
| L lookalikes | 3 | 0 | 0 | **3** | 0 | published L CSS/markup in Legislature, Courts or Press fails `institutional-fit`, `inappropriate-reuse` and `institutional-composition` |

Page errors: **0**. Unknown workspace: **abstain**, not a pass.

Two corrections found by this pass and pinned by tests:

- **Press false pass.** `ownStructure` accepted any narrative page, so the injected L markup (2 articles, no
  edition) counted as a newspaper and the lookalike only reached *revise*. It now needs the edition itself or 6+
  articles with narrative. The lookalike rejects.
- **Missing evidence was a rejection.** Two channels were conflated: a blocked universal gate made the decision
  `reject`. Missing evidence now abstains; a confirmed family failure still rejects, and the reason names the
  incomplete channel.

## Similarity (DINOv2, `facebook/dinov2-small`, CUDA)

16 view crops. Mean cosine within a family **0.806**, across families **0.8151**: the measure does not separate
institutions. Six near-duplicates (≥0.995) are exactly the six controlled pairs — the three generic variants match
each other and the three L lookalikes match each other.

Distance from L: real Courts/Press **0.504–0.524**; the L lookalikes **0.520–0.522**. Similarity cannot tell a
foreign layout from a different legitimate institution, so it never sets or changes a decision. DINOv3 did not load
locally (no `image_processor_type` in the cached processor); the error is recorded, not hidden.

## Advisory models on the same pairs, both orders

| model | runs | answered | abstained | consistent pairs | actual correct | bad winners | position bias |
|---|---|---|---|---|---|---|---|
| Qwen3-VL 4B | 16 | 15 | 1 | 6/8 | 6 | 1 | 0.467 |
| Qwen3-VL 8B | 16 | 16 | 0 | **8/8** | **8** | 0 | 0.438 |

The 4B failure is kept: Legislature actual vs its L-lookalike picked the actual in one order and the lookalike in
the other. The 8B run answers all pairs consistently and the identical-image control ties in both orders. Neither
model is part of the decision, and no model output is stored as an owner label.

## Framework for all 15 workspaces

A family is four declared fields (`institution`, `brief`, `composition`, `avoid`) plus two measured channels: own
signals and own structure. Adding a workspace means adding that profile and its capture; nothing about the universal
gate or the decision rule changes. Four of fifteen workspaces are piloted: Executive, Legislature, Courts, Press.
The other eleven are listed in `institutional-benchmark.json` with the record each needs, and are **not** claimed as
covered.

## Limits

- Controlled generic and lookalike cases, not real rejected submissions.
- One seed, two desktop widths; no mobile and no owner preference.
- L is one Executive direction, not a universal design; the pilot does not accept production L.
- 8B is better on this small set only; the set is eight pairs and cannot rank the models in general.
