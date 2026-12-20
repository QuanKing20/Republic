# Republic CH110 V11 Playtest — Windows qualification

Independent Windows qualification for the assignment in #65 comment `7894231903` (owner-downloaded V11 ZIP, exact snapshot, CMD/Continue/export/import/rollback/favicon/missing-file control, and the incumbent House/Senate race-label defect through reload).

- Worktree branch: `freebuff/v11-windows-1220`, base #464 `c97b5c53926e12f334dcd9aadc48505a3364ef96`
- Owned paths: `tools/qa/v11-windows/`, `docs/verification/v11-windows/`
- No source files edited, no historical pin changed, no merge, no public release.
- Host: Windows `10.0.26300.10251`, Node `v26.14.0`, Playwright `1.65.2`, Chromium `chromium-1259/chrome-win64/chrome.exe`.
- Raw evidence: `raw/qualification.json`, `raw/incumbent.json`, `raw/exported-career.json` (synthetic export), `raw/screenshots/`.

## 1. Package identity verified before testing

The owner's actual downloaded archive was used, extracted outside the repository to a fresh temp folder (`%TEMP%\republic-v11-extract-145939`):

| Check | Observed | Expected / result |
| --- | --- | --- |
| ZIP path | `D:\Downloads\Republic-CH110-V11-Playtest.zip` | owner-downloaded V11 ZIP |
| ZIP bytes | `18,597,365` | `18,597,365` — match |
| ZIP SHA256 | `42ed61df5948400361fcb4e48db66b1029560a50252429fac9d9de999b525f7c` | exact match |
| Runtime snapshot files | `852` | `852` — match |
| Runtime snapshot hash | `e5d676fbe57f67e441eb3174ce30c0a6ca5735ea2586697ff621ce22b7e57a0e` | exact match (same pin as #63 V11 report `7894231705`) |
| `tools/runtime-profile/launch.cjs` SHA256 | `fc95d89e2046b96e78bf04f56dd9f2f23834e06656d792b14614111254016135` | recorded |
| `launch.cjs` favicon handler | `if(p==="/favicon.ico"){res.writeHead(204,security);res.end();return}` present before `snap.files.get(p)` | present |
| `START-REPUBLIC.cmd` SHA256 | `48ca93c05792f9c34ad8822c97a010a21b8962e7e52b1576c1d3d2dfdfeef5cf` | recorded |
| `ROLLBACK.cmd` SHA256 | `5270a47dd5ee01e53ecc4c013829322d39c2d9c3bd14a52e81f0c452f87e28a9` | calls `START-REPUBLIC.cmd --rollback` |

The harness refuses to test if the ZIP bytes/hash or the 852-file snapshot/hash differ from these values (`verifyPackage()` in both scripts).

## 2. Windows launcher, saves, favicon and missing-file controls

Script: `tools/qa/v11-windows/qualify.cjs` → `raw/qualification.json` (`completed: true`, exit 0).

- **CMD / default launch**: four real `START-REPUBLIC.cmd --no-open` launches; every launch printed `Snapshot e5d676… (852 files)`. `/` and `/index.html` return `302` to the fixed origin with default `?storage=idb&saveworker=1&tfui=1…` flags; rollback launch redirects with `?storage=idb&saveworker=0…` and no `tfui`. Browser flags observed: default `idb=true, worker=true, ui=true, power=off`; rollback `idb=true, worker=false, ui=false, power=off`.
- **Wizard / real UI**: created citizen `V11 Citizen` in OH via the real new-game wizard; advanced 6 quarters through the real UI and `nq(1)` button.
- **Export / import**: real Save & Load UI saved slot 1 at Q3; Export file produced 1,097,236 bytes with SHA256 `60b287a926ce978048aaa52015fc2deb3ee90aa7ba66550d288c8ddf9b85de33`, equal to current state. Advanced one quarter, imported through the real file picker and confirmation; imported state hash equals exported hash exactly (`60b287…`).
- **Rollback Continue**: after stopping server/browser, launched `START-REPUBLIC.cmd --no-open --rollback` on the same isolated profile and clicked Continue; Q6 state hash `85e9eb9d78b3b992cede60a71e372e09836e42d8d7c12f31e25029dab6fef91d` exact.
- **Default Continue / restart**: stopped and relaunched default on the same profile; Continue was exact (`85e9…`). Advanced one UI quarter to Q7, stopped/relaunched, Continue exact (`d0f3652d1181ec8bab24c111c6dc37d4705b2cf1cc273d63d1a8d3f871be553f`).
- **Favicon**: direct `GET /favicon.ico` → `204`, `HEAD /favicon.ico` → `204`, empty body; four Chromium CDP `/favicon.ico` responses all `204`; zero console errors, zero page errors, zero HTTP errors (browser responses/CDP), zero failed requests. The prior 404 favicon console noise is gone in V11.
- **Missing-file HTTP control**: `GET /missing.ico` → `404`, `HEAD /missing.ico` → `404`, `GET /missing-file.js` → `404`.
- **Missing/modified package-file controls (disposable copies outside repo)**:
  - Deleted `src/sim.js`: `START-REPUBLIC.cmd --no-open` exits `1` before binding; stderr reports `ENOENT … lstat '…\Game\src\sim.js'`; no `Snapshot` line / no server. (The launcher rejects it during `readSafe` with raw `ENOENT` rather than the friendly allowlist message.)
  - Modified `index.html`: exits `1` before binding; stderr reports `Missing or changed package file: index.html` with actual/expected hash; no `Snapshot` line / no server.
- **Isolation / cleanup**: every browser profile was a fresh `%TEMP%\republic-v11-*` directory; no owner profile or save was opened. Temp profiles were removed after the run.
- **Metrics (informational)**: 7 quarter samples p50 `227 ms`, p95 `410 ms`; 15 render samples p50 `55 ms`, p95 `158 ms`; JS heap 9.9 MB at Q0 → 29.8 MB at Q6; server working set ~81 MB; Chromium working set ~604–924 MB. These are single-host observations, not a performance claim.

## 3. Incumbent House/Senate race-label defect reproduced in the actual package

Script: `tools/qa/v11-windows/incumbent.cjs` → `raw/incumbent.json` (`completed: true`, exit 0).

Method: for each scenario a fresh isolated profile started the actual extracted package through `START-REPUBLIC.cmd --no-open`. After creating a citizen via the real wizard, the script used the package's own `seatPlayer()`, `syncSeat()`, `ensureCamp(1)` functions to install the new citizen as an incumbent in the existing seat (no source edits, no forced win). It then rendered the real Elections screen, saved slot 1 through the Save & Load UI, reloaded the page and clicked Continue, advanced with the package's `tick(1)` engine to the 2028 election, rendered and closed election night through the real UI buttons, saved/reloaded the outcome, and captured the values below.

Setup:
- House: citizen `V11 House Incumbent`, OH, age 45, seed 110; seated in OH U.S. House district 1 (replacing `Victor Larsen`), `G.off=4`, `G.run="seat"`, campaign year `2028`, phase `prim`, filed.
- Senate: citizen `V11 Senate Incumbent`, TX, age 45, seed 110; seated in TX U.S. Senate class 0 (replacing `Jordan Novak`), `G.off=5`, `G.run="seat"`, campaign year `2028`, phase `prim`, filed.

### Pre-election campaign (before and after reload)

| Field / UI | U.S. House scenario | U.S. Senate scenario |
| --- | --- | --- |
| Office (`OFF()`) / `G.off` | `U.S. Representative` / `4` | `U.S. Senator` / `5` |
| Campaign kind `G.camp.k` | `seat` | `seat` |
| Campaign chamber `G.camp.ch` / `CHN[ch]` | `USH` / `U.S. House` | `USS` / `U.S. Senate` |
| Short label `kn(G.camp.k)` | `legislative seat` | `legislative seat` |
| Known label `KN[G.camp.k]` | `State legislative seat` | `State legislative seat` |
| Rendered Elections screen | `ON THE PRIMARY BALLOT: STATE LEGISLATIVE SEAT`; `2028 STATE LEGISLATIVE SEAT · DEMOCRATIC NOMINATION`; log `you file for legislative seat` | same mismatch: `ON THE PRIMARY BALLOT: STATE LEGISLATIVE SEAT`; `2028 STATE LEGISLATIVE SEAT · DEMOCRATIC NOMINATION` |
| Save/reload campaign fields | kind `seat`, chamber `USH`, year 2028, off 4 persisted | kind `seat`, chamber `USS`, year 2028, off 5 persisted |
| Pre-election save hash | `9d46a55d…` before and after UI save (stable) | `071a711e…` before and after UI save (stable) |
| Pre-election reload hash | `5c9e188a…`; differs from pre-save full save text only in derived portrait cache `G.pf75` (`diff` keys `G` and `G.pf75`); campaign fields exact | `f4bcb2f7…`; same only-`G.pf75` difference; campaign fields exact |

### Election night and outcome (through save/reload)

| Observed value | U.S. House scenario (won) | U.S. Senate scenario (lost) |
| --- | --- | --- |
| `G.en.k` | `seat` | `seat` |
| `G.en.title` / rendered night heading | `2028 State legislative seat election` | `2028 State legislative seat election` |
| `G.en.yr` / `G.en.mine` | `2028` / `true` | `2028` / `true` |
| Winner / `G.en.w` | `V11 House Incumbent` (D), 70.8% | `Marcus Vasquez` (R), 61.1% |
| `G.en.cons` | `You are sworn in as U.S. Representative…` | `You lost. Your record, relationships and name recognition carry into your next campaign…` |
| `G.E` race headline | `You win the legislative seat race` | `You lose the legislative seat race` |
| Result screen heading | `V11 House Incumbent wins` | `Marcus Vasquez wins` |
| Office after election / `G.off` | `U.S. Representative` / `4` | `Former official` / `-1` |
| Post-election save hash | `2df3990fcff6a82c169e1f9ce9c5bb0112026637b55d8fec6d132f774cbb9d1a` | `ba18628220158b53cc620b5d78f8a77d8df27b9fc0b2c21e5e0210ebea9c6b8c` |
| Reloaded outcome hash | same `2df3990f…` (exact) | same `ba186282…` (exact) |
| Reloaded `G.en.title` / winner / office | unchanged after Continue | unchanged after Continue |

So both federal incumbents receive a `G.camp.k="seat"` campaign with the correct `G.camp.ch` (`USH`/`USS`), while every user-facing label on the Elections screen and election night says **State legislative seat** / **legislative seat**. Both the win outcome (House) and the loss outcome (Senate) were preserved through save/reload, and the wrong title persisted after reload. Zero console/page/HTTP errors occurred in either scenario.

### Code path responsible (read-only observation in extracted package)

- `src/sim.js:27` sets `G.run = G.off>=0 ? "seat" : "none"` for every officeholder after an election.
- `src/career.js:26-28` `kindFor()` only remaps `"seat"` for `G.off` 1/2 and returns `"seat"` for `G.off` 3/4/5 (state senate, U.S. House, U.S. Senate).
- `src/contest.js:40` `buildContest("seat")` correctly records the real chamber in `C.ch` from `pch()` (`USH`/`USS`) but leaves `C.k="seat"`.
- `src/campaign.js:5` `kn("seat")` returns `"legislative seat"`; `src/career.js:168` `mkNight()` sets `en.title = `${yr} ${KN[c.k]} election`` using `KN["seat"] = "State legislative seat"`.
- `G.en` does not carry a separate chamber field; the chamber is only available from the campaign (`C.ch`) before election night or from the held office. This is why the evidence records pre-election `G.camp.ch` together with `G.en.k`/`G.en.title`.

## 4. Remaining evidence gaps / notes

- `ROLLBACK.cmd` was content/hash-verified, but rollback was executed through `START-REPUBLIC.cmd --no-open --rollback` to avoid auto-opening a browser on the desktop; the double-click `ROLLBACK.cmd` wrapper itself was not run interactively.
- Missing runtime file deletion is rejected by `START-REPUBLIC.cmd` with raw `ENOENT` from `readSafe`/`lstat`, not the friendly `Missing or changed package file` assertion used for a modified file. Both block startup with exit 1 and no server, but the missing-file error message is not polished.
- The incumbent reproduction is a controlled setup through package functions (`seatPlayer`/`syncSeat`/`ensureCamp(1)`) rather than a naturally reached career; the election engine, UI rendering, save/Continue, and outcome resolution are the actual package code, and no win was forced (House won, Senate lost naturally). Quarter advancement used `tick(1)`; election night and its Close/Skip controls were rendered and clicked through the real UI.
- Pre-election full `saveText()` hash differs after page reload only because the lazy portrait cache `G.pf75` gains entries during reload/render; campaign kind/chamber/year/off are exact and post-election result reload is byte-exact. This is noted rather than treated as a campaign-state drift.
- No inter-machine test (clean Windows/Win10), SmartScreen/Defender scan, installed system Chrome/Edge run, double-click-browser test, or long-career soak was performed. No source fix was made or proposed in this lane; the defect is documented against the exact V11 package for the follow-up fix lane.
- `raw/exported-career.json` is the synthetic test export (1,097,236 bytes) kept only to allow hash re-checking; no owner save or profile was read or modified.

## 5. Reproduce

```bash
export NODE_PATH=C:/Users/dquan/Projects/Republic/node_modules
export CHROMIUM_EXECUTABLE=C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe

# Extract the owner ZIP outside the repo, e.g.:
#   mkdir -p /tmp/republic-v11-extract && unzip -q /d/Downloads/Republic-CH110-V11-Playtest.zip -d /tmp/republic-v11-extract

node tools/qa/v11-windows/qualify.cjs \
  D:/Downloads/Republic-CH110-V11-Playtest.zip \
  "$(cygpath -m /tmp/republic-v11-extract)" \
  docs/verification/v11-windows/raw 6

node tools/qa/v11-windows/incumbent.cjs \
  D:/Downloads/Republic-CH110-V11-Playtest.zip \
  "$(cygpath -m /tmp/republic-v11-extract)" \
  docs/verification/v11-windows/raw
```

Both scripts require the exact ZIP hash/size and 852-file snapshot hash above; they fail before testing if the package does not match.
