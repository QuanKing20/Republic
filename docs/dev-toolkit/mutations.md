# Targeted mutation testing — 13/13 killed (100%)

| Mutant | Module | What it breaks | Result |
|---|---|---|---|
| digest-off | tools/dev/eval/provenance.js | the record no longer has to match its own digest | killed |
| expected-dropped | tools/dev/eval/provenance.js | an expected file does not have to be in the commit | killed |
| sha-swapped | tools/dev/eval/provenance.js | a case may name a different commit than its record | killed |
| coverage-unchecked | tools/dev/eval/provenance.js | a record may cover only some cases | killed |
| missing-never-reported | tools/dev/eval/provenance.js | git mode silently accepts a shallow checkout | killed |
| path-unchecked | tools/dev/eval/provenance.js | any string passes as a changed path | killed |
| electoral-share-unclamped | src/contest.js | a vote share can fall outside 0.5-99.5% instead of being held inside it | killed |
| winner-never-democrat | src/contest.js | the placings no longer produce a Democratic winner when the Democrat leads | killed |
| suspension-majority | src/congress.js | suspension of the rules passes on a simple majority instead of two thirds of those voting | killed |
| suspension-without-quorum | src/congress.js | a chamber without a quorum can still pass a bill under suspension | killed |
| suspension-path-easier | src/congress.js | the House takes the suspension path for bills that are not broadly supported | killed |
| save-checksum-ignored | src/pack.js | a damaged save is decoded instead of being refused | killed |
| save-shape-unchecked | src/sim.js | a save whose core fields are malformed passes the load check | killed |

- Hand-written mutants only: this measures the assertions that guard the named paths, not the whole repository.
- Group `systems` plants one defect at a time in the election, House procedure and save format; each is run against one named test file.
- A killed mutant proves one test failed, not that the failure named the right reason.
- Mutants are applied to the working tree and restored with a digest check; do not run this on a dirty tree.
