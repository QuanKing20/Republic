# GRAPHICS RECOVERY 11 — Election Night security and stability gate closure

Branch `freebuff/election-night-gate-closure-1215` from exact released #278 `1e80328fe04371890bf3d747d2b937ca2739dbe1`.
First claim `c7faefba265fb0a77c9114fb00f8d6c5afc86f05` (id `bb971d82-9e17-4483-a1f4-5ae7d40c1ea7`), first release `ff0ca5c640157ddac7e1e1577205a4c82f3d0194`. Exact-head hosted CodeQL then found a further `js/reflected-xss` in our preview server; the branch was reclaimed at `4c2cb8322ec6f1ecfade1d29596f3d527ec09dc6` (id `1d9e78c5-164c-4c1b-b7a5-9b2e6f6edfe1`) and the fix below was added. No merge, no design selection, no simulation/campaign/save change, no dependency, spending, mobile or engine work. Both Election Night alternatives A and B are preserved.

## Failures corrected

1. **CodeQL `js/xss-through-dom` at `QA/screenshots/election-night-1215/gallery.html:34`.**
   - Root cause: the generator emitted an inline script that read `.value` from the variant/scenario/step `<select>` elements and copied that text into the preview iframe `src` (`f.src=u`). The line matched the CodeQL location exactly (`negative-gallery-before.log`).
   - Fix in `tools/qa/election-night-review.js` and regenerated `QA/screenshots/election-night-1215/gallery.html`: the gallery now uses a static GET `<form id="liveform" action="play.html" method="get" target="liveframe">`. Design, scenario and reporting options are generated only from escaped constants and validated local scenario slugs (`^[a-z0-9-]+$`), with `pause=1` as a hidden field. The gallery contains no `<script>` element, no `innerHTML`/`outerHTML`/`document.write`/`insertAdjacentHTML` sink and no script URL. `escHtml` also escapes `'`. The scanner was not disabled or suppressed.
   - Test: `tests/nightview.test.js` "review gallery generator and output keep controls on static allowlisted local paths" checks the generator and generated HTML.
2. **QA-3feb81 `static.modules` — nightview loaded by the game but never by the tests.**
   - Root cause: `src/nightview.js` was added after `src/hq.js` in `index.html` but was missing from `tests/harness.js` `ORDER`.
   - Fix: registered `nightview` after `hq` in `ORDER`. The harness accepts an optional skip list used only to build a no-nightview baseline for the exact default-delegation check; new tests verify the harness-loaded default equals that baseline and that opt-in A/B render through the harness. Reproduced on exact base `1e80328` (`negative-static-before.log`: `high static.modules nightview is loaded by the game but never by the tests`, exit 1) and clean after the fix.
3. **Stale revision-pinned Executive and save evidence following `index.html` changes.**
   - Root cause: adding `src/night.css` and `src/nightview.js` tags changed `index.html`'s git blob; registering `nightview` changed `tests/harness.js`'s blob. The existing pins in `QA/screenshots/art-executive-optin/evidence.json`, `resilience.json` and `QA/screenshots/save-integrity/gov.json` were therefore stale. Reproduced on exact base `1e80328` (`negative-executive-pinned-before.log`: 2 failing pinned tests, `entry: index.html is not the file this evidence measured`).
   - Fix: regenerated with the existing real runners and no test/threshold changes:
     - `node tools/qa/art-director/integration-optin.js` → `evidence.json` + captures, `rejects: []`, `errors: []`;
     - `node tools/qa/art-director/optin-resilience.js` → `resilience.json` + captures, `rejects: []`, `errors: []`, 27/27 matrix mounted;
     - `node tools/qa/save/gov-integrity.js` → `QA/screenshots/save-integrity/gov.json` + `governor-office.png`, `rejects: []`, `errors: []`.
4. **Windows QA launcher failure.**
   - Root cause: the Windows compatibility workflow's smoke step runs `scripts/windows/qa-lab.ps1 -Task quick`; quick QA includes the static check. On the unfixed revision it exited 1 solely because of `QA-3feb81` (`windows-launcher-before.log`: `static: 1 findings`, `quick: 1 findings`, exit 1).
   - Fix: the harness registration above. Re-ran the same launcher command: `static: 0 findings`, `quick: 0 findings`, exit 0 (`windows-launcher-after.log`).
5. **Hosted exact-head CodeQL `js/reflected-xss` at `tools/qa/election-night-preview.js:126` and `:136`.**
   - Root cause (found by the hosted CodeQL run on `ff0ca5c`, run `49637670166`): the `/play.html` and `/preview/*` routes passed query/path values (notably `step`) into `previewPage` and its inline boot script; request text could break out of the script and be reflected into served HTML. Reproduced locally against the old server: `status=200 reflectedBreakout=true` (`negative-preview-before.log`).
   - Fix: the preview server now serves one constant `PREVIEW_BOOT` script for every request; the browser reads `location.search`/`location.pathname` at runtime and validates variant/scenario/step against embedded allowlists (`[baseline, A, B]`, known scenario slugs, numeric/final step). `previewPage()` takes no request values and the server writes no request-derived text into HTML. Added test "preview server reflects no request text into its served HTML": safe and attack query strings return byte-identical HTML, no reflected text, and unknown preview paths still return 404.
   - Remaining hosted CodeQL findings on the pre-fix exact head were `js/bad-code-sanitization` in `tests/courts-judicial-classification.test.js` (2) and `js/shell-command-injection-from-environment` in `tools/qa/save/old-save.js` (2). Both files are byte-identical to frozen bases `145e968aa` and `1e80328fe` (`git diff` empty), so they are inherited, outside this lane, and were not suppressed or changed.

## Verification (actual execution on this branch)

| Check | Command | Result | Log |
|---|---|---|---|
| Static | `node tools/qa/qa.js static` | clean, 0 findings | `windows-launcher-after.log` |
| Targeted gate set | `node --test tests/nightview.test.js tests/executive-optin.test.js tests/executive-optin-resilience.test.js tests/save-gov-integrity.test.js` | 43/43 pass | `targeted-tests.log` |
| Regression set | `node --test tests/nightview.test.js tests/election-consequence.test.js tests/election-integrity.test.js tests/election-lost-primary.test.js tests/campaign-lifecycle.test.js tests/a11y.test.js tests/m6.test.js tests/gameplay-review.test.js` | 66/66 pass | `regression-set.log` |
| Full local suite | `npm test` | 1742 tests, 1739 pass, 3 skipped, 0 fail | `full-tests.log` |
| Windows launcher smoke | `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/windows/qa-lab.ps1 -Task quick -NoOpen -Jobs 4` | exit 0, static 0 findings, quick QA 0 findings | `windows-launcher-after.log` |
| Evidence regeneration | `NODE_PATH=<playwright> node tools/qa/election-night-review.js` | 40 captures, 0 after contrast issues (A min 6.75:1, B min 5.37:1), 0 clipped, 0 horizontal overflow, 0 errors, saves identical default/A/B, `over10Percent: []` | `election-night-review.log` |
| Executive opt-in evidence | `node tools/qa/art-director/integration-optin.js` | exit 0, rejects `[]`, errors `[]` | `art-executive-optin.log` |
| Executive resilience evidence | `node tools/qa/art-director/optin-resilience.js` | exit 0, rejects `[]`, errors `[]` | `art-executive-optin-resilience.log` |
| Governor save evidence | `node tools/qa/save/gov-integrity.js` | exit 0, rejects `[]`, errors `[]` | `save-gov-integrity.log` |
| Secret scan (tracked) | `node tools/qa/secret-scan.js` | 956 files, 0 findings | `secret-scan.log` |
| Secret scan (history) | `node tools/qa/secret-scan.js --history` | 0 history findings, 3 excused test fixtures | `secret-scan-history.log` |
| Secret scanner self-test | `node --test tests/qa-secret-scan.test.js` | 11/11 pass | `secret-scan-test.log` |
| Repository audit | `node tools/qa/repository-audit.js --self-test` then `node tools/qa/repository-audit.js` | self-test pass; 0 high findings (35 existing review notes) | `repository-audit-selftest.log`, `repository-audit.log` |
| Offline preview package | `NODE_PATH=<playwright> node tools/qa/election-night-package.js` | exit 0; 637 entries, 1 top folder, 636 payload hashes match; offline gallery/A-B-default iframe/Next report/direct primary-loss close pass; 0 errors, 0 external requests | `election-night-package.log` |

**Hosted exact-head CodeQL.** Pre-fix hosted run `49637670166` on `ff0ca5c` reported 6 results / 3 rules (`hosted-codeql-before.log`): Python 0; JavaScript 2 reflected-xss in our preview server (fixed above) + the 2+2 inherited findings in base-identical files. The desktop-head-security `analyze (javascript-typescript)` job `49637658693` failed only because `sarif-summary.js --require-clean` counts those results. The exact-head post-fix hosted result is reported on #63/#65 and PR #281 (run URL and rule summary); the two base-identical inherited files were not weakened or suppressed.

## Negative controls (exact base `1e80328fe04371890bf3d747d2b937ca2739dbe1`)

- `node tools/qa/qa.js static` → exit 1, `high static.modules nightview is loaded by the game but never by the tests` (`negative-static-before.log`).
- `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js` → fail 2, both `entry: index.html is not the file this evidence measured` (`negative-executive-pinned-before.log`).
- Old `gallery.html` lines 33–34 → `<script>` and `...f.src=u...` reading `v.value`/`s.value`/`st.value` (`negative-gallery-before.log`).
- Windows launcher quick run before fix → exit 1 with the same `QA-3feb81` finding (`windows-launcher-before.log`).
- Old preview server request with `step=</script><script>alert(1)</script>` → `status=200 reflectedBreakout=true` (`negative-preview-before.log`).

## Transferable implementation and preview package

- Full corrected implementation patch from `145e968aa46f916a3ae4a51c2b2bff29cf031a03`: `docs/dev-toolkit/election-night-1215.patch`. Applied cleanly with `git apply` in a detached worktree; `static` clean and `tests/nightview.test.js` 11/11 pass (`patch-full-apply-tests.log`). Includes `tests/harness.js`, the corrected preview server and generated `gallery.html` as well as the Night A/B files, tools and tests.
- Scoped successor patch from released #278 `1e80328fe04371890bf3d747d2b937ca2739dbe1`: `docs/dev-toolkit/election-night-gate-closure-1215.patch`. Same clean-apply check and 11/11 focused tests in a detached worktree (`patch-successor-apply-tests.log`).
- Updated preview package: `QA/packages/election-night-1215/Republic-ElectionNight-Preview.zip`, 637 entries, 43,057,691 bytes, SHA-256 `c822579e820f5b9a19f3a522913b897dd116c8f42ba1c947387fd9ccbbf4b91c`; single-folder extraction and offline browser checks pass (`QA/packages/election-night-1215/package-report.json`, `PACKAGE-MANIFEST.json`). The ZIP itself is kept out of git by the existing local exclude; the report and payload manifest are tracked.

## Not verified

- Screen-reader / native assistive-technology passes, long-session memory-leak profile, mobile/touch work, owner design selection (A remains the recommendation with B as an optional dossier), and merge (not requested).
- Hosted post-fix security result is recorded on the ledger/PR for the final release head; the two base-identical inherited CodeQL findings remain and are not fixed in this lane.
