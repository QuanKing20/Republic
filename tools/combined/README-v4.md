# CH110 v4 desktop — current saved-career confirmation
Exact #454 v3 successor; only emitted save-store.js, save-browser.js, menu.js and opening.js differ. Existing assets, gameplay, historical pins, save format and launch origin unchanged. No new arithmetic modes.
## User-visible defect and fix
A title tab that cached Autosave Q1 could still Continue Q1 after another tab had recovered Q2 into a manual slot. Both worker and rollback reproduced the stale load. Continue now checks all four slots without authorizing any writes; if the newest label changes, it displays the updated archive and requires a second click. The loaded slot is rechecked against the refreshed record before replacement. A previously empty menu can discover new saves by entering Load career without reload. Explicit manual slot loading remains available. Read errors stop Continue rather than silently substituting older data. No background focus polling; explicit menu actions refresh. Reading the archive is not permission to overwrite.
## Reproduce
From this exact checkout, Node 22+, Python and Git, with exact CH110 ZIP from README-v2:
```
python tools/combined/build-v4.py /path/to/Federalis-CH110-Integrated-Desktop.zip ../FederalisUnifiedV4
node tools/combined/verify-v4.cjs /path/to/Federalis-CH110-Integrated-Desktop.zip
node tools/combined/v4-continue.cjs ../FederalisUnifiedV4
node tools/combined/restart-v2.cjs ../FederalisUnifiedV4 docs/tech-next/natural-walk.json restart.json
node tools/combined/save-v2.cjs ../FederalisUnifiedV4
```
Set Playwright installation and CHROMIUM_EXECUTABLE as in README-v2. Play by extracting once and running START-FEDERALIS.cmd with Node 22+ on Windows. Stop old launcher and back up existing careers; same 47725 origin. ROLLBACK.cmd preserves fixes and disables retained rendering/worker.
## Evidence
- Original v3 both worker and rollback open stale Q1 (0/2 confirmed). New v4 both modes confirm slot 1 Q2, exact Q1 A and Q2 manual save preserved (2/2); no unauthorized slot overwrite after peek, empty title discovers new slot via Load career, no JS errors. Actual browser career wizard, quarter advance, intentionally injected autosave failure, manual slot save and Continue.
- 142/142 focused Node 24.24 tests, both desktop profile redirects, tamper rejection and 851 inventory entries. Process restart test passed with exact Q1/Q2 restoration and rollback. All five prior actual browser save scenario suites passed, including clock correction, occupied import, legacy conflict, unsaved-quarter protection and failed-worker recovery.
- V3 previously passed 6/6 legacy career cases, not rerun for this isolated storage change. No simulation source changed. #454 hosted audit, tests, QA and visual-studio passed; ten workflows skipped. No claim those root tests qualify the composed artifact.
- v4 ZIP 18,590,878 bytes SHA256 ee6f4772ab08467a46fdee426fceaf4ac4984bc480fab437e6f78a3fe3939c69; inventory 325284f81c136f4b56293a42c93eb8458d517c9a4ef38d5341f19b2f1cd4a23b. Extracted bytes identical to tested build, CRC and runtime manifest verified.
- Remaining: independent review, Windows-native testing, #420 Texas portrait capacity, higher-office and default-design full career qualification. No merge, production release or spending.
