# Windows packaged-game acceptance

What a player receives is `Republic.zip`, not the repository. This procedure checks that file on Windows, the same way every time, and says plainly what it does **not** prove.
Tool: `tools/qa/package-acceptance.js` (pure Node; also runs on Linux and macOS). Launcher for the owner: `QA\13 Check packaged game.cmd`.

## What the hosted `windows` job does and does not cover

The existing job (`.github/workflows/windows-compatibility.yml`) parses the PowerShell scripts and runs the QA launcher `qa-lab.ps1 -Task quick`. It **never builds or opens the packaged game**.
On Windows `tools/package.js` builds the zip with `tar.exe`, a code path no Linux run touches, so before this tool nothing automated checked the Windows zip. (An earlier QA note that treated the `windows` job as evidence of a packaged install overstated it; this document replaces that claim.)

## A. The owner's check (about 10 minutes, once per release candidate)

1. Install Node.js LTS from https://nodejs.org if it is not installed. Download or `git pull` the exact candidate; note its commit (the first 7 characters appear in the PR page).
2. Double-click **`QA\13 Check packaged game.cmd`**. The first run installs the browser test library into the folder (free, one time).
3. Wait for the last line. `PASS: ...` in green means every step below passed. Anything else: send `qa-report\package-acceptance\report.json`.
4. Optional, to prove the Windows zip is the same game as the Linux one: ask for the Linux run's `report.json` (hosted artifact or `qa-report/package-acceptance/report.json` from a Linux run of the same commit), save it next to the folder, and run in PowerShell:
   `powershell -File scripts\windows\accept-package.ps1 -Compare path\to\linux-report.json`
   Every packaged file must be byte-identical. A mismatch names the files; the usual cause is git rewriting line endings on Windows (`core.autocrlf`).

## B. What the tool checks (each step passes or fails by itself)

| Step | Catches |
|---|---|
| build with `tools/package.js` (`--build`) | the `tar.exe` path failing or producing an empty or odd zip |
| read the zip in Node | a damaged archive; records `sha256` of the zip |
| structure | backslashes or absolute or `..` names (Explorer and macOS extract them wrongly), more than one top folder, tests, tools, QA material, secrets or experimental portraits inside the package, any file `index.html` loads that the zip does not hold |
| extract with Node, CRC-checking every file, into a folder whose name has a space and an umlaut | a CRC error; code that breaks on `C:\Users\Jose Muñoz\Downloads`-style paths |
| extract with `Expand-Archive` (Windows) or `unzip` (elsewhere) and compare byte for byte | a zip that only one extractor reads correctly |
| open `file://...index.html` offline in each browser | page errors, console errors, failed requests, broken images, wrong title, an empty first screen |
| new game, eight quarters, save with the game's own function, **close the browser completely**, reopen the same profile, load | a save that does not survive a restart, or loads as a different career (byte-compared) |
| `--compare=report.json` | any packaged file that differs from another run |

Browsers: `msedge` (the Edge installed with Windows, which most players use), `chromium`, `firefox`, `webkit`, `chrome`. The default for the launcher is `msedge,chromium`.

## C. Hosted run on a Windows runner (free for a public repository)

`qa-review/windows/windows-package.yml.proposed` is a ready workflow (pinned actions, read-only permissions, report uploaded as an artifact). It is **not active**: copying it to `.github/workflows/windows-package.yml` is the integration lane's decision. It runs the same command on `windows-latest` and also prints how git checked out the line endings.

## D. Not covered (state this in any acceptance note)

- Windows SmartScreen, antivirus quarantine, OneDrive or network-drive paths, and files carrying the "downloaded from the internet" mark. Do these by hand: download the zip from the PR artifact, extract with Explorer, double-click `index.html` in Edge, play one quarter, close Edge, reopen `index.html`, load the save.
- Screen sizes, scaling (125% and 150%) and a real monitor: use the desktop Office checks.
- Performance on a slow PC.

## E. Reading a failure

`report.json` has one entry per step with `ok`, milliseconds and the first line of the error. A failing browser step names which of "no errors", "no broken images", "save survives restart" failed. Re-run with `--browsers=chromium` alone to separate a browser problem from a package problem.

## F. Known harness limit

The browser profile is created in a plain ASCII temp folder on purpose. Chromium on Linux with no locale cannot keep `localStorage` in a profile folder whose name has a non-ASCII letter (verified: the save disappears after a restart). That is a property of that harness, not of the game, and Windows browsers do not have it; the **game** folder is the one that carries the space and umlaut.
