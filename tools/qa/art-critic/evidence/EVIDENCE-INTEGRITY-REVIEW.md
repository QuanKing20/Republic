# Evidence-integrity review: PR #188, and what it did not cover here

Read the diff of #188 (`tools/qa/institutional-design/evidence-integrity.js`, 10 Node tests) and applied its rules to
the critic's held-out benchmark. #188 is a good, small checker: exact 40-hex revision per sample, duplicate sample id,
group leakage by declared group or exact image hash, duplicate image inflation, group-level outcome (one incorrect
related view fails the group), abstain kept apart from incorrect, malformed sample rejected, and a zero-failure 95%
upper bound of `1 - 0.05^(1/n)` (the exact binomial limit; 8 clean groups give 31.2%). Its own body states the bound is
illustrative under independent representative sampling and not a certificate. Ten tests; hosted checks SUCCESS.

Four gaps appeared only when the rules were applied to a benchmark with real captures. Each is now a rule in
`comparison-group.js`, pinned by `tests/art-critic-groups.test.js`:

1. **Design-level leakage is invisible to an image-hash test.** One screen family can appear in the development and the
   holdout partition as two different images, and the exact-hash rule says nothing. A screen family is the unit a
   threshold can be fitted to, so the critic's checker reports it as a warning: `design in two partitions`.
2. **Group independence is not checked.** One clean capture feeding a defect group, a repair group and a
   cross-institution group makes three groups from one measurement. The checker counts each group once, which is
   correct for a single group, but `n` overstates independent evidence. It is now reported: five shared captures in
   batch 1, so the 34.8% bound from seven holdout groups is stated as illustrative.
3. **A variant that changed nothing was scored as evidence.** The News `repeat` mutation cloned `.c` cards on a
   newspaper that has none; the capture was byte-identical to the clean screen and was accepted, which reads as a false
   approval. The rule `variant produced no visible change` marks such a group invalid. This was a real defect in the
   evidence, not in the critic.
4. **No relation handling for comparisons.** Two different institutions have no shared quality question. The critic's
   checker answers the screening question per view, and adds `relationOf` / `relationPolicy` for the pair question:
   `other-institution` and `unknown` accept only `abstain`; `identical` and `same-design-other-width` accept only
   `tie` or `abstain`.

Left as #188 had it: abstain is not a failure, a malformed sample invalidates the manifest, and the bound is never
reported when any group is incorrect.
