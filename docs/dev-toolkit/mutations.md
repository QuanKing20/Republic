# Targeted mutation testing — 6/6 killed (100%)

| Mutant | Module | What it breaks | Result |
|---|---|---|---|
| digest-off | tools/dev/eval/provenance.js | the record no longer has to match its own digest | killed |
| expected-dropped | tools/dev/eval/provenance.js | an expected file does not have to be in the commit | killed |
| sha-swapped | tools/dev/eval/provenance.js | a case may name a different commit than its record | killed |
| coverage-unchecked | tools/dev/eval/provenance.js | a record may cover only some cases | killed |
| missing-never-reported | tools/dev/eval/provenance.js | git mode silently accepts a shallow checkout | killed |
| path-unchecked | tools/dev/eval/provenance.js | any string passes as a changed path | killed |

- Six hand-written mutants in one module: this measures the assertions that guard the evidence path, not the whole repository.
- A killed mutant proves one test failed, not that the failure named the right reason.
- Mutants are applied to the working tree and restored with a digest check; do not run this on a dirty tree.
