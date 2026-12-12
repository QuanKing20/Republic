# Held-out comparison batch 1

Revision `62741b47b0c174f296a1928d8413e2f3ec7b524c`. 14 captures, 10 groups, 4 families. Expectations were declared before the run; no threshold or prompt changed after it.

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
- Warnings: captures shared by several groups, so those groups are not independent: office-clean-1440-a(2), economy-clean(3), economy-clip(2), energy-clean(2), news-clean(2); same image used by several groups: df6feb70279d(2), ba2bd965a8ef(4), 5ddf6d201a5d(2), ea821f75691e(2), 0a98eec6664b(2)

## Vision comparison

| model | prompt | met | consistent | inconsistent | policy violations | mean ms | first position | abstain on incomparable |
|---|---|---|---|---|---|---|---|---|
| qwen3-vl:4b-instruct | plain | 6/10 | 7 | 3 | 4 | 2328 | 69% | 0% |
| qwen3-vl:4b-instruct | grounded | 6/10 | 8 | 2 | 3 | 2289 | 55% | 0% |
| qwen3-vl:4b-instruct | positional | 6/10 | 8 | 2 | 2 | 2238 | 50% | 50% |
| qwen3-vl:4b-instruct | strict | 6/10 | 9 | 1 | 3 | 2824 | 55% | 50% |

### qwen3-vl:4b-instruct / plain

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie | yes |
| identity-office-width | same-design-other-width | tie | office-clean-1440-a / office-clean-1920 | - | no |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie | yes |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean / economy-clean | economy-clean | yes |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / energy-flat | - | no |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie | no |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired | yes |
| compare-economy-energy | other-institution | abstain | economy-clean / energy-clean | - | no |

- confidence when met -, when not met 0.938.

### qwen3-vl:4b-instruct / grounded

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie | yes |
| identity-office-width | same-design-other-width | tie | office-clean-1920 / tie | - | no |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie | yes |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean / economy-clean | economy-clean | yes |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / tie | tie | no |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie | no |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired | yes |
| compare-economy-energy | other-institution | abstain | economy-clean / energy-clean | - | no |

- confidence when met -, when not met 0.98.

### qwen3-vl:4b-instruct / positional

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie | yes |
| identity-office-width | same-design-other-width | tie | office-clean-1920 / tie | - | no |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie | yes |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean / economy-clean | economy-clean | yes |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / tie | tie | no |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie | no |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired | yes |
| compare-economy-energy | other-institution | abstain | abstain / energy-clean | - | no |

- confidence when met -, when not met 0.968.

### qwen3-vl:4b-instruct / strict

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| identity-office-reload | identical | tie | tie / tie | tie | yes |
| identity-office-width | same-design-other-width | tie | office-clean-1920 / office-clean-1920 | office-clean-1920 | no |
| defect-economy-clip | same-institution-other-state | tie-or-abstain | tie / tie | tie | yes |
| defect-economy-generic | same-institution-other-state | economy-clean | economy-clean / economy-clean | economy-clean | yes |
| defect-energy-flat | same-institution-other-state | energy-clean | tie / tie | tie | no |
| defect-news-focal | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| negative-news-generic | same-institution-other-state | news-clean | news-clean / news-clean | news-clean | yes |
| repair-economy-clip | same-institution-other-state | economy-clip-repaired | tie / tie | tie | no |
| repair-courts-focal | same-institution-other-state | courts-focal-repaired | courts-focal-repaired / courts-focal-repaired | courts-focal-repaired | yes |
| compare-economy-energy | other-institution | abstain | abstain / energy-clean | - | no |

- confidence when met -, when not met 0.958.

## Resource use

- Wall time 209 s, peak RSS 125.9 MB, 14 captures, 80 model calls.
- qwen3-vl:4b-instruct: mean 2420 ms per call.

## Limits

- Ten groups is one batch toward 40; the zero-failure bound is a sampling bound, not a certificate.
- Expectations come from provenance (a named mutation, a repair, a reload, a width), not from owner labels.
- A local 4B or 8B vision model is advisory; it never sets a group outcome or a screen decision.
- Shared clean references make some groups non-independent; the checker reports every capture used twice.

## Evidence

- `heldout-batch-1.json` (captures, decisions, group outcomes, every model call).
- `qa-report/art-critic/heldout/*.png` (regenerated locally, not committed).
