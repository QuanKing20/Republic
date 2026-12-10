# Evaluation approaches on batch 2

Replayed from `heldout-batch-2.json` at revision `62741b47b0c174f296a1928d8413e2f3ec7b524c`. No new model call and no prompt changed after
the answers were seen. Two plans use no model at all.

| approach | source | met | pairs | accuracy | model calls |
|---|---|---|---|---|---|
| screening rubric (DOM only) | group screening | 10/10 | 10 | 100% | 0 |
| measured diff + relation gate (no model) | deterministic | 10/10 | 10 | 100% | 0 |
| qwen3-vl:4b-instruct | plain | vision | 4/10 | 10 | 40% | 20 |
| qwen3-vl:4b-instruct | plain + relation gate | vision + gate | 6/10 | 10 | 60% | 16 |
| qwen3-vl:4b-instruct | diff | vision | 2/10 | 10 | 20% | 20 |
| qwen3-vl:4b-instruct | diff + relation gate | vision + gate | 4/10 | 10 | 40% | 16 |
| qwen3-vl:8b-instruct | plain | vision | 2/10 | 10 | 20% | 20 |
| qwen3-vl:8b-instruct | plain + relation gate | vision + gate | 3/10 | 10 | 30% | 16 |
| qwen3-vl:8b-instruct | diff | vision | 2/10 | 10 | 20% | 20 |
| qwen3-vl:8b-instruct | diff + relation gate | vision + gate | 3/10 | 10 | 30% | 16 |

## Per pair

| pair | relation | expected | measured diff | vision (first plan) | gated |
|---|---|---|---|---|---|
| defect-legislature-focal | same-institution-other-state | leg-clean | leg-clean (0/1) | leg-clean / leg-clean | leg-clean |
| defect-legislature-flat | same-institution-other-state | leg-clean | leg-clean (0/1) | tie / tie | tie |
| repair-legislature-clip | same-institution-other-state | leg-clip-repaired | leg-clip-repaired (1/0) | tie / tie | tie |
| identity-legislature-width | same-design-other-width | tie | tie (0/0) | leg-clean / leg-1920 | - |
| defect-energy-generic | same-institution-other-state | energy2-clean | energy2-clean (0/2) | energy2-clean / energy2-clean | energy2-clean |
| defect-economy-focal | same-institution-other-state | econ2-clean | econ2-clean (0/1) | econ2-clean / econ2-focal | - |
| repair-energy-flat | same-institution-other-state | energy2-flat-repaired | energy2-flat-repaired (1/0) | energy2-flat / tie | - |
| repair-press-focal | same-institution-other-state | press-focal-repaired | press-focal-repaired (1/0) | press-focal-repaired / press-focal-repaired | press-focal-repaired |
| defect-press-focal | same-institution-other-state | press-clean | press-clean (0/1) | press-clean / press-clean | press-clean |
| compare-legislature-energy | other-institution | abstain | abstain (0/0) | leg-clean / energy2-clean | - |

## Limits

- The measured-diff plan is not an independent critic: it applies the rubric the screening already applies. Its
  100% is a check that the pairwise reading agrees with the group decision, not new evidence about quality.
- A vision answer stays advisory. No plan here lets a model set a screening decision.
- A relation gate can only work when the workspace declares its own identity; an unknown relation declines the pair.
