# Independent patch and acceptance review, 2026-12-15

Branch `claude/desktop-patch-review-1215`, from `6856d2a7fb6814ea4989ae018394552626c5c4cb` (the #259 release). Review only: no production file, weight, save shape, asset or other agent's branch was changed; `PCX` stays absent and off; no political experiment or simulation was run; hosted CI was not awaited. Scratch worktrees (merges, mutations) lived outside the repository and were discarded.

Heads read: security `8fcfdfaf` (branch `work/consolidated-security-1214`, released at `6472d12e`); regression `4447f299` (branch `freebuff/consolidated-regression-1214`, released at `27a36e85`); #259 `6856d2a7`; #260 `dafb5d28`; #261 `0cc22c4e`. #260 was written by a Claude thread of this project, so it is context only and is **not approved here**.

## Verdict

| Item | Verdict |
|---|---|
| Work security correction `8fcfdfaf` | **Accept as a test-hardening patch; four residual gaps** (below). Enforcement code is unchanged, and the strengthened tests do fail on the mutants that matter. |
| Freebuff 1 regression correction `4447f299` | **Accept.** The hosted failure reproduces on the old test and is gone on the new one; the production revision check is untouched and both negative controls fail when the check is removed. |
| The two patches together | Disjoint code files; merge clean with each other and with #261. They conflict with #260/#261 only in append-only `DEVELOPMENT.md` / `docs/CHECKPOINT.*`. |

## What each patch actually changes

`8fcfdfaf` (3 files, no `src/`): `tests/artwork-lab-gallery.test.js` replaces a regex built in a template literal (`\.` inside a template string is just `.`, so the dots matched any character) with `output.includes(...)`; `tests/visual-studio.test.js` adds `runIsolation()`, which asserts the served wrapper is byte-identical to `<script data-studio-isolation>(<studioIsolate>)(window);</script>` and then runs that same body, replacing a `replace(/<\/?script[^>]*>/g, "")` that would have run whatever was left after stripping tags; `tools/dev/bench-brief.js` clips by code point first and then entity-encodes Markdown-significant characters, so a preview can no longer split an entity or a surrogate pair.

`4447f299` (3 files plus the checkpoint rows): the temporary repository in `tests/ci-simulation-plan.test.js` inherited `GITHUB_SHA` from the outer workflow, so `contract()` compared two unrelated repositories. The test now runs `contract()` as a hosted checkout of the fixture's own HEAD, restores the environment in `finally`, and adds a wrong-revision and a dirty-tree control.

## Evidence (all run locally on scratch trees)

1. **Focused tests on the combination** (`8fcfdfa` + `4447f29`, clean merge): `visual-studio`, `artwork-lab-gallery`, `ci-simulation-plan` — 46/46 pass.
2. **Hosted failure reproduced.** With `GITHUB_ACTIONS=true GITHUB_SHA=<unrelated sha>`: the security tree (old plan test) fails with `Checkout differs from workflow revision` (6 pass, 1 fail); the combined tree passes 7/7 under the same environment.
3. **Mutation controls** (one edit at a time, scratch copy, then reverted):

| Mutant | Result |
|---|---|
| `localStorage` replacement faked as successful | caught (2 fail) |
| served wrapper changed `(window)` to `(globalThis)` | caught (3 fail) |
| shim not injected by `scenePage` | caught (2 fail) |
| `document.cookie` replacement skipped | caught (3 fail) |
| `Content-Security-Policy: sandbox` removed / `allow-same-origin` added on the scene route | caught (1 fail each) |
| `GITHUB_SHA` revision check removed from `contract()` | caught (1 fail) |
| clean-checkout check removed from `contract()` | caught (1 fail) |
| `indexedDB` replacement skipped | **survives** |
| `caches` replacement skipped | **survives** |
| studio iframe `sandbox="allow-scripts"` changed to add `allow-same-origin` | **survives** |
| `bench-brief` entity encoding removed | **survives** (no test) |

4. **Combined #261 + both patches, full `npm test`**: see the last section.

## Confirmed weaknesses and targeted corrections

Severity is for the studio/QA tooling, not for the shipped game. None is a game, save or election-weight defect.

**W1 (medium). The strengthened shim test cannot see two of the three durable stores.** The fixture `win` has no `indexedDB` or `caches`, so "replace with `undefined`" and "leave alone" look identical. A mutant that skips `indexedDB` or `caches` passes. Correction (tests only): give the fake window real sentinel objects for `indexedDB`, `caches` and `navigator.storage`, and assert each reads `undefined` after the shim; also assert `ok.*` is false when a property is non-configurable (the existing `localStorage` case already does this).

**W2 (low to medium). The iframe `sandbox` attribute is unpinned.** The route's CSP `sandbox allow-scripts` header is tested and holds, so the scene page is still opaque-origin, but the studio page's own `<iframe sandbox="allow-scripts">` can gain `allow-same-origin` without a test failing. Correction: one assertion on the built studio HTML that the attribute equals `allow-scripts` exactly.

**W3 (low). `bench-brief.js` has no test, and the encoding is incomplete.** `@name`, `#123`, bare URLs and `"` pass through unencoded, so a commit subject from another author can still notify a user or autolink once the table is pasted into GitHub; the `Expected` and `depmap top 4` cells (file paths) are not encoded at all, so a `|` in a path breaks the row. Correction: extract `taskPreview` to a small exported helper, encode `@`, `#`, `:` after `http`/`https`, `"` and `/`-adjacent autolinks the same way as the other characters (or reuse `cell()` from `tools/checkpoint.js`), run every cell through it, and add a table-driven test with `|`, `@x`, `#1`, a URL, an emoji at the 72nd code point, and `\r\n`.

**W4 (low, latent). `scenePage` builds HTML with `String.replace(regex, string)`.** A `$&`, `` $` ``, `$'` or `$$` in any future scene script or in the shim would be expanded by `replace` and silently corrupt the served page. Today none of the 17 scene scripts or the shim contains one (checked), so this is not exploitable now. Correction: use a function replacer (`() => text`) in both calls, plus a test that injects a script containing `$&`.

**W5 (low). The shim's pass/fail flag ignores `cookie`, `caches` and `navigator.storage`.** `core` covers only `localStorage`, `sessionStorage` and `indexedDB`; a failed cookie replacement leaves `studioStorage="isolated"`. The two sandboxes are the real backstop, so this is defence in depth only. Correction: include `cookie` in the flag, or document in the header comment why the three are enough.

## Overlooked integration risks

1. **Two lanes forked from `6856d2a`; neither contains the other.** Nothing is lost if the owner merges one after the other, but a candidate that has not been assembled has never had its tests run. This review assembled it in scratch (below); the owner needs one real combined branch before any merge.
2. **Append-only ledger conflicts.** The regression branch's `DEVELOPMENT.md` conflicts with #261 (and its `DEVELOPMENT.md`/`docs/CHECKPOINT.*` with #260). Resolve by keeping both sides in time order, then `node tools/checkpoint.js --verify`; never take one side.
3. **The security patch touches only tests and one dev tool, so it does not change what ships**; any claim that "studio isolation is now verified" should be limited to the cases in the mutation table. Do not describe W1-W2 stores as covered.
4. **Hosted environment is the only place the plan test's original defect appeared.** The fix is verified by simulating the Actions variables, not by a hosted run (not awaited by instruction). The first hosted run on the combined candidate remains the missing acceptance evidence.
5. **133-case timing profile is still partial (109).** Unchanged by these patches and now labelled `partial`; the first complete hosted run should refresh it via `tools/ci/ingest-simulation.js`, not a local simulation.
6. **Nothing here exercises the PCX flag**; it stays absent. #260's `runAnswer` change is separate and needs its own independent approval (not given here; its author is a Claude thread of this project).

## Missing acceptance evidence

- A hosted run of the combined candidate (security + regression + #261): not available.
- Real Chromium capture of the studio page after the shim change (the patch is test-only, so none is required, but the sandbox attribute in W2 is visible only there).
- A hosted-environment run of the *whole* suite, not only `ci-simulation-plan`, to prove no other test inherits `GITHUB_SHA`/`GITHUB_ACTIONS` (a grep found only `tests/ci-simulation-plan.test.js` and a fixture string in `tests/qa-secret-scan.test.js`, so the risk looks contained but is unproven).

## Existing political findings (re-read, nothing re-run)

Re-read: consolidation review (#258), election-balance review, career-coverage audit, campaign-lifecycle review. Consistent with one another and with the code paths cited. Still open, unchanged by this review:

- **21.4% contested-primary share and the retirement share are still not read at the source** (Ballotpedia pages return empty to automated fetch). Every figure built on them (PCX calibration, the "15-30% contested" acceptance band) is provisional.
- **Safe-seat primary gap:** the player's primary challenge is a pure hash of a constant id, so the same years challenge every game; 0 of 77 incumbent State House contests had a challenger. Remedy proposals in the election-balance review (named terms, off by default, measured before and after) remain the right route; PCX on a challenger-quality knob, as #260's analysis shows, tunes the wrong variable.
- **Pooled PCX primary loss 25.6% (23/90, interval 17.7-35.4)** is consistent with about 16% only through the legislator arm; do not tune on the pooled number.
- **Untested guard in #260's neighborhood:** declining a comeback while holding a nomination (consolidation review section 3) is addressed by #260's tests but #260 is not approved here.

Nothing in this review changes a political weight, and nothing recommends enabling PCX.

## Recommended order

1. Owner (or ChatGPT under the independent-review policy) merges the two patches onto one new combined branch from `6856d2a`, resolving ledgers by union; apply W1, W2, W4 as test-only follow-ups; W3 as a tool-and-test change.
2. One hosted run of that candidate; refresh the 133-case profile from it.
3. Independent approval of #260 by someone other than the thread that wrote it.
4. Owner reads the two Ballotpedia pages and records the three numbers.

## Combined-candidate result

Scratch merge of #261 (`0cc22c4e`) + security `8fcfdfaf` + regression `4447f299` (code merges clean; `DEVELOPMENT.md` conflict resolved by union): full `npm test` = **1,717 tests, 1,717 pass, 0 fail, 0 skipped**, exit 0, 14 m 19 s on a shared 2-3 core machine, with the hosted-environment variables **not** set. This is local evidence only, not a hosted run.
