# CH28 · Browser qualification of portable/2

**Reject cross-runtime equality for #310.** Keep the experiment isolated. [Preregistered](https://github.com/QuanKing20/Republic/issues/65#issuecomment-7799214553) three new careers before running. No exclusions. I authored the CH14 ancestor. This reviews FB2's CH23 changes and does not independently certify my own work.

Tested #310 at 470e1b9d7a750372121e936b2ffa46a0167bdaea on Linux x64, Node 24.24.0 (V8 13.6.233.17-node.66), Playwright 1.62.1 and offline headless Chromium 158.0.8127.0. [Exact measured driver and raw evidence](https://github.com/QuanKing20/Republic/tree/9b9fad7f0749c734cee33a4328e80f485c9146de/docs/ch28). Later exports let trace.cjs reuse that driver. Source, assets, tests and tools matched #310. No production migration, acceptance gate change, or edits to player storage.

## [Careers and continuation](careers.json)

|State / party / strategy|Seed|Final quarter|Exact saves including Q0|First unequal byte at Q0, zero-based|First unequal stream|Bot wins / losses|
|---|---:|---:|---:|---:|---|---:|
|PA D cautious|520219|32|0/33|3616|none|0 / 1|
|AZ R chaos|660239|32|0/33|9858|main Q25, story Q32|4 / 0|
|WI D grassroots|739391|64|0/65|15655|none|6 / 0|

The direct runs agreed on observed office and player election records at all 131 checkpoints. WI first held office at Q15 after a citizen start. Its first Bot-recorded win was Q23. Treat those election counts as incomplete. These records cannot establish identical politics or balance. No exact save matched. Each comparison used Buffer.equals on UTF-8 saveText output, retaining byte counts, SHA-256, streams, timing and first mismatches. No field was stripped or rounded for acceptance. Raw save strings remain ephemeral.

Each host independently executed the existing Bot and natural strategy using the same options as career-bench. The Node harness used CH23 create. The browser ran the actual index, main, game scripts and assets in a disposable offline file page. A downstream VM hook captured CH23's transformed scripts after its inventory checks (30 pow sites, seven exponent operators and two selectors, 14 changed files). These scripts replaced only temporary copies, with the UMD module and per-job selectors installed before page scripts. Both hosts used the normal Bot render suppression after newGame, game actions and tick(1). This tests the full simulation, not mouse interactions, autosave, packed storage, or rendering throughput. Use only vetted scripts. The browser bridge executes trusted Bot code with data bound separately. No resume data is interpreted as source.

**Transfer:** At Q16 each side imported the other side's string in a fresh game under the same experimental rule and seed. All six reserialized exactly against the source. All 18 subsequent comparisons at Q17–19 differed from uninterrupted source bytes. Both RNG streams still agreed over those steps. A fresh Bot lacks lastEn, so both Arizona resumes report the same 2030 Q15 win again at Q17. Office is unchanged. Count that as an observer problem. Seed the observer cursor from the imported event before scoring future resumed elections. These are portable-to-portable transfers only. Rule identity and seed were supplied externally. A save alone cannot authorize migration.

## Causal evidence

1. [Initial state](diagnosis.json). The first serialized difference in each job is household hardship at src/econ.js:94–95. PA used x = 3.856861479263923. Math.exp returned 47.316613909230355 in Node and 47.31661390923035 in Chromium. The resulting 1/(1+exp(x)) exactly predicts the two recorded values. Changing just that argument's result in a fresh Node VM corrected the field. Replaying Chromium exp values for the same inputs reproduced all three browser Q0 hashes with zero missing exp calls. Log alone preserved the Node hashes. This identifies the cause of the first unequal saved field, not the first differing instruction executed.
2. [Arizona follow-up](trace.json). The same switched exp operation alone matched only Q0. At Q25 main RNG displacement corresponds to 36 fewer draws in Chromium modulo the util.js increment, without a draw-count claim. Replaying only Chromium sin values for matching inputs preserved both RNG streams through Q32 but matched zero complete hashes. Inspect the sine-backed hn in src/politics.js:14 and its many callers. This experiment does not isolate a single branch or prove that all trig calls matter. Other native functions still differ, including tanh.
3. [Catalog control](assets.json). With matched native results the sampled Q1 and Q25 residual was G.pf. The browser loads assets/portraits/index.js before pface.js. tests/harness.js omits it. sxTick0 calls pfAssign, which stores assignments only when the library is present. Adding that catalog alone matched 0/33. Supplying it plus Chromium results for exp, log, log10 and sin matched 33/33 Arizona browser hashes, including all stream checks, with zero missing table lookups. The seven-function arm also matched. For each trace the instrumented browser first had to reproduce every original browser hash. Replayed values came from that browser run, never from a portable algorithm. No matching arm establishes general equality. The table experiments are restricted to AZ.

## Timing and limits

Median / nearest-rank p95 milliseconds over Q1 through final quarter, single paired pass. Step includes strategy, tick and Bot observations. Serialization is measured separately. Browser transport, startup, pair analysis and disk writes are excluded. Different VM boundaries and timers confound host speed comparisons. No performance improvement is inferred.

|Job|Node step|Chromium step|Node serialize|Chromium serialize|
|---|---:|---:|---:|---:|
|PA|120.7 / 283.7|62.3 / 192.8|27.4 / 38.7|23.4 / 42.9|
|AZ|123.0 / 239.8|89.9 / 166.1|33.0 / 113.0|28.3 / 52.2|
|WI|141.5 / 272.4|84.7 / 139.1|41.7 / 68.8|43.1 / 77.3|

CH23 power correctly preserved signed zero and tested normal limits. It rejects fractional powers of negative bases, overflow, subnormal outputs and nonzero subnormal bases even where the result would be normal (square root of Number.MIN_VALUE). Its sampled accuracy does not imply correctly rounded math everywhere. Other Math functions and asset initialization remain outside the adapter's power inventory.

The unchanged CH23 suite passed **4/5** on LF. validate.cjs:17 compares the recorded Windows raw holdout hash against local bytes. Both normalized hashes match. Reconstructing only that file's CRLF representation in an isolated copy produced the recorded raw hash and **5/5**. See diagnosis.json. The original mutation test accepts any throw, so on LF the preexisting hash error can mask an unrelated mutation. Verify the unmodified positive fixture first, authenticate raw bytes against the relevant artifact, compare a separately pinned canonical source digest for checkout portability and assert each mutation's reason. Do not change the frozen gate.

## Next isolated work

Load identical version-pinned catalogs in both harnesses. Add cross-host goldens for the household and hn inputs. Specify portable exp/log/log10 and version the keyed noise function separately, then measure political drift before considering any change. Check tanh and remaining native calls across more engines. Repeat these seeds and fresh holdouts with original byte checks, migration controls and a separate observer cursor. Keep existing production rules and save schema untouched.

## Reproduce

Run from a trusted clean review checkout with Playwright available and CHROME set to a trusted Chromium executable. Use a fresh output directory. The direct command writes results and exits 1 when equality fails. Verify every scheduled row exists without an error before diagnosing. The trace commands are pinned to the reported runtime outputs. Different browser versions may fail reproduction.

~~~sh
node tools/qa/ch23-check.cjs
node docs/ch28/run.cjs ../ch28-new
node docs/ch28/diagnose.cjs ../ch28-new/result.json
node docs/ch28/trace.cjs
node docs/ch28/trace.cjs --assets
node --test docs/ch28/check.cjs
~~~

The nine local evidence checks validate the observed rejection, including seven corruption controls. They do not certify determinism. No hosted career pass is claimed.
