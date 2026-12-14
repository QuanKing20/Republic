# Republic desktop integration · PR #242

**Pass for internal desktop play at d15ff9bb.** All 27 executed jobs passed across nine workflows. Four conditionally skipped workflows are outside this verdict. No merge, production change or public distribution. See the [job receipt](hosted.json) and [backlog disposition](backlog.md).

## Play the tested package

1. Use the inner Republic.zip from the [verified Windows package artifact](https://github.com/QuanKing20/Republic/actions/runs/49340807006/artifacts/16784457013). GitHub wraps it in a second archive with a different digest. If the artifact has expired, build from the exact source below.
2. Compare the inner ZIP against SHA-256 `651ac64c39077b0c631ade74e2ebf2a954f9853edac3b48f175d6e29751e5aa0`. The supplied download named Republic-d15ff9bb.zip has identical bytes.
3. Before moving a career, export it from the old game. Retain that folder, file and browser profile. Extract the entire new ZIP to a fresh folder. Double-click Republic/index.html in desktop Edge or Chromium. No server, GPU tool or account is required for play.
4. From Load career, import the exported file, save to a free slot and confirm it loads after reopening. If quota is exhausted, export the live career first, verify that export separately and keep the previous autosave until recovery succeeds. Do not clear the browser profile.

In a disposable full clone, use Node 24 and run the following PowerShell commands.

```powershell
git fetch origin refs/pull/242/head
git switch --detach d15ff9bb758416e823128858797572bf47aa859d
node tools/package.js
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
$zip = "dist/Republic.zip"
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne "651ac64c39077b0c631ade74e2ebf2a954f9853edac3b48f175d6e29751e5aa0") { throw "Different build" }
Expand-Archive -LiteralPath $zip -DestinationPath ".\Desktop-d15ff9bb"
Start-Process ".\Desktop-d15ff9bb\Republic\index.html"
```

## Composition and independence

- Frozen input #237 `e496023aa9db06eb41ad70542201b7758d649736` already contained the selected #234 and #235 work via 887eff0. #234 c556512574e4dd3c2aea8d52df0aae704299edb4 supplied save recovery and live-election focus. #235 c0df41d1e7f81ed4aaf45e6501495f1c638992b7 supplied checkpoint ownership, text safety and test isolation. The final Executive negative controls now have unique temporary folders. Retained #237's branch-local checkpoint status, explicit slot labels, NPC law record, M0 fallback, opt-in modes and unchanged Courts logic.
- Target #233 a8b20bd849adca5ef5168f3d2ec34b20da808515 isolates later development. The final commit d15ff9bb758416e823128858797572bf47aa859d and GitHub test commit c07601d4231c36357613ec18e47962dc07656687 share tree 1696fce331658a85b19a69d41ee9bb2094845738. No parent branch was modified. Work used separate worktrees, claim and release markers, individual checkpoint records and expected-SHA fast forwards with force disabled.
- [Distribution check](package-check.py) replays the nine permitted role additions from frozen source, validates the tree and archive, verifies CRCs and compares packaged source and assets with Git after the packager's CRLF conversion. 588 entries comprise 69 source files, 517 assets including 500 portraits and 14 scenes, the HTML entry and generated instructions. The entire tracked assets tree is unchanged at edaa411e2362346b75bcb02d44ed0f60152e73d1. No codec pilot, art-lab substitution or extra NPC switches.
- The first head 96c7e70197d4dba35a29fb745a78adca7fb41b9f failed [security](https://github.com/QuanKing20/Republic/actions/runs/49338817900) and the Linux and Windows static workflow checks. Four js/bad-code-sanitization results concerned test-local data interpolated into VM source in credibility, office-record-letters and record-term. The fixtures came from tests. No imported-save path into these calls was found. 794b5207 binds the fields through the existing data argument. Added literal and exception-cleanup tests. 37306e8c expresses the same pinned checkout as a multiline YAML mapping. The security gate now rejects failed invocations, empty or malformed reports and nonzero results. No scanner exclusions were added.
- The source change correctly invalidated the pinned Executive evidence. Both browser probes were rerun against 794b5207. The 37 related evidence and save checks passed after refresh. Eighteen of twenty new PNGs were byte-identical to #235 and reused their Git blobs. The two changed matrix frames and both JSON receipts were regenerated. No evidence hash was edited to force acceptance.

## Verification boundaries

- [CodeQL and tracked/history scan](https://github.com/QuanKing20/Republic/actions/runs/49340806992) returned one actual SARIF run with zero results for each language, JavaScript/TypeScript and Python. Default suite with repository exclusions. No SARIF upload. The repository scanner verified 785 tracked files, zero current matches, zero unexcused history matches and three existing exceptions. Code scanning reported zero open. Private secret-scanning and Dependabot counts were unavailable. An authorized security reviewer should reconcile open identifiers against packaged files and development-only tooling before distribution.
- [Native Windows](https://github.com/QuanKing20/Republic/actions/runs/49340807006) checked archive type, native extraction, unplugged startup, profile restart and actual storage pressure on Edge 158 and Chromium 160. Moved an Ohio D42 v11 career from verified #232 into a Unicode path. Damaged input preserved the live career. Quota failure retained prior and live data, showed an alert, allowed rescue export and recovered. Then the same browser profile retained the recovered autosave plus packed manual slots at quarters 120, 160 and 200. Each was loaded separately after browser restart and matched the original exported text. This exercises three ages of the same career. Cross-profile migration requires file export.
- A seeded quarter-seven election advanced on its real timer at 12, 30, 50, 72, 90 and 100 percent. Focus stayed in the broadcast through the final replacement and reduced motion produced the same winner. The harness advances the simulation and clears unrelated notifications before observing it.
- [Career acceptance](https://github.com/QuanKing20/Republic/actions/runs/49340806997) used the original six real-interface cases. California D12 obtained four agreements per mode and Ohio D8 one per mode. All reached enacted law in M0, M1 and M2. Nominee browser tests passed 2/2 with five round trips. The same browser installation supported 128/128 desktop checks across 1920×1080 and 2560×1440. This matrix does not imply every political career should win.
- [Endurance](https://github.com/QuanKing20/Republic/actions/runs/49340806983) recorded Ohio D42 over 200 quarters and Texas R8 over 160. Whole-quarter p95 was 248.2 and 283.7 ms respectively, with 11/11 and 9/9 exact autosave restores. Active Ohio D8 completed 160 quarters without a load failure or stored-field mismatch. Autosave still accounts for 80% and 78% of elapsed quarter time. Keep optimization work separate until a paired native test shows a benefit and preserves recovery.

## Accessibility follow-up

The [offline probe](access.cjs) exercised 13 screens in each of two desktop configurations with Playwright 1.62.1, software Chromium 158.0.8127.0 and axe-core 4.14.1. Compare [before](access-before.json) and [after](access.json). No horizontal document overflow, browser errors or automatic WCAG violations were recorded in this scope. The original review queue included labels on generic groups, badges and noninteractive map paths. Explicit roles cleared that rule in all 26 samples. Interactive state paths retain keyboard button semantics. The 1440×900 [Office capture](office.png) was byte-identical before and after the role edits. Save focus remained inside through 22 forward and 22 reverse tabs at each size, then returned on Escape.

Remaining manual checks include painted contrast and the close glyph versus its accessible name. Executive contrast measurements on 178 painted labels across four configurations had no below-threshold samples and a minimum ratio of 5.25. Those samples cover only the Executive preview. The 1280×720 layout with device scale 2 approximates a scaled desktop. Confirm physical Edge zoom at 100% and 200% with Windows Narrator, error announcements, the election winner and dismiss/return focus. Keep this open until a human records the result.

To replay, extract the inner ZIP into a temporary directory. From that directory run the probe with Playwright resolvable, CHROMIUM_PATH pointing to the Chromium executable and AXE_PATH pointing to the local axe.min.js file. The script writes office.png and access.json in the working directory.

## Backlog and follow-up order

1. Review [all 110 pinned PRs](backlog.md) before any closure. Forty earlier tips are ancestors. #123's schedule test is already present. Confirm downstream base branches, preserve historic reviews and archive redundant proposals only with authorization. The snapshot is a comparison of heads gathered during this review, not a permanent lock on other developers.
2. Retain #234 and #235 as provenance. The currently carried code already covers their intended recovery and security changes. Keep #237 open. Its later state-law evaluation work belongs to Freebuff. In the frozen game, a synthetic local law with no competing statutes gave an empty lgContext overlap list. Adding one same-quarter federal law produced a Federal entry and reduced the confidence score in src/office.js. A national measure may affect both the home state and its comparison states. Test the later state-only correction against the same fixture, the law ledger and seeded careers before separate adoption. Do not transfer acceptance to a newer #237 tip.
3. #228 obligation changes flow through #229. The alliance, office and world files matched between those two inputs. #231's existing credibility changes remain, while ELX election weighting stays off. Hold #236 and #238–240 for Claude's independent behavioral review. Leave #241, GPU tools and experimental storage work isolated.
4. Before any further integration, record the new base and candidate SHA, verify the resulting tree and rerun the appropriate gates. The integrated-alpha branch protection workflow was outside this PR target. This review cannot authorize that future merge.

## Evidence reuse

The PR kept four disjoint regression shards covering 197 files and invoked the existing four-way simulation path. The career job reused its Chromium installation for the nominee and desktop probes. The ZIP was built independently under Windows Git Bash, PowerShell and Linux. Its hash links the downloadable bytes to the hosted package. Neither a prior career result nor a green scanner job substitutes for this head.

From this evidence checkout run `python docs/desktop-242/package-check.py path/to/Republic.zip` and `node docs/desktop-242/verify.cjs`. The first reads Git objects without changing the candidate. The second checks the recorded jobs and exercises negative controls. They can recheck an unchanged bundle without paying the time cost of repeating a browser matrix. They cannot authenticate arbitrary log files or approve another SHA. Start with the pinned evidence commit and compare run IDs in GitHub. Run `python docs/desktop-242/inventory.py` with the pinned PR objects locally available to cross-check the saved path counts.

## Final results

All 197 regression files were assigned exactly once. Across four jobs, 1,582 tests passed, zero failed and one skipped because Playwright was absent. The career workflow separately executed that five-cycle browser test. Linux and Windows quick checks reported zero findings and the integrated browser reported zero graphical findings. [Full simulation](https://github.com/QuanKing20/Republic/actions/runs/49340807533) assembled all 109 cases from verified matching shards, then finished fuzz, soak, property tests and an exact planner rewind. This covered 104 careers, 4,160 quarters, 18 strategies and six states. Controlled scenarios and synthetic save downgrades supplement natural play. No claim is made about every historical save.


The [downloaded assembly](https://github.com/QuanKing20/Republic/actions/runs/49340807533/artifacts/16786457010) matched its logged SHA-256. The [distributed proof](distributed-proof.json) covers four shards with 109 distinct duration entries. Assembly reused 109/109 case results instead of simulating them twice. The summed job durations represent 178.86 worker-minutes, not elapsed time saved. The [report extract](simulation.json) records zero new findings and three known low-severity balance observations under BL-019.

| Strategy | Wins | Finding |
|---|---:|---|
| Legislator | 29/30 | QA-918259 |
| Organizer | 19/20 | QA-c43bfa |
| Planner | 10/10 | QA-0eab89 |

Before changing difficulty, predeclare more elections stratified by competitiveness, incumbency, primary versus general contest and party control. Compare each strategy with a matched baseline, separating uncontested seats and filing failures. Keep the current gate and seeds unchanged. The sample does not establish that all elections are easy.

The downloaded hosted Windows inner ZIP matched the independently built Linux ZIP byte for byte. The receipt verifier rejected fourteen altered or incomplete records, including a missing simulation case and a changed career seed. This is additional consistency evidence. It does not replace independent release review, private alert inspection or the target branch integration gate.
