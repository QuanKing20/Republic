# CH56 evidence (author-run; not owner- or independently approved)

Reproduce: `node tools/ch56/build.js && node --test tests/ch56-comparison.test.js && node tools/ch56/browser.js` (axe-core 4.14.1 via `npm pack axe-core`, passed with `--axe=<path>/axe.min.js`).

| Check | Result |
|---|---|
| Node tests `tests/ch56-comparison.test.js` (build isolation, default parity, read-only drawing, parity strings, honesty copy, citizen desk) | 30/30 |
| Browser run `browser-results.json` | 225/225, 0 page errors |
| Default-off DOM + text equality, production vs comparison build (7 careers × Elections, Office, Legislature, State, People) and identical engine state `[G,R,DR]` | pass (painted-scene load classes normalised: `is-ready`, `--scene-w`) |
| Settings isolation (`rpsSetCh56` vs `rpsSet`) | pass, 7 careers |
| Real-click parity vs shipped screen (4 careers × explore, withdraw ask, Not yet, confirm withdraw, fundraise, first ad tier × A/B/C): identical `[G,R,DR]` after the same clicks | pass (72 checks; where a career has no such control in the shipped screen the variant must have none either) |
| axe wcag2a/2aa/21a/21aa, 7 careers × Elections+Office × Original/A/B/C (56 pages) | 0 critical/serious |
| Keyboard: Tab stops reached per page, `axe-keyboard.json` | recorded |
| Zoom 100/125/150/200% | **emulated** (viewport 1920/1536/1280/960 px at DPR 1/1.25/1.5/2), no horizontal overflow in 48 pages. Not a browser-UI zoom. |
| Screenshots | 1280, 1440, 1920, 2560 px for president-primary and mid (both screens, Original/A/B/C); 1440 plus scrolled for the other careers; emulated-zoom captures; contact sheets |

## Limits
- Author review only. No screen-reader or touch pass. Keyboard check counts reachable stops; it does not judge order quality.
- Governor/former Office contact sheets show the A/B/C desk now carries a Desk file below the fold; the first screen is unchanged from CH54 in intent.
- Unchanged Original screenshots were not re-captured beyond the 1440 baseline.
- The pre-existing shipped screens have their own contrast issues in some states; they are untouched.
