# Independent evaluation of the Design Intelligence reviewers (issue #169, PRs #171–173)

Evaluation lane only. Nothing here changes gameplay, artwork, a gate or a detector, and nothing is merged.

* `patches/` — two `git format-patch` commits on top of #171 head `3f910725abeeae6a3ecb9114f19c2772883b8f4f`: the evaluator (`tools/qa/eval/`), its tests
  (`tests/qa-eval.test.js` 75, `tests/qa-eval-mutation.test.js` 29 with one `todo`), `docs/research/design-intelligence-evaluation.md` and a `DEVELOPMENT.md` entry.
  Apply with `git am patches/*.patch`. Full suite on the patched tree: 1406 pass, 0 fail, 1 todo; `node tools/qa/secret-scan.js --history` clean.
* `bench/` — raw results behind every number in the research note: mutation summary (1,350 trials), replay of the misses, consistency probe, held-out v2 report and burn ledger,
  pairwise results for 12 judges on 356 real-screen pairs (`pairs-items.json` holds the labels; the 340 PNGs are not committed and are regenerated with `run.js pairs-build`),
  #172 pixel diffs with a same-build control, evaluator self-test, evaluator self-mutation (27/27 killed), and a paraphrase pilot for #173
  (11 cases were written; one, "No data.", was invalidated by fixture padding, so the research note counts 10).

Not measured: any Qwen model. This environment has no GPU, Ollama or model access. `run.js pairs --judge=ollama:<model>` produces those numbers on the owner's computer.
