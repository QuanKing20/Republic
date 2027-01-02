# Integrated technology lab — usable desktop package, not production release

This successor combines the exact delivered CH108 #414 e13d7e447a9d6ce60a6e09eaef5cf58f3d955af6 archive (Library libfile_4a61c18558148191ad6645ab0e147743, SHA256 133a4073e587193b0e0c8afd416ab1400671ce70792f4be029e8b04de3e115a5) with the #413 incremental shell and the partition/scalar source alternatives. Its original UI/util hashes match CH106 precisely. Both builders invoked from exact #413 sources using pinned CH106 archive. No copy from guesswork; exact 898-member CH108 input verified, 894 unchanged, only two game JS sources changed, old START-CH108 launcher/text replaced with explicit redirect notice, five new files (+ manifest). Original CH108 archive intact. CH108 runtime/energy, art and assets preserved. One normal ZIP, no nested ZIP.

**Deliverable**: Federalis-Integrated-Technology-Lab.zip, 19,620,413 bytes, SHA256 c8332613c3495dcacb325e7a888f830f3d540ec46aa8c0fc8d00a7f3ee79b46e, Library libfile_b8b1847f5f948191900fcd80f1fe3449 version 0; exact 904 ZIP member bytes re-read and CRC verified. Publisher's Linux Chromium tests, no actual owner Windows run. Extract once. Double-click START-TECH-EXPERIMENTAL.cmd or PowerShell:
```powershell
node START-TECH.cjs --ui --power=partition
```
Open the printed 127.0.0.1:47721 URL in a **dedicated test browser profile**. Default standard (START-TECH.cmd) runs CH108 worker save and original UI/power; experimental partition and scalar are mutually exclusive; select scalar with `node START-TECH.cjs --ui --power=scalar`, synchronous IDB with `--sync`. All modes share this lab's origin and database in the same test profile; previous CH108 47720 and original game origins remain separate. Wait for saves before closing; do not use important career, no automatic conversion. Invalid flags refused; allowlist verifies game manifest at launch, local only, GET/HEAD, no upload. Old CH108 launcher retired only in new package because original pin would fail; game file launch retains historical modes, not requalified here. Windows .cmd wrapper not executed in Linux.

## Actual combination evidence
Four arms: CH108 original worker, integrated standard worker, integrated UI+partition+worker, integrated UI+scalar+worker. Actual six-step wizard (two careers OH/CA, fixed Date for deterministic cosmetic defaults), 117 actual recorded gameplay controls in **each** arm, 468 actual actions including 48 quarter advances. Every step matched original CH106 normalized state (only G.en.t removed; raw hashes recorded), matched CH108 across modes. All 8 actual Continue pairs exact normalized state; 16 routes across four arms, 64 local screenshots, 16/16 exact PNG hashes, state, app/bar DOM, focus, scroll position. Both experiments retained all 3 shell nodes on repeated click. No gameplay state writes in the natural replay. Separate first attempt flag check erroneously assumed worker created before first save; corrected to test enabled and actual worker after advances. No game defect claimed. Coverage six quarters per career, not full career/presidency or full 120-screen atlas; earlier #409 Draft difference remains historically unresolved.

| Actual mode | OH median tick ms | CA median tick ms | OH median click-to-idle ms | CA median click-to-idle ms |
|---|---:|---:|---:|---:|
| CH108 base | 55.0 | 59.5 | 248.0 | 271.6 |
| Integrated standard | 47.5 | 55.5 | 236.8 | 246.1 |
| UI+partition | 52.5 | 51.5 | 241.6 | 228.9 |
| UI+scalar | 47.5 | 51.0 | 238.6 | 237.7 |

Six samples per arm/career, p95 is maximum; timing highly variable; standard-vs-identical baseline fluctuation demonstrates noise. Click-to-idle includes browser automation and settling, not displayed frame time. UI+partition OH slower than integrated standard, CA lower median; no generalized speed claim. Experimental flags remain explicit; default standard. Exact #413 scalar/partition math vectors remain applicable to unchanged math implementations, no new exhaustive math claim.

**Persistence**: same disposable persistent browser profile, five successive actual server/browser open cycles: standard Q1, partition Q2, scalar Q3, synchronous IDB Q4, standard-return Q4. Four actual Continued careers equal previous full save byte hash. Four real advances. In both experimental worker modes separate controlled NY fixtures: baseline commit rev1, hold 3 replies, fourth quarter blocked and manual save refused, explicit queue notice, reverse delivery commits exact rev4, deliberate pending-worker termination preserves exact last committed snapshot and live state/error, actual Save and quit recovers rev5, actual Continue exact. Synthetic worker termination, not OS crash or real quota. Eight HTTP status checks, port collision rejection, six evidence negatives. No live player saves.

## Developer convergence
Exact first parent #413 5d55a35110e75fb0f763d42fb5379e0dad5ee03e, second parent #412 bf3d2fd503f7f3c29982023fd9bbf250e70844dc, preserve exact shared test lock and new test path. #413 4 non-skipped workflow successes (tests/audit/studio/QA), Windows 50546726119 still active at check; #412 all four applicable successes. #414 audit/studio/QA success, tests queued/Windows active; no full merge acceptance. Source cache bug independently reproduced using actual prior and new fingerprint modules: core.filemode=false tracked and untracked executable chmod made old cache key identical while spawn failed EACCES. Fix schema/key v3, include stat.mode/uid/gid in framed file inputs and snapshot stability checks, include execution uid/gid/groups where supported. Revoke executable permission proves actual test runner does not skip old pass. POSIX tests skip Windows execute bits; ACL/time-varying external inputs not covered. Combined seven focused test files 64/64 pass in exact partial stage, includes shared-lock test and mode regression; not full local repository. Live handoff remains unverified with authenticated developer CLI, no auto scheduler. Registry retains #413 evidence. Keep independent hosted/Windows checks and integration gate, no production merge.

## Reproduction (scratch)
```sh
python "$LAB/build.py" CH108.zip CH106.zip candidate
node "$LAB/play.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/to/tech-next/natural-walk.json
node "$LAB/switch.cjs" candidate /path/to/tech-next/natural-walk.json
node "$LAB/backlog.cjs" candidate
node "$LAB/gate.cjs" exact/Federalis-CH76-Qualified-Combined-1219 candidate /path/to/evidence /path/to/tech-next/natural-walk.json
python "$LAB/pack.py" candidate Federalis-Integrated-Technology-Lab.zip
```
LAB absolute tools/qa/tech-integrated; exact extract CH108 once; Node 24.24.0/Playwright local Chromium (CHROMIUM_EXECUTABLE default /tmp/chromium), 1440x900. Fixed ports 47720/47721 free, unrelated servers untouched. No owner data or new spending. Do not merge unreviewed drafts. Independent full desktop atlas, Windows, complete combined hosted suite, crash/quota/legacy migration gates still pending.
