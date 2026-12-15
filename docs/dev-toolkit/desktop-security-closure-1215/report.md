# GRAPHICS RECOVERY 13 — Desktop security closure

Branch `freebuff/desktop-security-closure-1215` from exact released #281 `c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96`; claim `ff0472780520c7118784c4723e9760ad7cb03962` (id `42cb45fc-2527-49aa-ae03-f30b9dd77cd5`); code/test work commit `73c65fc5756e6ae8a54b30d3f5b56648bcb193e7`. Draft PR https://github.com/QuanKing20/Republic/pull/284 (base `work/desktop-next-1214`). No merge, no suppression/exemption, no threshold or acceptance change, no production game edit. Final ownership release marker is recorded on #63/#65 and the PR.

## Findings reproduced from actual SARIF locations

GitHub Code scanning alerts on branch `freebuff/election-night-gate-closure-1215` (`codeql-alerts-before.log`) had four open findings on exact base `c0f9bac`:

| Alert | Rule | File and line | Message |
|---|---|---|---|
| 93 | `js/bad-code-sanitization` | `tests/courts-judicial-classification.test.js:19` | Code construction depends on an improperly sanitized value. |
| 94 | `js/bad-code-sanitization` | `tests/courts-judicial-classification.test.js:23` | Code construction depends on an improperly sanitized value. |
| 91 | `js/shell-command-injection-from-environment` | `tools/qa/save/old-save.js:19` | This shell command depends on an uncontrolled absolute path. |
| 92 | `js/shell-command-injection-from-environment` | `tools/qa/save/old-save.js:48` | This shell command depends on an uncontrolled absolute path. |

- Judicial lines 19/23 interpolated `JSON.stringify(phs)` and `JSON.stringify(xs)` into script text passed to `g.run`/`vm.runInContext`. `JSON.stringify` is not safe JavaScript-source sanitization (`</script>`, line separators, or crafted strings can break out), and the fixture values should be data, not code.
- `old-save.js:19` built `execSync("git " + args.join(" "))` and line 48 built `execSync("git worktree remove --force " + JSON.stringify(WT))`; absolute paths were interpolated into a shell command string, so shell metacharacters in the path or argument could change the command.

## Corrections

### `tests/courts-judicial-classification.test.js`

- Removed the dynamic `js(g, code)` helper and all template interpolation of fixture data into executable script text.
- `setPh(g, lv, phs)` now asserts `lv` is `F` or `S` and `phs` is an array of finite numbers, then passes `{ lv, phs }` as JSON data through the harness two-argument binding (`g.run(code, data)` → `__qaData`). The script is a constant string.
- Boundary rows now run as `g.run("JSON.stringify(__qaData.map(x=>[x,ph(x),phBand(x)]))", xs)`.
- Every prior semantic assertion is preserved: exact ±.2 centrist boundary, outer label cuts, 4-4 tie with centrist, lean counts, vacancy explanation and majority lean, state seven-judge panel, no label leakage and every sitting judge counted once.
- Added a negative control test: invalid court level or non-array/non-finite values throw before any script runs.

### `tools/qa/save/old-save.js`

- Replaced `execSync` with `execFileSync("git", args)` and `execFileSync(process.execPath, ["mk.js"])`; no shell is used anywhere.
- Revision input is validated as a 7–40 character hexadecimal commit id (rejecting options, ref expressions, path fragments and shell text), lowercased, and resolved with `git rev-parse --verify --quiet <rev>^{commit}` to one exact 40-char object id. The worktree add uses that resolved commit. An unknown but valid revision keeps the old "not in this clone's history; nothing to check." result; a malformed/option payload exits 2 before any git call.
- The only worktree touched is the guarded dedicated path `qa-report/oldbuild` (`scratchWorktree(root)` asserts parent and basename). Cleanup removes that worktree, removes its directory, and prunes stale worktree metadata on both success and failure.
- Old saves are loaded through the harness data binding (`g.run("loadText(__qaData)", text)`), not script-string interpolation.
- The real old-build save check is preserved: `node tools/qa/save/old-save.js a8cf33f5` still creates both old saves (`setexec` and `syncseat`) in the scratch worktree and reports `loads: true`, `identical: true`, `loadDiffs: 0`, `quarterTwelveDiffs: 0`. Output before and after the change is byte-identical (`old-save-before.log`, `old-save-after.log`, `old-save-output-identical.log`).

### Negative controls without dangerous execution

`tests/desktop-security-closure.test.js` adds five tests:
1. revision validator accepts only 7–40 hex characters and rejects options, refs, path fragments and shell text;
2. short commit resolves to the exact full object id and an unknown commit returns null;
3. CLI run with option/shell payloads (`--upload-pack=calc`, `-c`, `;echo INJECTED`, `&&`, `$(...)`, file-write payload) exits non-zero, explains the hex rule, shows no git/shell output, and creates no sentinel file or worktree;
4. scratch path is exactly `<root>/qa-report/oldbuild`;
5. hostile-looking text passed through data binding stays literal data, is removed after the call, and never executes.

These negative controls never execute a dangerous command; the validators refuse the payloads before `git`/`child_process` is called. They run in local Windows tests and hosted Linux `tests`.

## Verification on final work tree (`73c65fc`)

| Check | Command / run | Result | Log |
|---|---|---|---|
| Static | `node tools/qa/qa.js static` | clean | `windows-launcher-quick.log` / local output |
| Targeted set | `node --test tests/courts-judicial-classification.test.js tests/desktop-security-closure.test.js tests/desktop-sarif.test.js` | 11/11 pass, 0 fail | `targeted-tests.log` |
| Full local suite | `npm test` | 1748 tests, 1745 pass, 3 skipped, 0 fail | `full-tests.log` |
| Known old save (Windows) | `node tools/qa/save/old-save.js` | exit 0; `loads/identical: true`, `loadDiffs: 0`, `quarterTwelveDiffs: 0`; output matches baseline | `old-save-before.log`, `old-save-after.log`, `old-save-output-identical.log` |
| Windows launcher | `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/windows/qa-lab.ps1 -Task quick -NoOpen -Jobs 4` | exit 0; static clean; quick QA 0 findings | `windows-launcher-quick.log` |
| Secret scan | tracked + history + self-test | 977 tracked files, 0 findings; history 0 findings (3 excused test fixtures); self-test 11/11 | `secret-scan*.log` |
| Repository audit | self-test + audit | self-test pass; 0 high findings (35 existing review notes) | `repository-audit*.log` |
| Transferable patch | `git apply` on detached base `c0f9bac` | applies cleanly; static clean; targeted 11/11 pass | `patch-apply-tests.log` |
| Hosted CodeQL | [run 49647137872](https://github.com/QuanKing20/Republic/actions/runs/49647137872) | success; Python 0 results, JavaScript 0 results | `codeql-after.log` |
| Hosted strict security | [desktop-head-security run 49647144647](https://github.com/QuanKing20/Republic/actions/runs/49647144647) | success; both analyze jobs report 0 results with `--require-clean` | `desktop-head-security-after.log` |
| Hosted tests (Linux) | [run 49647144615](https://github.com/QuanKing20/Republic/actions/runs/49647144615) | success (4 shards, includes new tests) | PR checks |
| Hosted QA | [run 49647144807](https://github.com/QuanKing20/Republic/actions/runs/49647144807) | success | PR checks |
| Hosted Windows compatibility | [run 49647144537](https://github.com/QuanKing20/Republic/actions/runs/49647144537) | success | PR checks |
| Hosted repository audit | [run 49647144591](https://github.com/QuanKing20/Republic/actions/runs/49647144591) | success | PR checks |
| Hosted career-interface / visual-studio / portrait-preview / executive-design-lock | runs 49647144636 / 49647144658 / 49647144775 / 49647144819 | success | PR checks |

GitHub code scanning alerts for the branch after the fix: 0 (`codeql-alerts-after.log`).

**Linux/Windows note:** the new negative controls and judicial security regression tests run on both local Windows and hosted Linux; the real old-build save worktree tool was executed locally on Windows against commit `a8cf33f5` (hosted checkouts are shallow and do not carry that old commit). Legacy save load semantics are the same code path in both cases and the output is unchanged.

## Deliverables

- Transferable delta patch: `docs/dev-toolkit/desktop-security-closure-1215/desktop-security-closure-1215.patch`, 3 files, +145/−35, SHA-256 `d3df28394f39f8d439d0c51e2a3238b22f541f41ed3e639e163b86e22af0ef86`; verified clean apply on exact `c0f9bac` base with static clean and 11/11 targeted tests.
- Exact code/test tree commit: `73c65fc5756e6ae8a54b30d3f5b56648bcb193e7`; final release marker and ownership release recorded on #63/#65 and PR #284.
- Report and logs: this directory.

## Limitations

No production game code, simulation, UI, save format or test acceptance was changed. The two affected files were inherited test/QA tooling. No independent review or merge was performed; strict security and CI results above are the hosted checks on the exact work tree. The real old-save script was not run on hosted Linux because that revision is absent from the shallow CI checkout.
