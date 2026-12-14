# Republic desktop release audit · December 13, 2026 (Central)

**Reject promotion of [#229 at e6448746](https://github.com/QuanKing20/Republic/tree/e6448746f8243bcb089adda6811e705351b60d1c).** A valid Nebraska career can get an empty confirmation chamber. A damaged optional ledger can replace a working career and break the next quarter. An acceptance run can go green without opening a single member dossier.

**Recommend [#232 at 9dccaf98](https://github.com/QuanKing20/Republic/pull/232) for controlled internal desktop playtesting. Hold public release.** My isolated [#230](https://github.com/QuanKing20/Republic/pull/230) was superseded after another lane carried the changes into #232. Its failed regression remains in the record. No merge, release, installation change or GPU qualification is part of this audit.

[Hosted runs and job IDs](hosted.json) · [Independent tests, scans and archive hashes](independent.json) · [100 open PR heads](open-prs.json). The supporting JSON records a snapshot. Later branch changes require a fresh comparison.

## Provenance and gates

| Subject | Head | GitHub PR checkout | Verified identical tree |
|---|---|---|---|
| #229 requested | e6448746f8243bcb089adda6811e705351b60d1c | fdf6a5dae34be8ec8e5478a26fe1f4e1ca1c9ede | 74290344537108eec5455de6068d54f6b7159ce2 |
| #230 isolated changes | 18ef015d25cfb97781b7cecbd10bdbfd72d9b6e9 | 0d5af565407117fffd8a70344e7435fa8c9c40ca | 5f73362000cac41fd69b78a6d4b508ffc749a164 |
| #232 successor | 9dccaf9804889ff7435fab5d28c3b77e0018c1d8 | 57992b40a3e9bae4f868c327f66612d02a7c90e8 | 0887678e26114e6dcb768ea25bc76344d940c663 |

The requested tree changed 20 paths against #227 d3a74d64ac741e4bf9cf41ed10519d45667d35ac. Runtime changes were alliance, office, world, courts and two stylesheets. The three obligation modules and tests/cosponsor-obligations.test.js match #228 byte for byte. #225 contributes measurement tooling. The earlier committee-friction variant was excluded. #229 subsequently advanced to cdfa8183c22e6272993386def1009780dca27607, adding lost-primary corrections among other changes. #232 uses that newer base. Compared with #230, its only additional runtime differences are candidacy.js, career.js and exec.js. The assets tree remains identical. The lost-primary corrections and Nebraska budget fix belong to those other lanes.

| Hosted gate | Requested revision | Verified successor |
|---|---|---|
| All executed jobs including test aggregator | 13 green across seven workflows | 12 green across six workflows |
| Regression passes by shard | [238 + 182 + 244 + 822 = 1,486](https://github.com/QuanKing20/Republic/actions/runs/49172564342) | [201 + 806 + 260 + 258 = 1,525](https://github.com/QuanKing20/Republic/actions/runs/49192861392) |
| Citizen → office → enacted law | [6/6](https://github.com/QuanKing20/Republic/actions/runs/49172564348/job/151266537605) | [6/6](https://github.com/QuanKing20/Republic/actions/runs/49192861436/job/151331896592) |
| Quick QA | [two low spelling findings](https://github.com/QuanKing20/Republic/actions/runs/49172564386) | [zero](https://github.com/QuanKing20/Republic/actions/runs/49192861496) |
| Native Windows, direct head | [9/9](https://github.com/QuanKing20/Republic/actions/runs/49172564376/job/151266537752) | [9/9](https://github.com/QuanKing20/Republic/actions/runs/49192861629/job/151331897494) |

Each regression run skipped one Playwright-dependent five-cycle Save & Load test in shard 2. Both real-interface jobs ran the browser tests separately, 2/2. CA Democratic majority seed 12 reached law with four agreements per mode and Ohio minority seed 8 with one each across M0/M1/M2. This demonstrates the six required paths. It gives no estimate of electoral balance. The atlas, design lock, repository inventory and Windows checks passed. Portrait preview ran only on the requested revision. Five conditional workflows (endurance, deep graphics, exhaustive audit, installed stack and legislative comparison) and six optional QA jobs were skipped on each. These results do not confer full integration or security clearance.

**The red run was real.** [#230 shard 3](https://github.com/QuanKing20/Republic/actions/runs/49177321728/job/151281736754) rejected the previous governor evidence. I reproduced the mismatch locally. src/sim.js changed from blob dab20d7ae39261785ea176278d937a8ac90cdce7 to 6c20fc5bdafc7f87267864173afc530747544041. #232 regenerated gov.json and its image without changing tests/save-gov-integrity.test.js. Focused Node 24.24.0 reruns in separate checkouts gave 36/36, 51/52 and 70/70 respectively as suites were added. A further disjoint 41/41 passed on #232. These are subsets of hosted coverage.

## What broke and what changed

| Evidence at the requested revision | Remediation in #230 carried into #232 | Remaining limit |
|---|---|---|
| PA D1 divided control selected the best projected nominee after two rejections. PA D8 (25–25) and FL D20 (20–20) could assign R despite D leadership. NE D1 projected 0–0 for every candidate. | Use organized leadership in ties and the real 49-seat Nebraska chamber for judges and cabinet officers. #232 also routes budgets through actual chambers. | Six state/level fixtures including federal OH and CA compare all three retry stages against per-member votes. These reuse nomV, so they cannot independently prove its preference formula. A player retains the pick and a majority is still required. |
| OH D3 same-party minority recruitment promised a debt that never existed. A supporter was described as sponsor. NPC recruitment could exceed four signatures. Direct obMake/obSettle fixtures bypassed recruitment. | Bind the notice to actual creation, distinguish support, enforce the cap. Tests call cosAsk on a generated committee template, advance the request clock, reload and exercise yes, no, expiry and repeat answers. | Yes records a binding trade and closes the obligation as kept. It does not prove the eventual floor vote. |
| With an object in place of an obligation array, loadText accepted the file and tick(1) failed on iteration. | Validate the optional ledger before replacing live state, including IDs, uniqueness, dates and status. Missing ledger stays compatible with version 11. Additional integration fixtures cover 14 malformed inputs. | This was a local availability and integrity defect. No evidence of code execution. Additional inter-record consistency checks are warranted. |
| A disposable copy with a deliberately nonexistent member selector still scored 63/63 at 1440×900. Zero links, no drawer and no close action all passed. A pre-existing save key or a different Continue slot could mask failure. Rounded hiring charges allowed drift. | Require a real link, populated drawer and close, quoted charge, order evidence, slot 1 contents and exact whole-career equality after explicit load. Corrected local sweep 64/64 at 1440×900. | Add permanent browser fault injection for a missing member list, unrelated slot and wrong amount. |
| The orphan test accepted six copies of quarter 209. | Consecutive snapshots, distinct seated people, vacancy consistency and rejection controls. Keep the ruling change that checks the actual recorded verdict and named judge. | Test exits with simultaneous federal and state vacancies in addition to existing fixtures. |
| Offline axe-core 4.14.1 sweep at 1440×900 across menu, Office, Legislature, Courts, Justice and governor Executive found seven serious visible-name mismatches and one critical missing name on surge funding. | Align Save & Load and dossier labels and label #osa. Same six views at #230 yielded zero detected violations. | Automated sample only. Recheck dynamic screens on #232 with keyboard and screen reader. |

## Distribution and security

All archives had 588 unique entries and passed independent CRC validation. Node-generated Linux ZIP on #232 matches the Windows SHA-256, with all 588 files extracted identically by Node and unzip. Running with an empty browser list returned STRUCTURE_ONLY 4/4 as intended. On both tested Windows heads, Edge 158.0.4370.61 and Chromium 160.0.8195.19 started offline and restored 1,451,192 identical characters at quarter 8 after browser restart. This covers a fixed extraction path. The startup image check saw one visible image per browser.

| Build | Bytes | SHA-256 |
|---|---:|---|
| e6448746 Linux LF | 14,604,881 | 2b0a2ff605c54b92b4b73a0fa9177f2b536753e2124fe2b04611ed8dbd6a69ec |
| e6448746 Windows / reproduced CRLF | 14,606,329 | 139f7e7b980beb4d8f82f019ceba77e51185e201a567bf716fb1a93c84c1dbbf |
| 9dccaf98 Linux and Windows | 14,607,768 | 7d4ee6f4bb2a1f7dd109d4ed1527e10255431769825b021a342af81376f04c4f |

The original LF build passed local Chromium 7/7. I reproduced the original Windows hash using a CRLF checkout. Exactly 73 files differed only by line endings (63 JS, eight CSS, one HTML, one JSON). The writer now canonicalizes staged text on both platforms. Among 517 asset paths, only three metadata files changed line endings relative to the LF build. All remaining 514 matched byte for byte. The old docs/desktop-successor-228 checksum is historical. Use the manifest for the specific candidate being distributed.

Tracked-file scans found zero matches across 741, 742 and 753 tracked paths respectively. The history scan of locally fetched refs reported zero unexcused matches and two recorded exceptions. Import, confirmation, secret scanner, archive exclusion, path and corruption controls ran locally. Root package.json declares no dependencies. The desktop ZIP excludes development tooling. These facts do not establish the security of separately installed QA or artwork dependencies. The public [Security page](https://github.com/QuanKing20/Republic/security) showed no policy and no published advisories. Private CodeQL, Dependabot and secret alert counts were unavailable. The pull_request filters in codeql.yml and secret-scan.yml target chatgpt/integrated-alpha and missed these stacked PRs.

## Performance

Original Windows-equivalent package, software Chromium, 1440×900, OH D42, 120 idle quarters. Quarter p50 **251.5 ms**, p95 **548.3 ms**, worst **2,069.3 ms**. Median autosave 181.7 ms, rising from 112 ms in the first 40 to 304.7 ms in the last 40. Maximum render 39.8 ms. Heap growth 16.6 MB/100 quarters. JSON growth 3,106 and packed growth 402 Ki code units/100 quarters. Peak estimated storage 2,907,776 bytes, 7/7 exact autosave restores. Cold loads 178/156/105 ms. The built-in gate passed. Packed growth is the appropriate quota signal. Retain JSON growth for serialization costs. The [successor's simulation measurements](../desktop-audit-230/) omit part of the browser cost and cannot demonstrate removal of the two-second tail.

## Release queue in priority order

| Priority | Exact next action | Evidence required to close |
|---|---|---|
| P0 · security | On the frozen promotion head, run codeql.yml and secret-scan.yml via the approved integration target or manual dispatch. Verify checkout and tree, review private alerts by affected path and shipped reachability, document exceptions with owner and expiry. Adopt a private reporting route in SECURITY.md once confirmed. | Successful JS/Python and secret jobs, enumerated dispositions, zero unresolved actionable release blockers. Keep artwork dependencies separate. |
| P0 · distribution and saves | Bind the ZIP and hash to the reviewed SHA. On Windows export a populated v11 career with obligations, extract the successor to a different directory and import through the UI. Compare identity, district, pending asks, deals and next-quarter continuation with a same-build control. Repeat failed import, full quota and backup restore. | Edge and Chromium evidence for relocation and failed writes, prior data retained. Include export-before-update instructions. Recheck exact-head integration gates before promotion. |
| P1 · gameplay | Trace each return trade by bill, creditor and player from recruitment through recorded floor action. Cover yes and fulfillment, yes then reneging, explicit refusal, expiry, bill death and a mid-trade reload. Keep legitimate defeats distinct from missing events. | Assert exact deal consequences once, no fabricated vote on dead bills. Use separate hand-calculated tie, bare-majority and below-threshold roll calls to test nomV and the threshold independently. |
| P1 · reliability | In tools/qa/gui/career-interface.js the successor cancels ENT before clicking Skip. Add a second scenario that leaves the 1.5 s broadcast running. Wait for live Skip or the natural result, capture office and final report, fail on stalled progress. Retain the original six cases. | Both automatic and skip paths resolve to the same result on the same scenario. A disabled report step must fail the automatic case. Rerun the governor evidence generator whenever a measured blob changes. |
| P1 · accessible desktop | Replay tabs and dialogs at 100% and 200% zoom in Edge. Check focus return, Escape, tab order, accessible names, visible focus and spoken vote totals with Windows Narrator. | Zero serious or critical automated findings and a recorded manual pass on each dynamic dialog. |
| P1 · stability and performance | Repeat the same profile on extracted #232 with 120 and 200 quarters. Trace serialization, packing and storage writes separately. Prototype caching unchanged data only if exact restores and interruption recovery hold. | Compare p50/p95/max and late-career autosave medians, retain existing limits and require 100% sample equality. Report quota pressure separately. |
| P2 · political balance | Keep #231 isolated. Predeclare paired seeds, party lean and office strata. Compare matched player records and broken commitments while holding strategy and opponent environment constant. | Publish all losses, abstentions, uncertainty and missing-data counts. Require six unchanged careers plus an independent holdout before adopting balance changes. |

### Low-cost engineering pilots

1. Extend the [Playwright accessibility pattern](https://playwright.dev/docs/accessibility-testing) with the existing local axe bundle after menus and dialogs settle. Preserve per-view selectors and impact. The six-view sweep above is the measured pilot.
2. Apply [fast-check](https://fast-check.dev/docs/introduction/what-is-property-based-testing/) in a disposable QA workspace to generate ledger, import and vote-boundary cases. Record the seed and minimized failing example. Compare unique counterexamples per minute with the fixed fixtures.
3. Try [incremental StrykerJS](https://stryker-mutator.io/docs/stryker-js/incremental/) only on isolated pure predicates first. Seed missing-link, swapped-slot and majority mutations. Report survivors and wall time, invalidate on harness changes and keep a clean full run for promotion. No package additions were made.
4. Keep packaging independent of checkout defaults. Review [Git text attributes](https://git-scm.com/docs/gitattributes) before any repository-wide normalization. Preserve binary paths and rerun the two-platform hash comparison.

### Pull request cleanup

Of 100 open heads, **38 other heads are already ancestors of #232**. The snapshot in open-prs.json is based on Git reachability, which alone cannot prove every change survived. Keep the #232 base #229 and its required stack intact pending approval. After the approved target contains the successor, refresh every head and base, run `git merge-base --is-ancestor <head> <target>`, check open dependents and unique evidence, then close superseded drafts with a replacement link only under authorization. Start with #190, #191, #192, #196, #197, #198, #200, #201, #204, #205, #215 and #216. Keep historical evidence and frozen refs.

#224 and #228 are redundant **for the obligation feature**. Their alliance.js, world.js, office.js and cosponsor-obligations.test.js match the requested revision. #224 carries a different committee policy and #228 includes other review material. Archive the distinct records and avoid merging either branch wholesale. #230 already closed. Keep #231 for separate review and leave #226 to the hardware lane. No closures or retargets were performed in this audit.

### Reproduction

Use fresh disposable checkouts of the SHAs above. Run the first group on all three, add the second on #230 and #232, then the third and fourth on #232. To reproduce per-checkout totals, pass all applicable files from the first three groups to one Node invocation.

```sh
node --test tests/qa-secret-scan.test.js tests/release-import.test.js tests/import-confirmation.test.js tests/qa-package-acceptance.test.js tests/release-package.test.js tests/save-gov-integrity.test.js
node --test tests/desktop-successor.test.js
node --test tests/desktop-audit-integration.test.js tests/election-lost-primary.test.js
node --test tests/alliance.test.js tests/cosponsor-obligations.test.js tests/courts-orphan-nomination.test.js tests/deskdeal.test.js tests/people-coalition.test.js
node tools/qa/secret-scan.js --history
node tools/package.js
node tools/qa/package-acceptance.js --os-extract --browsers=chromium
node tools/qa/probe-desktop-acceptance.js --sizes=1440x900
node tools/qa/gui/profile.js --q=120 --st=OH --pt=D --sd=42 --game=/path/to/extracted/Republic
```

On native Windows include msedge,chromium. Browser commands require the isolated QA browser stack. The independent performance and axe results above are observation summaries, not raw traces. No user career files or private security data are included.
