# CH32 portable runtime parity

**Pass for these five experimental careers only. Hold production migration.** Base #313 at
`5b7e875f791320e5613962651e657c2639ab53d7`. [Cohort and claim](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7817766213).
I authored the CH14 foundation and CH28 qualification. This is corrective engineering with independent controls. A different reviewer must qualify it.

## What changed

* The VM now runs the actual pinned portrait index immediately before pface.js. Both hosts require a nonempty shared PFL/PLIB binding. The original catalog-only diagnostic still shows residual differences.
* Keep CH23 power and choice transforms unchanged. Install identical scoped implementations of sin, cos, exp, log, log10, sqrt and tanh before simulation in both hosts. This covers politics noise without changing its formula. The experiment uses 224 fractional bits, range reduction and series or integer iteration. No native transcendental fallback. Literal Math property counts guard drift but miss dynamic access and same-count substitutions.
* Resume the Bot election cursor from loaded G.en without writing to the save. Track office changes separately. Arizona's Q15 election no longer reappears at Q17 in either direction. Wisconsin's Q15 office entry is distinct from its Q23 election observation. This cursor assumes year and kind identify an election as in the existing Bot. Q16 import cannot reconstruct prior transitions in general.
* All changes are in QA and docs. The existing runner opts in with --ch32. No save migration or change to frozen tests. The external experimental rules and seed must accompany continuation.

## Evidence

[Full results](careers.json) SHA-256 `2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9`.
Linux x64, Node 24.24.0, Playwright 1.62.1, Chromium 158.0.8127.0 (temporary @sparticuz/chromium 158). Real offline file page using CH23 transforms and the same natural Bot as Node. Rendering suppressed after initialization. No interactive UI or storage qualification.

For each checkpoint compare complete UTF-8 save buffers directly, both RNG states, office, transition and observed elections. Retain byte lengths, SHA-256 and observations. No field exclusions. These are serialized states, not every transient heap object. Import the other host's Q16 bytes into a fresh player in each direction and compare to both uninterrupted paths at Q16 through Q19.

|Career and seed|Exact direct including Q0|Node step ms|Chrome step ms|Node save ms|Chrome save ms|
|---|---:|---:|---:|---:|---:|
|PA D cautious 520219|33/33|394.5 / 1165.4|214.8 / 604.0|32.8 / 71.6|25.0 / 73.0|
|AZ R chaos 660239|33/33|215.1 / 657.7|129.6 / 454.8|28.2 / 54.8|25.2 / 38.6|
|WI D grassroots 739391|65/65|329.6 / 913.2|190.7 / 491.5|58.9 / 124.7|49.5 / 90.0|
|CO R cautious 818341 holdout|33/33|273.8 / 828.5|177.4 / 525.0|33.9 / 59.3|27.8 / 46.7|
|GA D chaos 928621 holdout|33/33|337.7 / 1196.5|194.0 / 558.1|37.1 / 63.6|31.8 / 57.6|

[CH28](../ch28/careers.json) to CH32 on the first three careers went from 0/131 to 131/131 direct, 6/6 imports retained and 0/18 to 18/18 continued checkpoints matching both paths. Overall 197/197 direct, 10/10 imports and 30/30 continued. Original office and election observations persist. Arizona follows the previous browser streams and departs from previous Node main RNG at Q25 and story RNG at Q32. Cross-host equality does not preserve every historical trajectory.

Median / p95 per advanced quarter, single runs on shared infrastructure. Historical PA, AZ, WI median steps were 120.7, 123, 141.5 ms Node and 62.3, 89.9, 84.7 ms browser. The slowdown blocks promotion. [Exploratory PA Node profile](profile.json) measured 2,009,962 sine calls. A per-function 4096-entry cache bypassing zero hit 1,705,285 of them. Median step fell from 384.5 to 165.3 ms, both arms matched 33/33 hashes. Fixed order and warmup confound this single pair. Cache excluded from parity runs. Next counterbalance order on both hosts with memory measurements before considering adoption.

[Independent reference](reference.json) uses mpmath 1.3.0 at 100 and 160 digits. Both summaries agree for 3,716 pairs, none over 0.5 ULP relative to spacing at the rounded reference. This is sampled, not a rounding proof. Trig rejects magnitudes above 2^60. Invalid inputs can throw. CH23 power limitations remain. Require different engines, independent holdouts, longer transfers and legacy routing before any migration.

[Gate control](gate.json) checks the canonical Git gate and both exact checkout digests, rejects mixed or edited bytes, then materializes the historical Windows gate bytes in a temporary copy of the pinned verifier inputs. The unchanged positive verifier passes and 45 mutations reach their expected assertion sites. Running historical CH23 directly on LF still fails its raw Windows receipt. This adapter neither reruns nor waives production acceptance.

## Reproduce

Use a full LF checkout with the base commit, repository Playwright and a trusted Chromium executable. Choose an absent output directory. Python with mpmath is only needed for the numerical control.

```sh
node --test docs/ch28/check.cjs tools/qa/ch32/check.cjs
node tools/qa/ch32/gate.cjs
python tools/qa/ch32/reference.py
CHROME=/path/to/chromium node docs/ch28/run.cjs ../fresh-ch32 --ch32
node tools/qa/ch32/profile.cjs --ch32
```

Compare result.json against careers.json by job, quarter, digest, stream and observations. Timings vary. Tests include dropped jobs and transfers, changed digests, lengths, RNG, duplicated observation, false equality, altered catalog, additional math site and native-function traps. Replaying remains necessary to detect coordinated fabrication of both sides.
