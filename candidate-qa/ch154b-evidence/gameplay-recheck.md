# CH154B independent rechecks (#852, #780, #829, #836, #838)

All browser/launcher runs used disposable profiles and dedicated loopback ports. No real saves were touched.

## PR #852 exact head `4a3ad4a9fb5eba161092acf7a939b15565eb73b1`

- Actual launcher coverage (`candidate-qa/preview-resource-coverage.cjs --browser`, copied from #852):
  - PASS, exit 0: `{files: 2094, hash: "0336f39d6fad90538914b62960ef2c937db9ff32c3153ebb1bb4ade9f8a4a746"}`, 180 local references checked, failures `[]`.
  - Log: `852-coverage.log`.
- Independent browser audit (`candidate-qa/ch154b-852-browser-audit.cjs`, 17 checks PASS, exit 0):
  - Launcher receipt: 2094 files, hash `0336f39d...`; all 180 local index references return HTTP 200 with non-empty correct content type.
  - `ch151-focus.css` and `ch151-focus.js` are referenced and active; `window.__ch151Focus === true`; story content is present.
  - `slTick` is a function and runs; Stories screen renders content; Advance quarter button increases `G.n.q`.
  - Draft Analyze bill moves focus into the Draft view (`.draft-analysis-title`); Laws screen renders content/controls.
  - Legislature action does not drop focus to `<body>`; Escape closes the drawer and focus remains in main.
  - Zero page errors; zero script console errors.
  - Screenshots: `852-shots/852-{startup,stories,advance,draft-editor,draft-analysis,laws,legislature}.png`; receipt `852-shots/852-browser-audit.json`.
  - Finding: Stories requests `assets/scenes/situation-room.webp` and gets HTTP 404 plus one console resource error. The file exists on disk. `assets/scenes` has 20 webp files, while `inventory.json` has 20 `assets/scenes/` entries that include two non-webp entries; `people-hall.webp` and `situation-room.webp` are the two scene files missing from the runtime inventory. Index.html references are still 180/180, so this is a pre-existing dynamic scene gap, not an index reference gap.
- `tests/storylines.test.js` on exact #852: 25/25 pass.
- Full `candidate-qa/ch151-draft-laws-legislature.cjs` on exact #852: 506 checks, 493 pass, 13 failures across 12 configurations (74 screenshots in run directory). Summary in `852-ch151-summary.json`, log in `852-ch151.log`.
  - Repeated failures: Draft review controls below the fold / focus not in viewport at 1280x720 and 1440x900, Draft Review focus at 100% and 125% scale, Draft suggestion chips and editor first-screen fit at 125% scale, Draft review card buttons fit, and U.S. House seating plan tiles under the 4.4 px threshold (`minW 4.19`, `minH 4.2`, 435 tiles inside). These persist on #852 exact.

## Earlier PR rechecks on latest preview

- #780 head `a7b44c9e`:
  - `tests/budget-deficit.test.js` exact PR test fails: `a paid-for step must still be able to win false !== true`.
  - `tests/budget-why.test.js` exact PR test fails: `'talks' !== 'done'` in `a budget that passes says so and what it changed`.
  - Latest preview versions of those tests pass: budget-deficit 1/1, budget-why 3/3. The PR head tests are stale against current preview behavior.
- #829 head `2e3c24c8`:
  - `tests/office-election-prep.test.js` exact PR test: 3 pass / 4 fail on latest preview, due to stale money/filing expectations (e.g. expects `R$144seatOH`, actual `R$203,000`; expects filing date null, actual `February 4, 2028`; expected `{open:true,left:3,txt:'February 4, 2028'}`, expected null).
  - Latest preview version of office-election-prep passes 8/8.
  - `tests/office-slot-labels.test.js`: 3/3 pass, hash matches PR #829.
- #836 head: `tests/exec-first-day.test.js` 6/6 pass, hash matches PR #836.
- #838 head: `tests/cabinet-own-party.test.js` 3/3 pass and `tests/dispute-costs.test.js` 3/3 pass; hashes match PR #838.
