# Republic consolidated desktop candidate

The intake starts from verified staging `46f5705d055eb0d2c012a77e4683f1551e8afa57`, tree `e51582394be996210888448e347c698facb543cc`. The previous staging acceptance completed 23 jobs. New commits require fresh evidence. [Staging acceptance](https://github.com/QuanKing20/Republic/actions/runs/48186454564)

| Intake | Decision |
| --- | --- |
| Claude 1 `0575f5bb` | Integrate the chamber-aware contest labels from `dfe98c00`, with fallback for older poll and result records. Defer the rest of the simulation stack for the findings below. |
| Claude 2 `87e0274` | Apply the two evaluator patches, preserve the built-in evaluation verdicts as advisory, and bind the local pair intake to a revision, sealed inputs and verified image bytes. Historical artifacts retain their original revision and are outside this intake. |
| Freebuff #173 at `2ff2887e` | Staging already carries its content changes through `aa4ee459`. Integrate the descriptive Art Director implementation from `fd74db30`. Keep new owner labels in local ignored output and preference predictions descriptive. Do not use the old model certification path. The final #173 commit is coordination prose. |
| Technology validation `147fae5b` | Integrate the read-only grouped duplicate benchmark and its regression tests and evidence. CPU remains the default. |
| Optimization #165 | Keep fresh acceptance. Both existing shadow runs refused reuse because their runner environments differed. Authorizing a merge of eligible changes does not approve a new evidence-reuse policy. [Shadow evidence](https://github.com/QuanKing20/Republic/issues/63#issuecomment-7532781975) |
| Optimization #168 | Verify separately against its actual integrated-alpha base. Its Windows-launcher worker change has no game dependency. |
| Optimization #170 | Retain current installer while evidence is reviewed. Existing warm cache samples (46, 49, 62 s) do not show a stable gain against its 49 s pinned cold sample. The historical original-installer spike is useful context, but needs a matched direct control before broad adoption. |

## Government sources and simulation decisions

- **Age 85.** Exclude the proposed blanket filing restriction and keep current eligibility. The federal constitutional qualification clauses specify minimum ages of 25, 30 and 35 for House, Senate and President, respectively. The candidate supplies neither a jurisdiction-specific upper-age statute nor a calibrated game-design reason for its universal cutoff. Age and voluntary retirement can be tested independently of candidacy rights. [National Archives](https://www.archives.gov/founding-docs/constitution-transcript)
- **Mortality.** The SSA 2023 period table reports one-year death probabilities at exact age 85 of 0.092680 for men and 0.071752 for women. The candidate curve yields approximately 0.0914 at 85, then assigns one third of the curve to incumbents without a matched officeholding cohort. Calibrate survival conditional on present age and keep annual-to-quarter conversion distinct from a hazard rate. The proposal also imposes an age-108 cap and adds independent agency attrition, with reported agency-vacancy share climbing from about 6–7% to 19–20%. Hold the combined mortality, age-anchor and turnover changes. A follow-up needs matched long-run trajectories, role-specific turnover and save/reload replay before any behavior change. [SSA period life table](https://www.ssa.gov/oact/STATS/table4c6.html?lv=true)
- **Electorate.** Census verifies 77.9% as the nationwide share of residents aged 18 or older in 2020. Citizenship, registration and turnout have different denominators. Applying one nationwide value to every fictional district only produces a rough modeled adult-resident estimate. A statewide percentage is not a lower bound on recognition within each district. The patch substitutes a former U.S. House member's state-Senate district after office loss and can display estimated counts despite that ambiguity. Keep the contest-title correction and defer numeric scope/transfer until the model stores the specific recognition geography and distinguishes VAP from CVAP. [2020 Census adult population](https://www.census.gov/newsroom/press-releases/2021/population-changes-nations-diversity.html) · [Census CVAP tabulation](https://www.census.gov/programs-surveys/decennial-census/about/voting-rights/cvap.2024.html)
- **Baseline law.** The supplied table has mixed dates and a concrete discrepancy: Arkansas's 3.9% top rate is the 2025 rate. The state legislature reduced it to 3.7% effective January 1, 2026. The official DOL wage table also documents multiple regional and employer tiers, including New York, Oregon and Ohio. A single reference filer and one effective property rate are modeling inputs, not full statutes. Hold this economic change for a dated per-row dataset and tests that compare with primary sources as well as the generated table. [Arkansas Senate](https://senate.arkansas.gov/senate-news/posts/2026/05/special-session-2026/) · [Department of Labor](https://www.dol.gov/agencies/whd/mw-consolidated)
- **Succession.** Keep the reproduced stale-office problem open. Succession depends on the state, and several states designate another officer. The proposed off-cycle branch applies election loss draws before installing the successor, classifies some scheduled-quarter departures as elections, and tests election dates with a lower bound, which permits postponement. A targeted successor handover needs an exact date and existing-office identity test for departures both on and off the election quarter. [National Governors Association](https://www.nga.org/governors/powers-and-authority/) · [NCSL state vacancy survey](https://www.ncsl.org/elections-and-campaigns/filling-statewide-elected-office-vacancies)

## Local Qwen benchmark and owner preferences

Use the repository root in Windows PowerShell. Both commands use existing local tools and keep their reports under ignored `qa-report`.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/windows/local-design-review.ps1
```

This builds one screenshot holdout and runs the installed Qwen3-VL 4B and 8B models sequentially with a per-model wall-time limit, both presentation orders and same-image controls. The default uses one variant per defect family. Use `-Variants 3` for the previously proposed extended run. Check each model's `status.json`; partial evidence cannot support the full model comparison. For Claude 2's larger independent experiment, use `node tools/qa/eval/run.js pairs-build --out=qa-report/independent-pairs` then the existing `pairs --dir=qa-report/independent-pairs --judge=ollama:<installed-tag> --repeats=1` entry point on the same revision. The larger run is separate from the bounded local recheck.

For owner preference only, have the review facilitator prepare matched desktop render pairs with neutral A/B file names, a stable screen group, and a CSV. The owner compares the PNGs with implementation details hidden. Fill the winner column once for the batch, leaving out genuinely indeterminate comparisons. CSV columns are `screen,a,b,winner,why`; paths relative to the CSV are supported and `why` is optional. Import confirmed owner decisions with one command.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/windows/local-design-review.ps1 -Mode Preferences -PreferenceCsv .\owner-comparisons.csv
```

The results remain local. The descriptive model uses one held-out observation per pair, groups by screen, verifies the image digests and blocks experimentally derived certification until independent owner-labeled validation is designed and completed.
