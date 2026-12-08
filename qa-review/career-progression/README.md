# Career progression to governor and president (Claude 2, simulation lane)

Seven commits on top of candidate `966030850394` (PR #145 head), exported with `git format-patch`; they apply cleanly (`git am --3way`) and the result is tree-identical to local commit `1b9c28c`.
Full suite on that tree: 1246/1246; `secret-scan --history`: 0 findings.

- `0001`–`0007`: age and stamina, qualifications, leadership credit, race outlook, tests, research note, DEVELOPMENT entry.
- `research-note.md`: sources, confirmed defects, changes, matched results, remaining weaknesses (also in `docs/research/career-progression.md` once applied).
- `career-bench.js`: matched natural-career benchmark (copy to `tools/`): `node tools/career-bench.js run --seeds=12 --q=200 --races`.
- `bench-before-…`, `bench-after-…`: the 48-career tables. `…with-strategist-patch`: the same with `qa-review/patches/strategist-climb-guard.patch` applied.
