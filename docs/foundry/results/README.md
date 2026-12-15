# Foundry 01 measurements

**Decision** Keep the kit available for independent trials. No evidence yet of faster or better developer work. No design approval, release clearance or campaign gate waiver.

Base bb2565e98630fe09d45a91f805a30e91587cc55d. [Protocol](../protocol.md) committed at 043ca84a61ad38c610bbbadc590045abd86e9369. Discovery runner 114dbf8fb9d62e9a69a5471bb8fa638e48653f63. Capture and packaging runner 3df805fe96cacc26cae34c16dd86fd485ba5be42. The first integrated capture at 114dbf8f refused to issue a receipt because its own temporary mutex dirtied the checkout. The follow-up ignores only that mutex and adds a test. No change to scoring or runners. All paths below are relative to this directory.

## Discovery

[All 72 results](discovery.json) include first hit rank (0 if absent), expected files, output files, time and size. One sequential historical pass, Linux Node v24.24.0, 24 subjects per process. Literal matches rank subject tokens across source JS. Only the two briefs supply semantic context.

|Method|Recall @4|Precision @4|All expected paths|Mean characters|Elapsed ms|Peak RSS KiB|
|---|---:|---:|---:|---:|---:|---:|
|Literal|29.86%|11.46%|5/24|55|650|50,960|
|Stock brief|22.92%|9.38%|3/24|1,158|6,759|310,936|
|Foundry|24.31%|9.38%|3/24|1,386|4,882|329,404|

Foundry used 18,468 KiB more peak RSS than the stock brief. It added 228 characters on average, with no additional fully covered tasks. Warm caches and process order confound elapsed time. Do not infer a speedup. Cross-check file candidates with literal search. Freeze a fresh corpus before testing rank fusion or a smaller cached dependency map. No model comparison was run. The synthetic all-timeout scoring smoke covered 16 assignments and rejected a changed review record. Its counts are excluded from the benchmark.

## Visual task

[Gallery](election-proof/gallery.html) • [observations](election-proof/observations.json) • [manifest](election-proof/manifest.json). Open the gallery locally. Chromium 158.0.8127.0, Playwright 1.62.1, axe-core 4.14.1. Headless Linux, GPU disabled, offline, DPR 1. Ohio seed 42, primary, Elections C. #270 → #273. Five warmups, 17 forced layouts. The p95 is the maximum of this small sample. This measures synchronous render and layout, excluding compositor and physical display latency.

|Viewport|Changed pixels|Polling top px|Median ms|p95 ms|Post-GC JS heap bytes|
|---|---:|---:|---:|---:|---:|
|1280×720|18.03%|942 → 270|22.5 → 11.5|112.9 → 12.9|6085576 → 6036232|
|1440×900|26.06%|888 → 266|20.9 → 10.5|41.4 → 15.4|6087084 → 6035936|
|1920×1080|27.67%|876 → 270|21.4 → 13.5|27.9 → 17.4|6087024 → 6037616|
|2560×1600|27.47%|1179 → 363|21.6 → 10.9|24.4 → 13.1|6086804 → 6035996|

At 1280 the candidate fundraising control ends at 690 px against 649 px available. Keep polling high and move the funding action above the bar before considering adoption. Every case retained the same serialized career during inspection and allowed keyboard fundraising after focus. No console/page errors, network attempts or measured increases over 10%. Independent Pillow checks reproduced all four masks exactly. Axe reported no violations in the selected region and left contrast incomplete in every case. Check foreground/background pairs manually and test natural tab order. This fixture does not cover the entire career, Windows or long-term memory.

![Baseline](election-proof/base1280.png)
![Comparison](election-proof/head1280.png)

## Gameplay task

[Trace](law-tested/observations.json) • [manifest](law-tested/manifest.json). The historical legislative attribution error repeated twice as `SIG:lg-context-counts-federal(2 of 2)`. Removing the quarter advance and state enactment left new-game and enact-federal-laws sufficient. Both traces cleared on the historical correction. Federal enactments alone triggered the erroneous state-law count. This isolates an input to the defect, without proving every line of the fix or natural player progression. Separately, [#275](https://github.com/QuanKing20/Republic/pull/275) distinguishes a stale bot contest from visible gameplay. Q64 remains blocked.

## Recheck

Compare these SHA-256 values with the independently recorded ledger entries before inspection. From repository root copy both evidence folders unchanged into a fresh ignored qa-report/foundry directory. Do not overwrite previous runs. On Git Bash for an empty destination use

~~~sh
mkdir -p qa-report/foundry
cp -R docs/foundry/results/election-proof docs/foundry/results/law-tested qa-report/foundry/
node tools/foundry check-demo visual election-proof e324d125dcc2a53cc31d562f7820efa0b0c055f6ff6063eae8e596a27dfc4cf5
node tools/foundry check-demo defect law-tested e7cfe15e6cd5e840fc10da170cabf1b46957cee7444be603f47f02109bc43fc8
node --test --test-concurrency=1 tests/foundry.test.js tests/toolkit-foundation.test.js tests/qa-visual-core.test.js tests/qa-package-acceptance.test.js tests/qa-secret-scan.test.js
~~~

53 passed, 0 failed, 0 skipped. For a fresh reproduction run the demo commands with new IDs. Timings and receipts can change. The nine-entry atlas materialized locally. Ownership preflight verified the published writer at 114dbf8f. Internal packaging at 3df805fe yielded 588 runtime entries plus launcher and manifest. Independent ZIP inventory and all 588 hashes matched. Observed ZIP SHA-256 38da83acd8504bfafe18d370535216ecf42b6a1f086f7152ba71c78933388c42. The temporary game archive is excluded. This is structural evidence only.
