# CH23 — Isolated portable simulation corrections

Status: **experimental, not production**. Branch `freebuff/portable-simulation-corrections-1217`, base `f3e66b6a2978db147be4f3102128b3c028ed85ee` (#307/CH20 release; it includes #299/CH14 release `47532bf6b85f32ad98b27a8c618c9e0f8f332d93`). Claim marker `ff9c9f8aa891cbc363e5b64ddc5e3c1b1170a277`; owner `fb2-portable-corrections-1217`. No `src/`, existing save, frozen test, CH14/CH20 lab file, workflow or production file was edited. New files are only `tools/qa/ch23/`, `tools/qa/ch23-check.cjs` and `docs/ch23/`.

## What changed

- **Corrected rules module** `tools/qa/ch23/rules.cjs`: pure-JS double-double arithmetic, strict event identity/selection validation, and a synchronous SHA-256 with manual UTF-8. It is a UMD module: CommonJS in Node and `window.RepublicPortableRules` in a browser. It uses no Node builtin, no `require`, no async WebCrypto and no transcendental `Math` call.
- **Isolated CH23 VM adapter** `tools/qa/ch23/adapter.cjs`: loads the unchanged game for QA-only career runs, uses the corrected module, passes a stable press/shift event ID, and enforces the source exponent inventory fail-closed. CH14 remains untouched for comparison.
- **Focused evidence workers** in `tools/qa/ch23/`: independent arithmetic reference, selection/event probe, Chromium probe, full-state careers, continuation/import, performance, study orchestrator and validator. Regression checks are in `tools/qa/ch23-check.cjs`.

## Arithmetic results

Independent reference: Python 3.15.2 `Decimal` at precision 160; precision 100 cross-check agrees on every error statistic (`max 0.9083`, no value above 1 ULP under either precision). Corpus: the full CH20 3,892-pair set plus 13 added edge/negative-base pairs (3,905 total); supported finite normal outputs are scored. ULP is relative to the nearest reference float's spacing.

| Arm / set | Rows | Max ULP | p95 ULP | >0.5 ULP | >1 ULP |
|---|---:|---:|---:|---:|---:|
| CH14 portable, CH20 subset | 3,667 | 265.0629 | 11.9470 | 1,004 | 505 |
| Host `Math.pow`, CH20 subset (host-supported) | 3,783 | 0.9083 | 0.5499 (Node 24/26: 0.4784) | 292 | 0 |
| **CH23 corrected, CH20 subset** | **3,672** | **0.9083** | **0.4794** | **20** | **0** |
| **CH23 corrected, all supported in 3,905 corpus** | **3,685** | **0.9083** | **0.4792** | **20** | **0** |

- CH20's worst case `3.1779025153841164e307 ** 0.6` now returns `3.171643330282725e+184`, equal to host. The remaining worst case is random `5.223377877708924e+50 ** 0.4033362763002515 = 286015571209174600000` at 0.9083 ULP, equal to host on this sample.
- **New host finding:** the `Math.pow` result digest differs between Windows Node 22 and Node 24/26 on this corpus (Node 24 and 26 agree with each other); maxima and p95 are unchanged to the shown precision. The corrected CH23 digest and CH14 digest each match across all three runtimes; CH23 digest `606976c9…`, CH14 digest `48ea29f7…`.
- **Close boundary:** for `x=0.003`, `y=3`, CH23 and host give `x**y*0.02 = 5.4e-10`; CH14 gives `5.400000000000001e-10`. With draw `5.4e-10`, CH14 differs from host and CH23 matches host. This is a synthetic close-threshold fixture, not an observed career outcome.
- **Domain corrections:**
  - `power(-0, 3)` returns `-0`; `power(-0, 2)` and `power(-0, .5)` return `+0`; zero with a negative exponent throws `RangeError`.
  - Normal output boundaries now work: `maxNormal ** 1`, `minNormal ** 1`, `2 ** 1023`, `2 ** -1022`, `minNormal ** .5`. Outputs that are subnormal or overflow still throw `RangeError` (`2 ** -1023`, `.5 ** 1023`, `2 ** 1024`, `maxNormal ** 2`, `maxNormal ** 1.0001`, `minNormal ** 1.0001`).
  - Negative bases with integer exponents are supported (`(-2)**3=-8`, `(-2)**2=4`, `(-.5)**-3=-8`, `(-1)**1e308=1`); a negative base with a non-integer exponent throws `RangeError`.
  - Non-number inputs (strings, booleans, null, BigInt) throw `TypeError`; `x=1` returns 1 for any finite exponent (including `1e308`); `0**0=1`; NaN, Infinity and non-finite inputs throw `RangeError`.
  - The corrected kernel explicitly rejects finite exponents with `|y| > 1e19` for normal bases other than `1`, `-1` and signed zero with `RangeError("power output exponent")`; inside the tested corpus this only affects overflow/underflow paths. Subnormal outputs remain unsupported by design.

## Event identity and selection validation

- **Typed key domain:** `republic-portable-lottery/2` with canonical typed encoding (`n<safe integer>` or `s<utf16-length>:<string>`). There is no JSON serialization of `undefined`/`null`/`NaN` to a shared key. Press key: `[2, seed, "press", q, eventId]`. Shift key: `[2, seed, "staff", q, level, itemId, agencyId, eventId]`.
- **Strict validation:** `choice(rule, seed)` accepts only `portable`/`weighted` and a positive safe integer seed. `press(xs, q, eventId)` requires a non-negative safe integer quarter and a non-empty string stable event ID. `shift(..., level, itemId, agencyId, eventId)` requires a non-empty string level, non-empty string or safe integer item/agency IDs, and a non-empty string event ID. `undefined`, `null`, `NaN`, `Infinity`, strings for numeric fields, negative/float quarters, missing/empty IDs and invalid rules all fail closed.
- **Identity behavior:** repeating the same event ID and quarter repeats the same draw; distinct event IDs in the same quarter select independently; unrelated events do not perturb a keyed draw; roster order does not change output (canonical code-unit ID order). Press writes use stable `"int:"+q`; staffing uses stable `"stf:"+q+":"+item.id`.
- **Weights/count/roster:** IDs must be unique non-empty strings; weights must be non-negative safe integers; zero-weight entries are filtered before selecting. Empty roster and all-zero weight return `[]`; one positive plus zero weights with count 2 returns the positive entry only. `count` must be a non-negative safe integer; invalid counts throw instead of coercing or silently returning `[]`.
- **Ticket checks:** CH23 `ticket` matches an independent Node crypto implementation over the same encoded keys for totals 1, 3, 257, 2^31+1, 2^32−1 and 2^32. Half-open target boundaries for total 3 pick `a`, `b`, `c` at targets 0, 1, 2. For total 2^31+1, first word `2212818109` is at/above limit `2147483649`, counter 0 is rejected, counter 2 word `260488166` is accepted and matches modulo.
- Key vector words include: press ASCII `1878160041`, Unicode press `2527775359`, sole-surrogate press `2569075797`, numeric-edge press `637734817`, Unicode staffing `573529142`. Hash vectors match Node crypto and browser WebCrypto for ASCII, 55/56/64-byte padding boundaries, long input, Unicode, lone surrogate and control characters.

## Browser compatibility

- Both Chromium 159.0.8154.6 and 160.0.8195.19 load `rules.cjs` as a plain `<script>` with **no shim**. `window.require` and `window.module` are undefined, secure context and `crypto.subtle` are present, console and page errors are zero, and the corrected module exposes `ch23-rules/2`.
- The unchanged CH14 module fails to load in the same browser page with `ReferenceError: require is not defined` (negative control).
- Browser probe digest `2c40d7667f13f18752d19aabf684426893b620d577b3e0695fc8bdbc59b12372` is identical between Chromium 159 and 160 and equals the Node 22/24/26 probe digest. All power results, key digests/words, selection results, validation outcomes, boundaries, ticket/rejection checks and schedule behavior match Node exactly. Browser synchronous SHA-256 also matches WebCrypto `crypto.subtle.digest` over `TextEncoder` for all 9 hash vectors.
- **Encoding finding:** browser loading requires UTF-8 response headers or a UTF-8 document charset. An initial harness without `charset=utf-8` decoded Unicode script literals as Latin-1 and produced wrong Unicode keys/lengths. With UTF-8 headers/document meta the outputs match Node. Deployment must pin UTF-8 for script delivery.
- The full game adapter remains a Node `vm` harness; no full browser-integrated career run is claimed. The browser probe verifies the rules module itself, not the production game.

## Full-state careers and continuation

Preregistered jobs from CH20: cautious OH D seed 91733 and chaos TX R seed 104729, Q32, original player/actions unchanged. Full save digest is SHA-256 of complete `saveText()`.

| Job | Node 22/24/26 digest | Held / won | Main R | Story R |
|---|---|---|---:|---:|
| cautious OH D 91733 | `a74cca275ae7010750f6efeec18e3607af6787af9a21fcb1f6af35da78c3be65` | 0 / 1 | -203263330 | -1336227424 |
| chaos TX R 104729 | `5c9203d5dae37a79f2ae9a122f1fd3b397bcc87e88fc1612e9df9a8d26ea5e2e` | 1 / 4 | 1372809343 | 1237993593 |

All three Windows Node versions produced identical full save digests, outcomes, main R and story R for both jobs. Compared with CH20's `portable` arm: both full digests and both outcomes match the earlier election totals/wins/losses; seed 91733 also keeps main/story R, while seed 104729 changes main R from `-330874076` to `1372809343` with story unchanged. The digest changes are expected because corrected arithmetic changes floating values; this is not a claim that corrected saves load into unmodified production code.

**Continuation/import:** Q14 seed 91733 corrected `portable/2` fixture save hash `1ddffaf41a2c307b80a0527529d6f6d7a344caded3ba5a88aac697abbd460712` (`1,882,937` bytes) is identical when made on Node 22 and Node 26; detached metadata records no host runtime and the same implementation hash. All four resumes (22→22, 26→26, 22→26, 26→22) loaded the bytes exactly, reproduced direct Q15–Q17 save hashes `a40b6120…`, `1810041a…`, `6bb526bb…`, and refused a byte-tampered copy with `wrong bytes`. Metadata is detached and unauthenticated; it detects mismatches, not an attacker who replaces bytes, metadata and receipt together (the CH20 trust limitation remains).

## Inventory, performance, frozen acceptance

- **Fail-closed inventory:** the CH23 adapter requires exactly 30 `Math.pow(` sites in 8 files (`alliance` 1, `art` 1, `courts` 1, `energy` 3, `justice` 19, `office` 2, `politics` 2, `stories` 1) and exactly 7 `**` sites in 4 files (`economy` 1, `econ` 2, `sim` 1, `policy` 3). A changed/unknown count or missing site throws instead of silently rewriting or falling back. Remaining non-portable `Math.*` calls outside these replacements are not covered by the VM adapter; they remain a separate integration limitation.
- **Performance diagnostic** (120,000 predefined power calls and 5,000 press+shift events, five alternating repeats, one Windows host; no game-level claim):

| Median ms | Node 22 | Node 24 | Node 26 |
|---|---:|---:|---:|
| CH23 power | 147.8 | 144.2 | 119.0 |
| CH14 power | 14.2 | 15.2 | 14.4 |
| Host `Math.pow` | 4.6 | 2.5 | 2.1 |
| CH23 selection | 102.2 | 98.7 | 85.7 |
| CH14 schedule | 5.5 | 5.1 | 5.1 |

  CH23 double-double power is roughly 10× CH14 power and much slower than host in this microbenchmark; pure-JS SHA selection is roughly 15× the schedule diagnostic. Checksums match across engines. Career wall times were about 2.3 s per job on Node 22, 1.7 s on Node 24 and 1.5–1.6 s on Node 26 on this host; no speedup is claimed.
- **Frozen gates/source:** protected paths have no diff from base `f3e66b6a…`; gate hashes are unchanged (raw `923189ea…`, LF `742abca3…`). Node 22 holdout gate exits 1 with 3 pass/1 fail; Node 26 exits 0 with 4 pass/0 fail, the same baseline as CH20. Logs are in `docs/ch23/baseline/`. No original save or frozen test was modified.

## Limitations

1. Only two Q32 careers and 64-bit seeds are run; no balance, long-career, Q64 or multi-decade continuation claim.
2. Arithmetic ULP bounds cover the listed 3,905-pair corpus and finite normal outputs. Negative bases with non-integer exponents, subnormal outputs, non-finite inputs and normal bases with `|y| > 1e19` outside the `1`, `-1`, zero cases are explicit errors, not supported JS `Math.pow` semantics.
3. Browser verification is module-level (rules, hash vectors, selections, validation) on Windows Chromium 159/160, not a full browser game career; the VM adapter and full source replacement remain Node-only.
4. Performance is a single-machine diagnostic; corrected power is intentionally more expensive than CH14 and host.
5. CH23 metadata is detached and unauthenticated. Existing production saves and the frozen gate were intentionally not changed.
6. Host `Math.pow` itself differed across Node 22 versus 24/26 on the corpus; this reinforces portable arithmetic, but CH23 does not qualify the remaining `Math.log/exp/sin/cos/tanh/...` sites.

## Exact recommendations

1. **Do not promote CH14 as-is.** Keep CH14 untouched for history and adopt the CH23 design only after independent review.
2. **Use the corrected arithmetic kernel or a reviewed fixed-math library** for all source exponent sites; preserve the full-domain accuracy contract, explicit type/value errors, signed-zero behavior and normal-output boundaries. Run the independent Decimal corpus and close-threshold cases in CI.
3. **Adopt typed event keys and strict validation.** Require stable event IDs for press/staffing, reject null/undefined/NaN/Infinity and wrong types, filter zero weights explicitly, validate counts/seeds/levels/IDs, and version the key domain. Never reuse `lottery1` keys for new rules.
4. **Ship synchronous browser SHA-256/UTF-8 vectors.** Pin UTF-8 script delivery, expose a browser-loadable module with no `require`, and add browser save/load equality tests before claiming portability. Do not call WebCrypto asynchronously inside simulation decisions.
5. **Make exponent/Math inventory fail-closed** in any integration: exact counts and per-file allowlists for `Math.pow` and `**`, explicit replacement for all remaining non-portable `Math.*` functions or a documented limitation. Fail on unknown sites.
6. **Keep compatibility schedules clearly scoped** to Node 22/24 probes; enforce the `<64` limit with a clear `RangeError`; do not use them for portable new games.
7. **Keep provenance and migration conservative:** detached metadata for experiments, authenticated metadata only with an explicit trusted channel, never automatic migration, preserve original saves and frozen gates; fix CH20's Windows CRLF check separately without weakening raw integrity.
8. **Run a dedicated performance study** before any production choice; CH23 correctness costs measurable time on this machine.

## Reproduction and evidence

```bash
node --test tools/qa/ch23-check.cjs

node tools/qa/ch23/study.cjs --out=C:/Users/dquan/AppData/Local/Temp/ch23/repro \
  --node22=C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe \
  --node24=C:/Users/dquan/AppData/Local/npm-cache/_npx/387698761821791d/node_modules/node/bin/node.exe \
  --node26="C:/Program Files/nodejs/node.exe" \
  --chromium159=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe \
  --chromium160=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe \
  --playwright=C:/Users/dquan/AppData/Local/Temp/pw166/node_modules
```

The output directory must not exist. The study runs accuracy, selection, careers and performance on Node 22/24/26, cross-host continuation fixtures, Chromium 159/160 probes, and frozen holdout gates on Node 22/26. `docs/ch23/results.json` is the compact published evidence; `docs/ch23/check.log` records the 5-test check with 45 mutation negative controls; `docs/ch23/baseline/gate22.log` and `gate26.log` are unchanged gate logs. Runtime binary paths and SHA-256 values are recorded in `results.json`.
