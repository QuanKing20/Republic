# Evaluation approaches on one held-out batch

Replayed from `heldout-batch-1.json` at revision `6416e5377d484c7004c107e5ffe548ed245706b7`. No new model call and no prompt
changed after the answers were seen. The relation gate is logic, not a fitted threshold.

| approach | source | met | pairs | accuracy | model calls |
|---|---|---|---|---|---|
| screening-rubric (DOM only) | group screening | 10/10 | 10 | 100% | 0 |
| vision plain prompt | vision | 6/10 | 10 | 60% | 20 |
| vision relation-aware prompt | vision | 5/10 | 10 | 50% | 20 |
| relation gate + relation-aware vision | vision | 5/10 | 10 | 50% | 14 |
| relation gate + plain vision | vision | 6/10 | 10 | 60% | 14 |

## Where the vision model loses

| pair | declared relation | expected | plain answers | relation-aware answers |
|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie / tie |
| identity-office-width | same-design-other-width | tie | office-clean-1440-a / office-clean-1920 | office-clean-1920 / tie |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie / tie |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean / economy-clean | abstain / economy-clean |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / energy-flat | tie / tie |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean / news-clean |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean / news-clean |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie / tie |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired / courts-focal-repaired |
| compare-economy-energy | other-institution | abstain | economy-clean / economy-clean | economy-clean / abstain |

## Limits

- The batch has ten groups; five approaches on ten pairs rank hypotheses, not a leaderboard.
- A vision answer is advisory. Only the screening rubric sets a decision, and it did so on DOM evidence.
- The gate can only be as good as the declared metadata: a workspace that cannot name its own institution cannot gate.
