# Republic desktop release decision · December 12, 2026

**Hold the public release.** Keep [#204](https://github.com/QuanKing20/Republic/pull/204) frozen. Review the [#205 delta](https://github.com/QuanKing20/Republic/compare/7bcdea6c06f2eafc04cd1d395e71b2c377547e8b...82aab164c07a024e449bc9411fe2687df0cf29af) independently. No merge, distribution, default change, mobile or Courts work is authorized here.

| Priority | Finding | Decision |
|---|---|---|
| P1 · player data | Selecting a file from the career drawer silently replaced the active Ohio career with California. A late validation failure cleared draft text and menu state. | Fixed in #205. Require cancellation, invalid import and retry coverage on the final release build. |
| P1 · release evidence | Hosted Windows tests exercise PowerShell and the QA launcher. The Windows archive, extraction and Edge restart remain unverified. The signed-out Security page returned 404. | Require native package proof and reconcile active GitHub alerts against the selected revision before distribution. |
| P1 · developer tools | Six exact Python package versions matched published advisories, including four in the optional GPU set. | Keep unreviewed model or artwork inputs out of those environments. Test replacement pins separately. No demonstrated path into the offline player. |
| P2 · build integrity | Building in a disposable directory erased a sibling output. The archive copied unrelated file types. The browser gate missed failed file requests. | #205 scopes cleanup to Republic and its ZIP, rejects unexpected types and symlinks in copied trees and observes network attempts, WebSockets and failed requests. Staging is still advisable as a failed build can remove the prior Republic output. |
| P2 · CI | Floating Playwright resolved to 1.66.0 while integration selected 1.65.2. | Review the separate lock patch. Test its own revision before adoption. |
| P3 · maintenance | Nine large modules and tracked GPU bytecode. | Keep the cache out of packaging. Remove it in a tooling cleanup. Module length alone establishes no security defect. |

## Provenance

| Role | Git revision |
|---|---|
| Integrated base | f933a28c250175a2d8c5ee59f637806b294396a9 |
| Frozen #204 | 7bcdea6c06f2eafc04cd1d395e71b2c377547e8b |
| Isolated source | 284ddfff2af35bb57d69c0b3e061187fc7664302 |
| #205 with regenerated Executive and governor evidence | 82aab164c07a024e449bc9411fe2687df0cf29af |
| Hosted #205 combined checkout | 382cb569e4f207809a6516b50d6db327ae8baf27 |

The combined checkout and #205 head share tree 2e67af7a6bf993136692a81435cc22f9fad6b427. Frozen head and its combined checkout also match by tree. [Revision details and six hosted careers](revisions.json) · [#204 integration proof](integration-204.json) · [Hosted workflow evidence](hosted.md).

## Save, rendering and offline results

[71 focused checks](focused.txt) passed across two runs. Four new import checks failed against #204 first. A disposable build fixture also lost dist/sibling. The replacement path now shares a reader, rejects files above **96 MiB before reading**, reports read errors and ignores detached or superseded reads. The limit applies to file bytes and can reject unusually large external exports. Slot packing and schema version 11 are unchanged. No exhaustive validation of every nested game field or arbitrary input is implied.

[17 malformed inputs](imports.txt) preserved serialized state, draft and menu. Two reserved-key cases verified filtering and literal punctuation in the confirmation label. The reviewed paths include the escaped player and slot names in askH, import errors in loadH and file-name toasts in render0. The repository audit identifies eight dynamic rendering modules, including deliberate markup. These remain review surfaces. No executable injection was established by these checks. No player network call was found in the reviewed request APIs. A macro source comment and an embedded SVG namespace do not initiate fetches.

The [archive checks](packages.json) retained failures. Chromium and Firefox passed file startup and identical eight-quarter restart on #204 and the candidate. WebKit initially lacked Linux libraries. With those provided, Playwright offline mode failed even on a standalone local title page. The same control loaded with offline mode off. The [alternate test](desktop.cjs) blocked HTTP(S) in WebKit and monitored WebSockets. It used the matching distribution directory, real file inputs and programmatic career setup. It confirmed cancel, malformed input, retry with a valid second career, all 514 WebP decodes and byte-identical save text after eight quarters and browser restart. [Raw outcomes](desktop.jsonl) show no observed external requests or page errors. WebKit interception is narrower than OS network isolation.

| Engine on Linux at 1440 × 900 | Network control | Confirmation screenshot |
|---|---|---|
| Chromium 149.0.7827.0 | Offline | [Chromium](chromium-confirm.png) |
| Firefox 153.0 | Offline | [Firefox](firefox-confirm.png) |
| WebKit 26.5 | HTTP(S) aborted | [WebKit](webkit-confirm.png) |

Node and OS extraction agreed on all 588 files in a path with spaces and a non-ASCII character. All 593 ZIP entries had distinct case-folded paths. All 587 source-backed files matched candidate bytes. Only src/menu.js and src/sim.js changed between the two file manifests. No portrait, Executive, Legislature or Courts assets changed. ZIP timestamps may differ on rebuild. Compare file hashes.

- #204 ZIP SHA-256 42848b19d91b54c770dc97f2d6ff020999c7b9a56f2b5a3da6ab2bf7a65f8984
- Candidate ZIP SHA-256 0fa52f4708a58ad1fb77b14b8558135b5fd04df58e0d656d71b1a1c4f475e14f

## Security triage

The [historical JS job](https://github.com/QuanKing20/Republic/actions/runs/47762191667/job/146439022700) listed 52 results in 26 QA files. All 26 changed since that checkout. [Earlier corrective commit](https://github.com/QuanKing20/Republic/commit/15094e94226928c41be1c8460806993cf24ac25b) and current samples show the following distinctions.

- 42 code construction findings concerned test or tooling boundaries. The harness now supports a separate JSON data binding. This reduces risk for untrusted data. It does not make arbitrary QA code safe.
- Seven incomplete text cleanups and one double escape concerned diagnostics. Current htmlToText performs single-pass extraction. It is unsuitable as a display sanitizer.
- One host fingerprint used a weak algorithm. It was an identifier outside an authentication path and now uses SHA-256. One tag-filter result concerned a test assertion that now checks broader forms. Neither is evidence of player compromise.

Both PRs emitted zero CodeQL results for JS and Python using the default suite. PR logs lack full file coverage and exclude legacy, assets, generated QA reports, node_modules and test fixtures. No live alert was dismissed. The 32 repository audit items on #204 comprise 13 install heuristics, one absent lock, eight HTML review prompts, nine large modules and one cache. The install heuristic also flags exact direct pins. Ten workflows contain floating Playwright installs.

The PR scanner checks tracked files. Separately, the repository scanner covered [824 candidate commits](candidate-history.txt) and [538 fetched refs with 2,469 unique commits](all-refs.txt). Zero outstanding matches across 670 candidate nonbinary files and scanned history. Three pre-existing exceptions applied only in the broader run. These pattern checks exclude binary content.

## Dependency actions

The player has no runtime npm dependencies. Clean npm audits for [Playwright 1.65.2](playwright-audit.json) and [floating graphics tools](floating-audit.json) reported zero vulnerabilities for the [resolved samples](qa-versions.json). This does not attest every past runner.

1. [QA lock patch](qa-lock.patch) changes 24 install steps in 13 workflows and adds development-only pins, a lock and [two passing drift tests](lock-tests.txt). Clean npm ci with scripts disabled, local CLI version and [audit](locked-audit.json) passed. The historical pilot already uses npm ci on its own ref. Workflow changes are unapplied and require hosted checks.
2. [Image tooling patch](image-pins.patch) replaces Pillow 12.3.0 and CairoSVG 2.8.2 with 13.0.0 and 2.9.1 for art preview. [Python 3.12 pixel gate](pixel.txt) rejected all 45 negative fixtures, accepted 12 painted fixtures and found four originals. [Nine installed packages](visual-dependencies.json) returned no PyPI records in this isolated set. Pillow warns about getdata deprecation. Neural model execution and hosted integration remain unverified.
3. [PyPI release records](pins.json) cover exact pins in GPU requirements and workflow pip installs. Torch 2.7.1, Transformers 4.52.4, Diffusers 0.33.1 and Accelerate 1.7.0 also matched. Torch and Transformers overlap with a conditional neural QA workflow that pins model revision, requests safetensors and disables remote code. Treat these matches as developer-environment review items. Rebuild and test the full compatible set before adopting upgrades. GPU hardware, local Windows freezes, floating ranges and CUDA-specific wheel contents were not verified. Records can alias the same CVE. [PyPI JSON API](https://docs.pypi.org/api/json/) · [query script](pins.py).

## Reproduce and close

Use a clean checkout of #205 and copy this evidence folder outside it. With Playwright available to Node and desktop engines installed, run from the checkout root.

~~~sh
node --test tests/release-import.test.js tests/release-package.test.js tests/import-confirmation.test.js tests/packhard.test.js
node tools/qa/package-acceptance.js --build --os-extract --browsers=chromium,firefox
node /path/to/evidence/import-matrix.cjs
node /path/to/evidence/desktop.cjs
~~~

On a Windows desktop run the repository's scripts/windows/accept-package.ps1 with -Browsers "msedge,chromium" and compare its file hashes with packages.json under release-final.files. Confirm the native ZIP and save restart. Record the exact head and archive digest. Reconcile repository alerts with authorized access. For isolated dependency review, apply qa-lock.patch then image-pins.patch on a separate checkout, run npm ci --ignore-scripts, npm audit, node --test tests/qa-tool-lock.test.js and the strict pixel gate. Hold changes for independent review and exact hosted gates. No patches in this evidence folder activate workflows.
