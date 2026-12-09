# Courts and Justice: round 3, from candidates to the game

Round 3 began as a recovery of two competing implementations and a set of visual candidates. It ends with the two
workspaces rebuilt **inside the game** — `src/govui.js` (Courts) and `src/justui.js` (Justice), with their styles in
`src/ui4.css` — because a gallery of alternatives cannot be played. This note records what was kept, what was
reproduced, what was corrected, and what remains.

## The two hosted failures, reproduced and closed

Both recovered pull requests were green locally and red in CI. The failures were reproduced on their own heads, in
clean worktrees, with the same commands CI runs:

| PR | Head | Failing gate | Reproduced cause | Resolution in production |
| --- | --- | --- | --- | --- |
| #178 | `f343f6c8` | `visual-atlas` (job 148160075287) | `gameplay-art-preview.js:305` waits on `[aria-label="Judicial report"] .subnav` → button "Federal courts". The redesign had moved the jurisdiction switch out of `.subnav`, so the locator timed out after 30 s. | `vCt()` keeps one `.subnav` with "Federal courts" / "<state> courts", each `aria-pressed`; a test asserts that exact structure. |
| #179 | `db12cb5c` | `test` + shard 2/4 (jobs 148163183061, 148160110558) | 1. "every Justice measure on the row is a number": the row no longer had six `<div class="kp"><small>…</small><b>n</b>` measures. 2. "each report banner names the scope of its report": `vJust()`'s masthead no longer printed the scope line. | Both contracts are asserted in `tests/courts-justice-workspaces.test.js` against the live screens, and the six measures carry real trend lines. |

The `visual-atlas` job also failed on #179 for the same Courts locator, because that branch inherited nothing that
restored it. Nothing in the production work depends on either PR's code; the contracts do.

## What the production screens are

**Courts** (`vCt`) is one sheet: the painted chamber in the masthead, then a bench strip with the elevation of the
courthouse drawn beside it, the live decisions, the bench on a 3×3 grid (a vacancy is a brass medallion, not a missing
image), the docket with a four-stage funnel, the recent decisions with the margin that decided each one, the precedent
register grouped by the question it answers, and a "how a case moves" disclosure.

**Justice** (`vJust`) is the state as a system: six measures, each with the trend the model actually recorded (a
sparkline is drawn only from `J.h`), a briefing that leads with the change, the two series charts, a standing panel that
places the state among the other forty-nine on violent crime, imprisonment and re-offending, the institutions behind the
numbers, the justice laws in force, and the nine policy levers.

Both screens are the game's own: they call `xNom`, `ctAdv`-driven state, `CTV`, `JSUB`, `jDraft` and `openPro`, and
nothing else. The masthead for Justice has no painted asset (`assets/scenes/justice-institution.webp` does not exist),
so its header is a drawn colonnade in CSS rather than an empty panel.

## Defects found by measuring, then fixed

- **The Justice Draft buttons could not be clicked.** `.sm` was written as an SVG map-label style
  (`fill:#fff;pointer-events:none`); unscoped, it also matched every `<button class="s sm">`. The Justice, Energy and
  Almanac actions were dead for players. Scoped to `svg .sm`, with a test that fails if the rule loses its scope.
- **A vacancy had two competing places to fill it.** The decision on the desk and the card below printed the same
  nominees. The card now yields to a live decision and returns when there is none, so a vacancy is never a dead end and
  never a duplicate.
- **Nine seats did not read as a bench.** The portrait grid used `auto-fit`, producing 4/4/1 on a wide screen; it is now
  three columns at every desktop width.
- **`41th lowest of 50`.** Ordinals are now computed with the 11–13 rule.
- **A closed case did not say how it was decided, or pretended one judge was a vote.** A single district judge's
  decision printed "Closed: measure upheld by 0–1", which reads as a court voting against itself; the record now names
  the judge. A three-judge appeal still prints its real margin (`by 2–1`).
- **Each bench showed the other court's decisions.** The state courts view listed a federal lawsuit decision, and that card counted "5 of 8 justices" above a seven-judge state bench. Decisions now belong to the court that will hear them, and a state decision says "judges".
- **A full bench claimed a vacancy.** With all seven state seats filled, the nominee card still said a vacancy waits for the governor. It now says every seat is filled and a nomination appears when a justice leaves.
- **Two lawsuits over one act were indistinguishable.** Each decision card now carries its docket number and filing
  quarter, so the player can tell which suit is which and which was already answered.
- **The bench panel and a justice's own card disagreed about "centrist".** The panel cut at ±.15, the card label at ±.2,
  so a justice printed "centrist" could be counted as a liberal or a conservative; the nomination card printed a mean
  ("centrist") and, in the same sentence, said the bench "leans right". One band function now feeds the panel, the card
  attribute and the prose; the card prints the split (for example "4 liberals, 0 centrists, 4 conservatives"), and a
  tie says "evenly split".
- **The Convictions measure had no trend, and its rate was the wrong one.** A 90% court-budget cut left the card
  saying "42% of cases filed end in conviction" while the model convicted about 4% of filed cases. `J.cf` (filed cases
  that end in conviction) is now the measure and is recorded at each quarter's closing value; `J.cr` remains the model's
  chance per case heard. The backlog sentence also stops printing a duration no institution could have (it once read
  "1,267 months"). Older saves have no point until the next quarter, and a line needs three.
- **The bench strip mixed "filled" with "confirmed" and printed "1 q".** The sentence now says "seats confirmed", and the
  next ruling is a number with "quarter away" or "quarters away" under it.
- **Malformed case records crashed the screen.** A case without `inv` threw inside `caseH`; the field is now optional.

## Long careers, old saves and state vacancies (cycle 2)

- **A 160-quarter career** keeps 60 ten-field history rows. The Convictions card prints the live filed rate, the spark ends at the closing quarter, all six trends draw, and no `undefined` or `NaN` reaches the page (`tests/courts-justice-lifecycle.test.js`).
- **A save whose history rows have nine fields** (the earlier schema) loads and renders five trends. The Convictions card falls back to the recorded chance, and the next quarter writes a ten-field row with a finite fraction.
- **A state vacancy** opened with the player as governor names the State Senate, counts `6 of 7 seats confirmed, 1 vacant`, and is filled through `xNom`. A vacancy record now exists exactly when its seat is empty.
- **A confirmation card** now states the chamber size and the votes needed (for the U.S. Senate, `100 members and 51 votes confirm`), so the outlook range has a threshold on the same card. The card is visible in the recaptured federal Courts screenshot.
- **Fixed:** `ctBench` rebuilt the vacancy list with `.filter` while `ctNom` could seat a staff pick inside the callback, so a filled seat kept a phantom vacancy for a quarter. The loop now removes filled entries explicitly and never reassigns the list around `ctNom`.

## Hosted CI correction: one judicial classifier (audit 7561064949)

- **The atlas cut at ±.15 while the game cut at ±.2.** `ph()` labels a justice centrist inside ±.2 and the bench cards use the same cut; the older panel used ±.15 and was already corrected in round 3. The atlas expectation now uses `<-.2`, `|ph|<=.2` and `>.2`, so its count agrees with the model instead of a private threshold.
- **The bench summary had regressed to raw counts.** It now says `The bench leans liberal`, `leans conservative` or `is evenly split`, and prints counts only when a seat is empty. The U2/U3 workspace contracts at lines 95 and 165 pass again.
- **`ph()` was asymmetric at exactly +.2**: the label said moderate-conservative while the band said centrist. It now takes the centrist branch from `phBand`, so ±.2 are both centrist.
- **New tests** pin the boundaries (-.551, -.55, -.201, -.2, 0, .2, .201, .549, .55), label/band agreement, a 4-4 tie with a centrist, a 5-4 lean each way, a vacancy, and the seven-judge state bench. The atlas and its calibration pass locally; all four regression shards pass (1353 tests).

## Evidence on the branch head

- `node --test tests/courts-justice-workspaces.test.js` — **18/18**, covering the atlas locator, the bench strip's
  counts against the model, the stage funnel's sum, opening a case and reading its ruling (a single judge is named, a panel prints its vote), docket-numbered lawsuit decisions, the jurisdiction of each decision against its bench, the six measures and every sparkline point for point against its own recorded series, the filed conviction rate under a backlog, the standing ranks against a recomputed ranking, the comparison table, purity (no `rnd()`,
  no state change), escaping, and every control's handler.
- `npm test` — the full suite, on the exact head.
- `node tools/qa/courts-justice/preview.js` — four captures at 1440×900 and 1920×1080, a fresh page and a freshly seeded
  state per capture, captures and interactions on separate pages, accessibility measured at each width, and the output
  directory refused if it already exists. Report: `qa-report/courts-justice/v5/report.json`, preview page
  `qa-report/courts-justice/v5/preview.html`.
- Interactions verified in the browser: the jurisdiction switch, opening a case onto its provisions, the docket funnel,
  a nomination through `xNom`, the fifty-state comparison, drafting a justice bill, and the standing markers.

## Published evidence

`qa/screenshots/courts-justice/` is committed, not ignored, so a reviewer can open it through GitHub:

- `index.html` — before/after pairs at 1440×900 and 1920×1080, full-scroll links, the functional evidence table and the
  provenance block. Open it by double-clicking; every image is beside it.
- `before/` — the base revision `76c15a6b`, captured from a worktree of that commit.
- `after/` — the branch head, captured from the working tree.
- `manifest.json` in each directory — the commit, branch, capture time, the state hash and the SHA-256 of every image.

Both revisions were captured from the **same seeded state and setup**, so a pair differs only by the
revision. The recorded full state hashes differ (455c9f77… before, f746c754… after) because the after revision adds the conviction rate to each history row. A controlled check, `node tools/qa/courts-justice/verify-state.js --a=. --b=<base root>`, shows the shared projection of the after state is exactly the before full hash (455c9f77…): one seeded game, with the added field as the only serialized difference. `QA/screenshots/courts-justice/state-equivalence.json` records both roots and hashes. Reproduce with `node tools/qa/courts-justice/publish.js --label=after`, the same command with
`--label=before --root=.review/base --sha=76c15a6b`, then `--index`.

## Retired

`tools/qa/art-director/workspace-pack.js`, its verifier and the twelve prototype files are removed. The #63 review found
the packer deleted its own output, captured at one width, interleaved actions with screenshots and measured
accessibility once — the opposite of what the new capture tool does. Historical packs remain on disk under
`qa-report/art-director/` (ignored by Git). Nothing in `src/` from the old prototypes survives except the ideas.

## Limits

- Captures are 1440 and 1920 only; the game's sub-1000 px layout is unchanged and untested here.
- The Justice masthead's colonnade is CSS, not an approved painting: it is a surface, not artwork, and the artwork
  pipeline for `justice-institution` is still open.
- The docket is empty on a fresh state until laws or orders are challenged; the empty state says so rather than drawing
  a funnel of zeros.
- The visual judgement of these two screens is the owner's; this lane verified layout, contrast, overflow, interaction
  and model agreement.
