# Unified CH110 desktop playtest (internal)
This is a successor of #447, not a production promotion. CH110 retained all 851 manifest-listed game files, including the prior graphics, 148-identity portrait catalog, Justice screens and all visual scripts. #447's 14 gameplay changes and storage/worker/renderer fixes are composed with the CH110 file set, plus #448 repeated conference provisions, #421 single bill projection per seat-map draw, and Freebuff #429 scroll reset. All historical root files and manifests are untouched. No new portrait art, no numerical acceleration.

## Reproduce
Obtain exact `Federalis-CH110-Integrated-Desktop.zip` (Library libfile_c33ac12da97c8191a4c0abe9c7ca0e89, SHA256 54a98fc9d0cda8664cc2606662c913f29957abaf9ccaa091eaba2e61c6e63263, #419). From a clean committed checkout with Python, Node 22+ and Git:
```
python tools/combined/build-v2.py /path/to/Federalis-CH110-Integrated-Desktop.zip ../FederalisUnified
node tools/combined/verify-v2.cjs /path/to/Federalis-CH110-Integrated-Desktop.zip
```
Build uses #447's authenticated desktop snapshot, verifies CH110 archive and each manifest member, applies source changes only against expected hashes, pins actual emitted inventory. The final archive contains only the extracted game and launcher files. Git/Python are build dependencies, not player dependencies. Launch by fully extracting and double-clicking START-FEDERALIS.cmd with Node 22+. Same fixed port as #447, 47725. Export old CH110 careers at port 47724 and manually import. Rollback retains graphics and gameplay, uses synchronous saves and original shell renderer. Backup before testing.

With Playwright and Chromium installed, set CHROMIUM_EXECUTABLE to the real binary. Run the following against the output:
```
node tools/combined/restart-v2.cjs ../FederalisUnified docs/tech-next/natural-walk.json restart.json
node tools/combined/save-v2.cjs ../FederalisUnified
node tools/combined/browser-v2.cjs ../FederalisUnified /path/to/extracted/Federalis-CH110 visual-results
node tools/combined/portrait-v2.cjs ../FederalisUnified portrait-results.json /path/to/zip
```
Save scenario adapter preserves original acceptance assertions, adds a wait for the actual career initialization and uses the CH110 menu button handler where visible text/naming differs. Portrait probe adapted from #420, same sample and checks. No source-pin or threshold waiver.

## Measured evidence
- 115/115 focused native Node tests on emitted files (105 prior plus eight conference tests and two Chamber projection tests). #421 source and #448 source/test exact Git blob verification. #421 fixture includes 54 seat-map comparisons; 435 projection builds per US House render become one. Real game four-draw median 19.2 -> 15.15 ms across six state/width comparisons; some individual draws slower, no universal FPS claim.
- Actual CH110 baseline vs combined at OH and CA, widths 1280/1440/1920, height 900: 90 route visits each, zero observed page errors, HTTP failures, broken images or document-width overflow, 36 screenshots. Median two-frame People/Office navigation 72.0 -> 74.25 ms across six samples. Carried scroll 220–223 -> 0 for all six combined runs.
- Five actual save browser scenario suites passed on packaged game; four process/browser launches and exact Q1/Q2 restart/rollback matches. New profile flags tested on legacy bookmarks, valid presentation overrides, and arithmetic forced off; modified game file rejected.
- OH and CA import from exact CH110 saved Q1 and both Continue byte exact; each advances to Q2 and saves. #447 OH/CA Q1 imports add only G.cat102 and G.pf75 portrait allocation metadata; all pre-existing fields unchanged and upgraded save continues exactly. No original portrait bytes modified.
- Portrait capacity gate remains FAIL: reproduced 1504/1608 painted and decoded, all 104 missing visible portraits in four Texas Q0/Q1 samples, 26 per sample. No duplicate files/shared identities/metadata mismatches. Needs new distinct reviewed art; do not copy portraits or lower gate.
- #447 full root workflows green. #448 new source-only sibling has four applicable gates green, full root regression fails historical package checks. New branch root gates will not certify this composed game.

## Outstanding qualification
The legacy six-case career driver expects initial standard chamber mode 0; actual CH110 default uses design mode 3. Its unmodified default run failed this assertion six times. On the standard #447 staged game with #448 and #421 added, Ohio seed 8 mode 0 still loses conference vote 46–52. Earlier isolated control omitting only #432 reached signed law; this is a balance/qualification issue, not authorization to weaken the vote rules. California previously passed all three modes of #447. The legacy regression fixture lost-office and project-history failures documented in #447 remain visible. #420 portrait capacity and #416 portrait age-fidelity remain blocked; do not promote the latter's failed/owner-unreviewed art. #411 career holdout is separate verified QA, not runtime code; prior Windows #424 blocked on missing pinned archive. Independent review and native Windows testing of this exact combined package remain open. No merge or production release.

Final extracted candidate: added validated `look=original&leg=original` bookmark options so the unmodified career driver's initial standard-mode assumption is satisfied. No change to default CH110 appearance. Re-ran all six legacy career-interface cases through actual HTTP on the final package: CA 12 modes 0/1/2 reached signed law, OH 8 modes 0/1/2 lost 46–52. No page errors. 3/6 accepted; release gate remains failed. See evidence-v2/career.json. The final archive differs from the initial portrait-tested archive only in the server launcher (design choices allowlist); emitted game inventory hash is identical. Re-extracted final archive; exact process restart/Continue and verify-v2 passed.
