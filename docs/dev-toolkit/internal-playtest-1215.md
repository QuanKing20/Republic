# Internal desktop playtest — Republic candidate `145e968a`

**Internal testing only. Do not share this build publicly. No release is approved yet.**

## 1. Install and open the game

You need a Windows computer with Microsoft Edge or Google Chrome.

### Option A — use the verified package (easiest)

1. Open the GitHub Actions run:
   <https://github.com/QuanKing20/Republic/actions/runs/49563671180>
2. In the **Artifacts** section, download
   `Republic-desktop-145e968aa46f916a3ae4a51c2b2bff29cf031a03`.
   The package is kept for 14 days.
3. Unzip the downloaded file. It contains `Republic.zip` and `desktop.sha256`.
4. Unzip `Republic.zip`. Keep the whole `Republic` folder together.
5. Double-click `Republic/index.html`. The game opens in your browser.
6. You can turn off the internet. The game works offline.

The verified game archive is `Republic.zip`:

- Size: 14,622,432 bytes
- Entries: 588
- SHA-256: `bbb3053c74b2d0244657b69682d7af90e1aeca95a66fcd7a9610869269572b04`
- Optional check: in PowerShell in the download folder, run
  `Get-FileHash .\Republic.zip -Algorithm SHA256`. The hash must match the value above.

If the artifact has expired, on the development computer run
`git switch freebuff/final-acceptance-manifest-1215`, then `node tools/package.js`, then open
`dist/Republic/index.html`. On this development machine `dist/Republic.zip` is already the verified
archive.

**Saves:** the game saves in this browser on this computer. Use the game's **Save and quit** control.
Do not clear browser data for this profile during the session.

## 2. Play session (about 30 minutes)

1. Start a new career. Try more than one starting path if you can: citizen, organizer, or officeholder.
2. Advance at least eight quarters, including at least one election or campaign screen.
3. Save and quit. Close the browser completely. Reopen `index.html` and load the save.
4. Visit the main screens: Office, People, Elections, Chamber, Drafting, Laws, Executive, Courts,
   Nation, Economy, Energy, Press and History.
5. Look for: wrong or missing text, controls that do nothing, screens that feel empty or confusing,
   repeated paragraphs, broken layout, slow steps, errors, and saves that do not return exactly.
6. Write down each finding with the exact steps and the screen name. One issue per note.

Do not send raw save files, personal data, passwords, or private screenshots.

## 3. Optional structured feedback kit (developer only)

The feedback kit is not inside the game package. It stays in the repository as a separate,
development-only patch under `docs/playtest-kit/`. Apply it only to a disposable worktree; do not
modify frozen branch `freebuff/desktop-final-candidate-1215`.

```sh
git worktree add ../republic-playtest-1215 145e968aa46f916a3ae4a51c2b2bff29cf031a03
cd ../republic-playtest-1215
git apply --check docs/playtest-kit/playtest-kit.patch
git apply docs/playtest-kit/playtest-kit.patch
node --test tests/playtest-kit.test.js
python -m http.server 8137 --bind 127.0.0.1
```

Open <http://127.0.0.1:8137/QA/playtest/feedback.html>. The tester reads `QA/playtest/README.md`,
answers the 18 statements, and exports the JSON only after giving consent. No data is uploaded. Check
the export with:

```sh
node tools/qa/playtest/feedback-export.js --kind=feedback --check <export.json>
```

The kit is an addition only; `git apply` refuses if a target file already exists.

## 4. What this session decides

The automated gates and package integrity pass on candidate `145e968a`. This playtest checks what
automation cannot: whether the game is clear, enjoyable, believable and visually finished. Merge
and release stay on hold until this human review, independent technical review and owner approval are
complete. See [`final-acceptance-manifest-1215.md`](final-acceptance-manifest-1215.md).
