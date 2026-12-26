# CH151 independent desktop save regression evidence

Target: exact commit `b2e7df0482694631cc87c12320ae9c01d3ae0cd9` (`desktop-preview` package, not modified).
Package check in every receipt: inventory pin `23712515e142628a7cd6d8cd8adf8cf71be6d6717ae949ea72989d29fc58b58c` valid, 2086 entries, 0 stale; runtime files unchanged.
Profiles: disposable Playwright persistent contexts in the system temp folder, deleted after each scenario. Saves and backups are synthetic (`Perf Tester`, fixed clock `2026-12-19T14:00:00Z`). No runtime edits, portraits, spending or production merge.

## How to run

From the candidate checkout with Playwright available (`NODE_PATH` pointing at the repository `node_modules` if needed):

    node candidate-qa/ch151-save-upgrades.cjs desktop-preview --out=candidate-qa/ch151-evidence/save-upgrades.json
    node candidate-qa/ch151-backup-transfer.cjs desktop-preview --out=candidate-qa/ch151-evidence/backup-transfer.json
    node candidate-qa/ch151-interrupted-saves.cjs desktop-preview --out=candidate-qa/ch151-evidence/interrupted-saves.json
    node candidate-qa/ch151-two-tab-slots.cjs desktop-preview --out=candidate-qa/ch151-evidence/two-tab-slots.json

Each suite starts the packaged desktop launcher (`tools/runtime-profile/desktop.cjs --no-open`) on `127.0.0.1:47725` and exits non-zero when a scenario fails. Failing assertions are intentional strict regressions and were not weakened.

## Observed result (2026-12-23, Node v26.14.0, win32)

27 scenarios: **21 passed, 6 failed**. Receipts: `save-upgrades.json`, `backup-transfer.json`, `interrupted-saves.json`, `two-tab-slots.json`.
Two additional full reruns of all four suites produced the same scenario names, pass/fail results and error strings as the receipts; every run reported the package inventory pin valid with 0 stale entries.

### Passed (21)

- Upgrades (5): legacy v10 plain slot and legacy v8 packed slot load/migrate to v11, save back as IndexedDB revision 1, preserve the raw legacy payload, reload exact (`legacyVersionedSlotsUpgrade`); legacy packed autosave Continue -> new autosave rev 1 while preserving raw legacy payload (`legacyPackedAutosaveUpgrade`); v1-v10 records load, advance two quarters and report v11, repeated migration gives identical RNG and save text, and v8-v10 keep the original RNG state; pre-v8 migrations build later institutions deterministically (`olderVersions1to10LoadAndAdvance`); revisionless format-1 IDB record displays with revision 0, loads exact and upgrades to rev 1 (`oldIdbRevisionlessRecordUpgrade`); damaged packed legacy payload shows as unreadable, offers no Load action, refuses load without replacing an active career, and leaves the raw payload untouched (`corruptLegacyPackedSlotRejected`).
- Backup transfer (5): real download export is byte-exact, corrupt file is rejected with a visible message and no career, fresh import is byte-exact, autosaves rev 1 and reloads/Continues exact (`exportFreshImportAndReload`); active-career import cancel keeps current save, confirm marks imported career unsaved while old autosave stays intact, saving to Slot 2 clears unsaved warning (`activeCareerImportFlows`); "Save this career to Slot 1, then continue" saves current career exactly then imports (`saveCurrentThenContinueImport`); v10 backup migrates to v11 and UTF-8 name + BOM/CRLF backup imports byte-exact (`legacyV10AndUnicodeBomImport`); future-version (v12), missing-version and damaged backups are rejected while an active career is running: prompt keeps the career, error is visible, autosave record and archive labels stay unchanged, and reload Continue loads the untouched career (`invalidBackupsKeepCurrentCareer`).
- Interrupted saves (7): pending manual save guards `beforeunload` and clears guard after commit (`pendingManualSaveGuardsUnload`); closing mid-manual-overwrite keeps the previous slot revision and text byte-exact, then retry writes revision 2 and reloads exact (`pendingManualSaveCloseKeepsPrevious`); closing mid-autosave keeps previous committed rev 1 and reload replays q2 byte-exact to rev 2 (`interruptedAutosaveCloseAndReplay`); aborted legacy upgrade write leaves IDB empty and legacy intact, retry writes rev 1 exact (`abortedLegacyUpgradeWrite`); aborted autosave keeps previous rev 1, shows Save failed notice and unload guard, reload replays q2 deterministically to rev 2 and clears error (`abortedAutosavePreservesPrevious`); failed first import autosave stays marked unsaved, shows the error, guards unload and leaves no record, then next autosave succeeds and clears error and guard (`importAutosaveFailureKeepsUnsavedGuard`); interrupted first import autosave guards unload, leaves no partial record/metadata, retry imports exact to rev 1 and reload Continues exact (`interruptedImportAutosave`).
- Two tabs (4): concurrent saves to the same slot with identical visible metadata produce exactly one rev 1 winner holding the winner's exact hidden cash; loser gets `/changed in another tab/i`, keeps its live state, and the conflict is visible in the losing tab; reload Continue loads winner exact (`sameLookingConcurrentWriteConflict`); two tabs importing the same backup into a fresh archive produce one rev 1 commit, loser reports conflict/unsaved, reload Continue exact (`twoTabsImportSameBackup`); two tabs loading the same legacy slot upgrade race: first upgrade write wins, stale second write is rejected `/changed in another tab/i`, legacy packed payload preserved, reload Continue exact (`twoTabsLegacyUpgradeRace`); control with identical visible labels saved 5 seconds apart: the later Slot 2 orders ahead and Continue loads it exact (`distinctSaveTimesOrderNewerSlot`).

### Failures (6) and reproduction steps

#### F1. RNG state 0 is reset to 1 on reload, legacy upgrade and backup import
Tests: `zeroRngRoundTripReload`, `zeroRngLegacySlotUpgrade` (upgrades suite); `zeroRngBackupImport` (backup suite).

Observed errors:
- `RNG state 0 must survive reload` (`1 !== 0`)
- `legacy v11 save with R=0 must keep RNG state 0` (`1 !== 0`)
- `backup import with R=0 must keep RNG state 0` (`1 !== 0`)

Reproduction:
1. Start a synthetic career and advance one quarter.
2. In the page run `R=(-0x6D2B79F5)|0; rnd()` (this advances `R` to `0`), then `saveText()`; the text contains `"R":0`.
3. Call `loadText(sameText)` or load that save through a legacy localStorage slot / imported backup file.
4. Observed loaded `R === 1` instead of `0`; an imported backup also autosaves `"R":1`.

Root cause: `desktop-preview/src/sim.js` `migrate` returns `{G:x.G,R:+x.R||1}`; `||1` treats a zero RNG state as missing. This changes the deterministic RNG sequence after reload/import/upgrade.

#### F2. Valid backup import is silently dropped when the load screen re-renders during the file read
Test: `importRenderDuringRead` (backup suite).

Observed error:
`valid backup import was silently dropped when the load screen re-rendered during file read: {"hasG":false,"q":null,"view":"load","on":1,"err":"","busy":"","pending":0,"metas":{"1":null,"2":null,"3":null,"A":null}}`

Reproduction:
1. Open the Load screen in a fresh profile and select a valid exported backup file in `#imp`.
2. Trigger any same-screen render while `FileReader` is reading (the test wraps `FileReader.prototype.readAsText` to call `render()` right after starting the read; in normal use an autosave completion, archive sync/refresh, or other state repaint can do this).
3. Observed after the read: no career loaded, still on the Load screen, no error message, no metadata. The selection disappears silently with no retry prompt.

Root cause: `desktop-preview/src/sim.js` `importSave` `current()` requires `generation===importGeneration&&career===G&&inp.isConnected!==false`; `render()` replaces the Load screen and disconnects the hidden `#imp` input, so the `FileReader.onload` handler returns early without setting `MN.txt` or `MN.importError`.

#### F3. Old career's autosave failure alert persists after importing a replacement career
Test: `staleErrorFromReplacedCareer` (backup suite).

Observed error:
`previous career autosave error persists after replacement: after import SB.errors.A="Save failed. The previous committed save is preserved. Export the current career or retry." alert=true | after manual save SB.errors.A="Save failed. The previous committed save is preserved. Export the current career or retry." alert=true`

Reproduction:
1. Start an active synthetic career, arm a one-shot storage write failure (test rejects `SB.store.write` once with `QuotaExceededError`), and advance a quarter so autosave fails. The game shows `SB.errors.A = "Save failed. The previous committed save is preserved. Export the current career or retry."`.
2. On the Load screen import a valid backup over the active career using "Import this file without saving".
3. Observed: the imported career loads, but the old save-failed alert remains visible. Saving the imported career to Slot 2 succeeds, yet the old alert still remains.

Root cause: `loadText` clears `SVWARN`/`SVFAIL` but not `SB.errors`; the import path does not clear errors for the previous active career/slot. `saveBrowserLoad` only deletes the loaded slot's error, so stale slot errors can also survive slot switches.

#### F4. Two live tabs with identical-looking slots in different positions tie on save order; Continue loads the older slot
Test: `identicalLookingSlotOrderingTie` (two-tab suite).

Observed error:
`Continue chose slot 1 (bestSlot 1) instead of the newer identical-looking slot 2: {"bestSlot":"1","loadedSlot":"1","oneOrder":1797688800001,"twoOrder":1797688800001,"oneTs":1797688800000,"twoTs":1797688800000}`

Reproduction:
1. Open two tabs of the same profile seeded with the same synthetic career; fix both clocks at `2026-12-19T14:00:00Z`; both tabs load the same q1 career.
2. In tab A change hidden state (`cash += 111`) and save Slot 1. In tab B change hidden state (`cash += 222`) and save Slot 2 after A's save. All visible metadata (`nm/off/home/when/p/app/age/ap`) is identical.
3. Reload and press Continue. Observed both slot metadata have `ts=1797688800000` and `continueOrder=1797688800001`; `bestSlot()` returns `"1"` and Continue loads the older Slot 1 snapshot instead of Slot 2 written second. The two saves hold different hidden cash/text.

Root cause: `metaOf` computes `continueOrder` only from that tab's own `SB.metas` and current timestamp (`ts*1000+1` or local increment); two tabs writing different slots in the same millisecond produce the same order. `bestSlot()` uses strict `>` on `continueOrder`, so an exact tie keeps slot order `A,1,2,3` and chooses the older slot regardless of which save was committed later. The control `distinctSaveTimesOrderNewerSlot` passes when Slot 2 is saved 5 seconds later, so the defect is the cross-tab same-millisecond tie.

## Notes and limits

- These tests run only the packaged `desktop-preview` candidate at the stated commit. Root `tests/` use a different runtime overlay and were not changed here.
- The failing scenarios are kept strict and expected to fail on this runtime until the runtime defects are fixed; no runtime files were modified in this branch.
- Pre-v8 migrations (v1-v7) create the later executive and court institutions using deterministic random draws, so the RNG state differs from the v11 save after migration while repeated migration gives identical R and save text. v8-v10 keep the original RNG state.
- Suite result JSON in this folder is copied from the actual runs; temp profiles and probe files were removed after the runs.
