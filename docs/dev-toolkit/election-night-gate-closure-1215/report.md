# GRAPHICS RECOVERY 11 — Election Night security and stability gate closure

Branch `freebuff/election-night-gate-closure-1215` from exact released #278 `1e80328fe04371890bf3d747d2b937ca2739dbe1`.
Claim `c7faefba265fb0a77c9114fb00f8d6c5afc86f05` (id `bb971d82-9e17-4483-a1f4-5ae7d40c1ea7`). Scope: election-night presentation, its evidence/gallery generator, harness registration and evidence affected by those two file changes. No merge, no design selection, no simulation/campaign/save change, no dependency, spending, mobile or engine work. Both Election Night alternatives A and B are preserved.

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

## Verification (actual execution on this branch)

| Check | Command | Result | Log |
|---|---|---|---|
| Static | `node tools/qa/qa.js static` | clean, 0 findings | `windows-launcher-after.log` |
| Targeted gate set | `node --test tests/nightview.test.js tests/executive-optin.test.js tests/executive-optin-resilience.test.js tests/save-gov-integrity.test.js` | 42/42 pass | `targeted-tests.log` |
| Regression set | `node --test tests/nightview.test.js tests/election-consequence.test.js tests/election-integrity.test.js tests/election-lost-primary.test.js tests/campaign-lifecycle.test.js tests/a11y.test.js tests/m6.test.js tests/gameplay-review.test.js` | 65/65 pass | `regression-set.log` |
| Full local suite | `npm test` | 1741 tests, 1738 pass, 3 skipped, 0 fail | `full-tests.log` |
| Windows launcher smoke | `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/windows/qa-lab.ps1 -Task quick -NoOpen -Jobs 4` | exit 0, quick QA 0 findings | `windows-launcher-after.log` |
| Evidence regeneration | `NODE_PATH=<playwright> node tools/qa/election-night-review.js` | 40 captures, 0 after contrast issues (A min 6.75:1, B min 5.37:1), 0 clipped, 0 horizontal overflow, 0 errors, saves identical default/A/B, `over10Percent: []` | `election-night-review.log` |
| Executive opt-in evidence | `node tools/qa/art-director/integration-optin.js` | exit 0, rejects `[]`, errors `[]` | `art-executive-optin.log` |
| Executive resilience evidence | `node tools/qa/art-director/optin-resilience.js` | exit 0, rejects `[]`, errors `[]` | `art-executive-optin-resilience.log` |
| Governor save evidence | `node tools/qa/save/gov-integrity.js` | exit 0, rejects `[]`, errors `[]` | `save-gov-integrity.log` |
| Secret scan (tracked) | `node tools/qa/secret-scan.js` | 934 files, 0 findings | `secret-scan.log` |
| Secret scan (history) | `node tools/qa/secret-scan.js --history` | 934 files, 0 history findings, 3 excused test fixtures | `secret-scan-history.log` |
| Secret scanner self-test | `node --test tests/qa-secret-scan.test.js` | 11/11 pass | `secret-scan-test.log` |
| Repository audit | `node tools/qa/repository-audit.js --self-test` then `node tools/qa/repository-audit.js` | self-test pass; 0 high findings (35 existing review notes) | `repository-audit-selftest.log`, `repository-audit.log` |
| Offline preview package | `NODE_PATH=<playwright> node tools/qa/election-night-package.js` | exit 0; 637 entries, 1 top folder, 636 payload hashes match; offline gallery/A-B-default iframe/Next report/direct primary-loss close pass; 0 errors, 0 external requests | `election-night-package.log` |

**Security verification limitation.** The CodeQL CLI is not installed on this machine, so the exact CodeQL query engine run on this head was not repeated locally. The original location was reproduced on exact base `1e80328`, the generator and output were rewritten to remove the DOM-to-URL data flow (no inline script or HTML sink), a focused test guards the pattern, and the secret scanner and repository audit ran on the working tree. The hosted CodeQL result for the exact pushed head remains the authoritative scanner run.

## Negative controls (exact base `1e80328fe04371890bf3d747d2b937ca2739dbe1`)

- `node tools/qa/qa.js static` → exit 1, `high static.modules nightview is loaded by the game but never by the tests` (`negative-static-before.log`).
- `node --test tests/executive-optin.test.js tests/executive-optin-resilience.test.js` → fail 2, both `entry: index.html is not the file this evidence measured` (`negative-executive-pinned-before.log`).
- Old `gallery.html` lines 33–34 → `<script>` and `...f.src=u...` reading `v.value`/`s.value`/`st.value` (`negative-gallery-before.log`).
- Windows launcher quick run before fix → exit 1 with the same `QA-3feb81` finding (`windows-launcher-before.log`).

## Transferable implementation and preview package

- Full corrected implementation patch from `145e968aa46f916a3ae4a51c2b2bff29cf031a03`: `docs/dev-toolkit/election-night-1215.patch`. Applied cleanly with `git apply` in a detached worktree; `static` clean and `tests/nightview.test.js` 10/10 pass (`patch-full-apply-tests.log`). Includes `tests/harness.js` and the corrected generated `gallery.html` as well as the Night A/B files, tools and tests.
- Scoped successor patch from released #278 `1e80328fe04371890bf3d747d2b937ca2739dbe1`: `docs/dev-toolkit/election-night-gate-closure-1215.patch`. Same clean-apply check and 10/10 focused tests in a detached worktree (`patch-successor-apply-tests.log`).
- Updated preview package: `QA/packages/election-night-1215/Republic-ElectionNight-Preview.zip`, 637 entries, 43,057,148 bytes, SHA-256 `adf31ee11abcc3e5dc45f4f2a757a66d5958ad7f4d7a354ea84e18a0c2e56879`; single-folder extraction and offline browser checks pass (`QA/packages/election-night-1215/package-report.json`, `PACKAGE-MANIFEST.json`). The ZIP itself is kept out of git by the existing local exclude; the report and payload manifest are tracked.

## Not verified

- Hosted CI / hosted CodeQL execution and screen-reader / native assistive-technology passes.
- Long-session memory-leak profile, mobile/touch work, owner design selection (A remains the recommendation with B as an optional dossier), and merge (not requested).
