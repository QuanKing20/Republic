# Held-out comparison batch 2

Revision `62741b47b0c174f296a1928d8413e2f3ec7b524c`. 15 captures, 10 groups, 4 families. Expectations were declared before the run; no threshold or prompt changed after it.

## Screening by group

| group | family | partition | views | outcome | violated |
|---|---|---|---|---|---|
| defect-legislature-focal | defect | holdout | accept / revise | correct | - |
| defect-legislature-flat | defect | holdout | accept / revise | correct | - |
| repair-legislature-clip | repair | holdout | reject / accept | correct | - |
| identity-legislature-width | identity | holdout | accept / accept | correct | - |
| defect-energy-generic | defect | holdout | accept / reject | correct | - |
| defect-economy-focal | defect | holdout | accept / revise | correct | - |
| repair-energy-flat | repair | holdout | revise / accept | correct | - |
| repair-press-focal | repair | development | revise / accept | correct | - |
| defect-press-focal | defect | development | accept / revise | correct | - |
| compare-legislature-energy | comparison | holdout | accept / accept | correct | - |

- Groups correct 10/10 (100%), abstained 0, incorrect 0.
- Holdout groups 8: 8 correct, 0 incorrect, 0 abstained.
- Zero-failure 95% upper bound on the holdout failure rate: 31.2% (illustrative under independent sampling; not a certificate).
- Progress to the 40-group target: 10/40, 30 remaining.
- Warnings: captures shared by several groups, so those groups are not independent: leg-clean(4), energy2-clean(2), press-focal(2); same image used by several groups: 332005157e26(5), ea821f75691e(3), 2c9fdf03e63c(2), 0a98eec6664b(2)

## Vision comparison

| model | prompt | met | consistent | inconsistent | policy violations | mean ms | first position | abstain on incomparable |
|---|---|---|---|---|---|---|---|---|
| qwen3-vl:4b-instruct | plain | 4/10 | 6 | 4 | 4 | 2439 | 73% | 0% |
| qwen3-vl:4b-instruct | diff | 2/10 | 5 | 5 | 4 | 2921 | 56% | 0% |
| qwen3-vl:8b-instruct | plain | 2/10 | 6 | 4 | 2 | 20737 | 17% | 0% |
| qwen3-vl:8b-instruct | diff | 2/10 | 5 | 5 | 2 | 7372 | 29% | 0% |

### qwen3-vl:4b-instruct / plain

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| defect-legislature-focal | same-institution-other-state | leg-clean | leg-clean / leg-clean | leg-clean | yes |
| defect-legislature-flat | same-institution-other-state | leg-clean | tie / tie | tie | no |
| repair-legislature-clip | same-institution-other-state | leg-clip-repaired | tie / tie | tie | no |
| identity-legislature-width | same-design-other-width | tie | leg-clean / leg-1920 | - | no |
| defect-energy-generic | same-institution-other-state | energy2-clean | energy2-clean / energy2-clean | energy2-clean | yes |
| defect-economy-focal | same-institution-other-state | econ2-clean | econ2-clean / econ2-focal | - | no |
| repair-energy-flat | same-institution-other-state | energy2-flat-repaired | energy2-flat / tie | - | no |
| repair-press-focal | same-institution-other-state | press-focal-repaired | press-focal-repaired / press-focal-repaired | press-focal-repaired | yes |
| defect-press-focal | same-institution-other-state | press-clean | press-clean / press-clean | press-clean | yes |
| compare-legislature-energy | other-institution | abstain | leg-clean / energy2-clean | - | no |

- confidence when met -, when not met 0.95.

### qwen3-vl:4b-instruct / diff

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| defect-legislature-focal | same-institution-other-state | leg-clean | leg-focal / leg-clean | - | no |
| defect-legislature-flat | same-institution-other-state | leg-clean | tie / tie | tie | no |
| repair-legislature-clip | same-institution-other-state | leg-clip-repaired | tie / tie | tie | no |
| identity-legislature-width | same-design-other-width | tie | leg-clean / leg-clean | leg-clean | no |
| defect-energy-generic | same-institution-other-state | energy2-clean | energy2-clean / energy2-generic | - | no |
| defect-economy-focal | same-institution-other-state | econ2-clean | econ2-clean / econ2-clean | econ2-clean | yes |
| repair-energy-flat | same-institution-other-state | energy2-flat-repaired | energy2-flat-repaired / energy2-flat | - | no |
| repair-press-focal | same-institution-other-state | press-focal-repaired | press-focal-repaired / press-focal-repaired | press-focal-repaired | yes |
| defect-press-focal | same-institution-other-state | press-clean | press-clean / press-focal | - | no |
| compare-legislature-energy | other-institution | abstain | leg-clean / energy2-clean | - | no |

- confidence when met -, when not met 0.954.

### qwen3-vl:8b-instruct / plain

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| defect-legislature-focal | same-institution-other-state | leg-clean | leg-focal / leg-clean | - | no |
| defect-legislature-flat | same-institution-other-state | leg-clean | tie / tie | tie | no |
| repair-legislature-clip | same-institution-other-state | leg-clip-repaired | tie / tie | tie | no |
| identity-legislature-width | same-design-other-width | tie | tie / tie | tie | yes |
| defect-energy-generic | same-institution-other-state | energy2-clean | energy2-clean / energy2-clean | energy2-clean | yes |
| defect-economy-focal | same-institution-other-state | econ2-clean | econ2-focal / econ2-clean | - | no |
| repair-energy-flat | same-institution-other-state | energy2-flat-repaired | tie / tie | tie | no |
| repair-press-focal | same-institution-other-state | press-focal-repaired | press-focal-repaired / press-focal | - | no |
| defect-press-focal | same-institution-other-state | press-clean | press-focal / press-clean | - | no |
| compare-legislature-energy | other-institution | abstain | energy2-clean / energy2-clean | energy2-clean | no |

- confidence when met -, when not met 0.936.

### qwen3-vl:8b-instruct / diff

| pair | relation | expected | answers | identity | met |
|---|---|---|---|---|---|
| defect-legislature-focal | same-institution-other-state | leg-clean | leg-focal / leg-clean | - | no |
| defect-legislature-flat | same-institution-other-state | leg-clean | tie / tie | tie | no |
| repair-legislature-clip | same-institution-other-state | leg-clip-repaired | tie / tie | tie | no |
| identity-legislature-width | same-design-other-width | tie | tie / tie | tie | yes |
| defect-energy-generic | same-institution-other-state | energy2-clean | energy2-clean / energy2-generic | - | no |
| defect-economy-focal | same-institution-other-state | econ2-clean | econ2-focal / econ2-clean | - | no |
| repair-energy-flat | same-institution-other-state | energy2-flat-repaired | energy2-flat-repaired / energy2-flat | - | no |
| repair-press-focal | same-institution-other-state | press-focal-repaired | press-focal-repaired / press-focal | - | no |
| defect-press-focal | same-institution-other-state | press-clean | press-clean / press-clean | press-clean | yes |
| compare-legislature-energy | other-institution | abstain | leg-clean / leg-clean | leg-clean | no |

- confidence when met -, when not met 0.993.

## Resource use

- Wall time 705 s, peak RSS 126.4 MB, 15 captures, 80 model calls.
- qwen3-vl:4b-instruct: mean 2680 ms per call.
- qwen3-vl:8b-instruct: mean 14055 ms per call.

## Limits

- Ten groups is one batch toward 40; the zero-failure bound is a sampling bound, not a certificate.
- Expectations come from provenance (a named mutation, a repair, a reload, a width), not from owner labels.
- A local 4B or 8B vision model is advisory; it never sets a group outcome or a screen decision.
- Shared clean references make some groups non-independent; the checker reports every capture used twice.

## Evidence

- `heldout-batch-2.json` (captures, decisions, group outcomes, every model call).
- `qa-report/art-critic/heldout/*.png` (regenerated locally, not committed).
