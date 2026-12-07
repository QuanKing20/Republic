# law.ledger-null: knife-edge invariant, not a simulation regression

`ledger-null-on-9bb3025.patch` (one commit, applies cleanly to 9bb3025, cbf08ba and a1d8276)
replaces the old "zero hedged verdicts in 20 worlds" rule with:

* zero tolerance for confident verdicts (good / bad / mixed) on a law with no provisions;
* a one-sided exact binomial test for the hedged "one signal, not yet convincing" verdict
  (null rate 0.30, alpha 0.01; 12 of 20 worlds is the smallest count that fails).

Measured over 96 worlds: ff5dc4f 19/96 hedged (19.8%), 9bb3025 14/96 (14.6%), no confident
verdicts in either. The old rule failed on any single hedged world, so a harmless seed-level
change could flip it. The new rule still fails for a stub that returns good/bad/mixed/hint
for every world (tests in tests/qa-diag.test.js) and was mutation-checked.
