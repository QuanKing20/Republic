# Evaluation approaches on batch 1

Replayed from `heldout-batch-1.json` at revision `6416e5377d484c7004c107e5ffe548ed245706b7`. No new model call and no prompt changed after
the answers were seen. Two plans use no model at all.

| approach | source | met | pairs | accuracy | model calls |
|---|---|---|---|---|---|
| screening rubric (DOM only) | group screening | 10/10 | 10 | 100% | 0 |
| measured diff + relation gate (no model) | deterministic | 10/10 | 10 | 100% | 0 |
| model | plain | vision | 6/10 | 10 | 60% | 20 |
| model | plain + relation gate | vision + gate | 8/10 | 10 | 80% | 14 |
| model | grounded | vision | 5/10 | 10 | 50% | 20 |
| model | grounded + relation gate | vision + gate | 7/10 | 10 | 70% | 14 |

## Per pair

| pair | relation | expected | measured diff | vision (first plan) | gated |
|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie (0/0) | tie / tie | tie |
| identity-office-width | same-design-other-width | tie | tie (0/0) | office-clean-1440-a / office-clean-1920 | - |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | economy-clean (0/1) | tie / tie | tie |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean (0/2) | economy-clean / economy-clean | economy-clean |
| defect-energy-flat | same-institution-other-state | energy-clean | energy-clean (0/1) | tie / energy-flat | - |
| defect-news-focal | same-institution-other-state | news-clean | news-clean (0/1) | news-clean / news-clean | news-clean |
| negative-news-generic | same-institution-other-state | news-clean | news-clean (0/2) | news-clean / news-clean | news-clean |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | economy-clip-repaired (1/0) | tie / tie | tie |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired (1/0) | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired |
| compare-economy-energy | other-institution | abstain | abstain (0/0) | economy-clean / economy-clean | economy-clean |

## Limits

- The measured-diff plan is not an independent critic: it applies the rubric the screening already applies. Its
  100% is a check that the pairwise reading agrees with the group decision, not new evidence about quality.
- A vision answer stays advisory. No plan here lets a model set a screening decision.
- A relation gate can only work when the workspace declares its own identity; an unknown relation declines the pair.
