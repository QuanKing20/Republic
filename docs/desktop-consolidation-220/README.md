# Desktop consolidation: verified political acceptance and native packaging on #216

This branch combines the two reviewed tooling deltas that were each built on accepted #216
(`44290682ccc82a391f35aafb104a05752198f446`): the political acceptance hardening ported from #217 through the
draft #219 branch, and the desktop distribution work of #220 at `c6e6ae5dd19f14dc836082a049500b43dfeb154e`.

No gameplay, art, save or interface file changed. `src/`, `assets/` and `index.html` are byte-identical to #216, and
`SAVE_VER` remains 11. The consolidation exists so one revision can be reviewed and merged, instead of two stacked
branches whose union was never tested together.

## Composition

| Part | Origin | Files |
| --- | --- | --- |
| Political acceptance tooling | #219 `52ee4af0`, porting #217's 12-file delta plus its tooling prerequisite `53d2620b` | `tools/qa/political/*`, `tools/qa/gui/career-{contract,gate,interface}.js`, three focused test files, six fixtures, `docs/political-acceptance-217/*` |
| Desktop distribution | #220 `937ede01`, `c6e6ae5d` | `tools/package.js`, `tools/qa/package-acceptance.js`, `.github/workflows/windows-compatibility.yml`, `docs/WINDOWS-ACCEPTANCE.md`, `tools/qa/courts-justice/*`, three test files |

The two deltas touch disjoint files, so the stack applied without a conflict. Every carried file is byte-identical to
its reviewed origin (`hashes.txt`). The frozen six-case judge `tools/qa/gui/career-contract.js` is the #216 gate blob
`49ee215f4aeaf9f8bfe469f1c6a2fc0de615b5c9`, unchanged.

Both ports are recorded as separate commits with their original authorship so the history shows which reviewer
verified which part.

## Acceptance requirements preserved

- The hardened gate still requires the frozen contract: `career-gate.js` calls `contract.judge(row)` and
  `contract.accept(rows)`, and adds the independent `measure()` integrity, signed outcome and the ten capabilities.
- `tests/career-gate.test.js` imports `career-contract` directly, so the original six-case policy tests keep running
  against the frozen judge rather than being relaxed to the new gate. New coverage lives in
  `tests/political-shadow.test.js` and `tests/political-hardening.test.js` and calls the public gate.
- No test was skipped, weakened, or made conditional. The full suite reports 1480 tests, 1480 pass, 0 fail, 0
  skipped.

## Verification on the consolidation head

Run on Windows with Node v26.14.0, Playwright 1.65.2, Chromium 159.0.8154.6, Edge 159.0.4402.55.

| Check | Result |
| --- | --- |
| Focused political suite (`career-gate`, `political-shadow`, `political-hardening`) | 80/80 pass |
| Damaged-evidence negative controls | 81/81 rejected; output byte-identical to the published `challenges.json`; 35 false successes and 13 false defeats eliminated; before 12 interaction / 21 coverage gap / 35 false success / 13 false defeat, after 12 interaction / 27 coverage gap / 42 integrity |
| Six mandatory careers through `career-interface` | `accepted: true`; all six `legislative-slice-reached`; CA seed 12 four agreements at each of three layouts, OH seed 8 one agreement at each |
| Hardened gate over those six saved rows | `accept(rows) === true`; six `legislative-slice-reached` |
| #220 focused gates (`courts-orphan-nomination`, `courts-evidence-path`, `release-package`) | 7/7 pass, including the new vacancy-lifecycle negative controls and the PATH-free ZIP writer test |
| Full regression suite (`node --test tests/`) | 1480 tests, 1480 pass, 0 fail, 0 skipped (234.8 s) |
| Native Windows packaging (`node tools/package.js`) | 588 files, 14,603,972 bytes, sha256 `7c35d3d6…7e52`; a rebuild produces the same sha256 |
| Packaged acceptance (`--build --os-extract --browsers=msedge,chromium`) | PASS, 10 of 10 steps |
| Offline restart | Both browsers open the extracted `file://` build with no page, console or request errors and no broken images; new game, eight quarters, save, full browser close, same profile reload: quarter 8 and 1,449,937 saved characters identical |
| Save integrity | Covered by the restart comparison above and the save tests in the full suite; `SAVE_VER` 11 unchanged from #216 |
| Graphical preservation | `src/`, `assets/`, `index.html` byte-identical to #216; `gameplay-art-preview.js` exits 0 on both trees; its 50 structural records match field for field once render timing is excluded |
| Preregistered holdout | Refuses to run; the registration names base `53d2620b`, and the runner's `git diff --exit-code 53d2620b HEAD -- src assets index.html` guard fails. Reusing its seeds on #216 gameplay would break preregistration, so it was not edited. This is a documented limitation, not a pass. |

### Graphical note

118 of 136 captured PNGs are byte-identical between the consolidation and #216. Two runs of the unmodified #216 tree
differ in 20 of the same 136 files, so the capture set is not byte-stable on this host (press, cohesion and election
screens vary run to run). The 18 consolidation differences all fall in that unstable class, and the structural record
of every capture — scene keys, decoded portraits, control counts, headings, overflow and contrast values — is
identical. Because the rendering inputs are byte-identical and no rendering code changed, the difference is in the
instrument, not in the game. This is stated rather than claimed as pixel equality.

## #220 review

Accepted in substance for distribution tooling. The ZIP writer removes the `tar.exe`/`zip` PATH dependency, writes a
real single-disk ZIP32 with UTF-8 names and a fixed timestamp, and a test proves the output is repeatable with an
empty PATH. The hosted `desktop-package` job compares the Git Bash and PowerShell builds before exercising extraction
and both browsers. The Courts evidence path now matches its tracked `QA/screenshots/courts-justice` directory, and the
nomination test no longer accepts a bench that is short at the departure boundary.

Two notes, neither blocking: the writer's error path removes the target before rethrowing, which is harmless only
because the script already clears the previous archive; and the hosted job installs `playwright@1.66.0` with
`--no-save`, so it does not pin the browser build to the repository's own Playwright version.

No merge, release, spending or mobile work was performed.
