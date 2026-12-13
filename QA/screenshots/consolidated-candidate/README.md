# Consolidated desktop candidate — evidence

Measured on source commit `3463f8014a1361987a72068292dd0f5b22191d2a` (Chromium 158 via the cloud sandbox's Playwright; desktop only, no mobile work). This folder is a record of one revision; later commits that change `src/` invalidate it.

Contents of the candidate: #200 (Legislature M1/M2 and natural career testing, with E-1 to E-4 closed), #196 (Executive L2 polish; #192 already carries the opt-in Executive preview and the district save correction), #198 (nominee save determinism). Not included: #199 visual measurement, #201 and the Courts branches.

## What was run on this tree
| Gate | Result |
|---|---|
| `tools/qa/gui/career-interface.js` (six natural citizen-to-law careers, CA 12 and OH 8 on Original, M1, M2) | accepted true; all six legislative-slice-reached; CA 4 agreements, OH 1 each; log in career-interface.log |
| `tools/qa/gui/legislature-combined.js` (settings, reload, campaign, committees, keyboard, vote delta, navigation, one-shot rendering fault recovery) | passed; log in legislature-combined.log (the TypeError printed there is the injected fault being recovered) |
| `tools/qa/art-director/integration-optin.js`, `optin-resilience.js`, `executive-parity.js`, `executive-polish.js` | rejects [] / no failed goals; captures regenerated |
| `tools/qa/save/gov-integrity.js`, `nominee-browser.js` | rejects []; evidence regenerated in QA/screenshots/save-integrity (gov.json no longer carries either stale side) |
| `tools/qa/gui/legislature-timing.js` (this sandbox, ms per full re-render, 1440x900) | 99 seats: Original 14.7, M1 20.8, M2 19.5. 435 seats: Original 31.1, M1 53.3, M2 48.6 (timing.json.txt). Absolute cost; the sandbox is slower than a desktop, and M2 is not slower than M1. |

## Reconciliation notes
- #196 and #198 merged into #200's tree without source conflicts; all conflicts were generated evidence (art-executive-optin, save-integrity/gov.json). Neither stale side was kept: all were regenerated here.
- The combined shell's ribbon above the Executive desk is 104 px on the Linux sandbox (91 px on #196 alone), so the Governor's fold at 1280x720 is 545 px, not 558. The test's fixed 558 was replaced by the invariant (fold = dock edge − ribbon, at least 500 px) and the first-option-clear-of-dock assertions remain (first option at 422 px).
  - *Added 2026-12-13 (N-1).* On Windows Chromium 159 the same ribbon wraps to 91 px and the same desk folds at 558 px. The 13 px is platform text wrapping, not a shell change; the figure is not a property of the shell.
- E-1: the career-closure evidence (df36477) is now committed on the branch. E-2: medianDelta recomputed from columns in all three paired files and defined as #200 minus #197. E-3: per-run medians shown; the 435-seat M2 cell is no longer presented as a regression. E-4: career-interface.yml now triggers on tools/qa/gui/career-gate.js and tests/career-gate.test.js. The two limits noted by the reviewer are written beside `judge()`.
- career-closure/ remains the historical record for df36477; this folder is the record for the combined revision.
