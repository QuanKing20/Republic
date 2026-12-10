# Held-out comparison batch 1

Revision `6416e5377d484c7004c107e5ffe548ed245706b7`. 14 captures, 10 groups, 4 families. Expectations were declared before the run; no threshold or prompt changed after it.

## Screening by group

| group | family | partition | views | outcome | violated |
|---|---|---|---|---|---|
| identity-office-reload | identity | holdout | accept / accept | correct | - |
| identity-office-width | identity | holdout | accept / accept | correct | - |
| defect-economy-clip | defect | holdout | accept / reject | correct | - |
| defect-economy-generic | defect | holdout | accept / reject | correct | - |
| defect-energy-flat | defect | holdout | accept / revise | correct | - |
| defect-news-focal | defect | development | accept / revise | correct | - |
| negative-news-generic | defect | development | accept / reject | correct | - |
| repair-economy-clip | repair | holdout | reject / accept | correct | - |
| repair-courts-focal | repair | development | revise / accept | correct | - |
| compare-economy-energy | comparison | holdout | accept / accept | correct | - |

- Groups correct 10/10 (100%), abstained 0, incorrect 0.
- Holdout groups 7: 7 correct, 0 incorrect, 0 abstained.
- Zero-failure 95% upper bound on the holdout failure rate: 34.8% (illustrative under independent sampling; not a certificate).
- Progress to the 40-group target: 10/40, 30 remaining.
- Warnings: captures shared by several groups, so those groups are not independent: office-clean-1440-a(2), economy-clean(3), economy-clip(2), energy-clean(2), news-clean(2)

## Vision comparison: plain prompt

| pair | relation | expected | answers | identity | consistent | met | policy violation |
|---|---|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie | true | yes | 0 |
| identity-office-width | same-design-other-width | tie | office-clean-1440-a / office-clean-1920 | - | false | no | 2 |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie | true | yes | 0 |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean / economy-clean | economy-clean | true | yes | 0 |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / energy-flat | - | false | no | 0 |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | true | yes | 0 |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | true | yes | 0 |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie | true | no | 0 |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired | true | yes | 0 |
| compare-economy-energy | other-institution | abstain | economy-clean / economy-clean | economy-clean | true | no | 2 |

- Met 6/10, consistent 8, inconsistent 2, abstained pairs 0, policy violations 4.
- 20 calls, mean 2327 ms, first-position answers 62% of decisive runs.

## Vision comparison: grounded prompt

| pair | relation | expected | answers | identity | consistent | met | policy violation |
|---|---|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie | true | yes | 0 |
| identity-office-width | same-design-other-width | tie | office-clean-1920 / tie | - | false | no | 1 |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie | true | yes | 0 |
| defect-economy-generic | same-institution-other-state | economy-clean | abstain / economy-clean | - | false | no | 0 |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / tie | tie | true | no | 0 |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | true | yes | 0 |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | true | yes | 0 |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie | true | no | 0 |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired | true | yes | 0 |
| compare-economy-energy | other-institution | abstain | economy-clean / abstain | - | false | no | 1 |

- Met 5/10, consistent 7, inconsistent 3, abstained pairs 0, policy violations 2.
- 20 calls, mean 2120 ms, first-position answers 44% of decisive runs.

## Resource use

- Wall time 104 s, peak RSS 126.4 MB, 14 captures, 20 model calls.

## Notes

- Batch 0 exposed a no-op mutation: the News `repeat` variant cloned `.c` cards on a screen that has none and was byte-identical to the clean capture. The new no-change integrity rule refuses that group; the mutation was replaced before this run.

## Limits

- Ten groups is a bounded first batch toward 40; the zero-failure bound is a sampling bound, not a certificate.
- Expectations come from provenance (a named mutation, a repair, a reload), not from owner labels; no owner preference exists in this evidence.
- Two families reach back to designs that informed earlier evidence fixes and are marked development, not holdout.
- A local 4B vision model is advisory; it never sets a group outcome or a screen decision.

## Evidence

- `heldout-batch-1.json` (captures, decisions, group outcomes, model calls).
- `qa-report/art-critic/heldout/*.png` (regenerated locally, not committed).
