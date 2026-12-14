# Owner playtest readiness and visual review — 2026-12-14 (T10)

Branch `freebuff/owner-playtest-review-1214` from `f23b1ea0d4148526be5b91d63c54dec64b46b9d8` (the released #255 snapshot). No `src/`, `assets/`, dependency, workflow or save-shape change. No new artwork, no generation, no distribution, no hosted CI wait.

## What this lane adds

| Path | What it is |
|---|---|
| `QA/playtest/README.md` | The T10 consent-first test guide: consent, spoiler rules, a 75-minute session with six checkpoints, how to answer, how to hand the file back, stop conditions. |
| `QA/playtest/model.js` | The one source of the six areas, the 18 statements, the fixed session facts, the seven reviewed pictures and the export allowlists. The pages, the checker and the tests all read it. |
| `QA/playtest/feedback.html` + `feedback.js` | The feedback page: 18 statements, a "not seen" answer, one first problem with a severity, optional notes, session facts from lists, a local draft, one JSON export. |
| `QA/playtest/art-review.html` + `art-review.js` | The owner's artwork sheet: seven pictures, before and now, the now copy at 2× density, the studio's numbers, and one verdict per picture (keep / hold / new). |
| `QA/playtest/kit.css` | Shared page style. Paper and ink, like the game. No web font, no image, no request. |
| `QA/playtest/VISUAL-REVIEW.md` | The written review of the real captures, with priorities by player impact. |
| `tools/qa/playtest/feedback-export.js` | The checker and the summariser: `--check` refuses a bad or private file, `--summary` prints a table for the ledger. |
| `tests/playtest-kit.test.js` | 16 tests over the model, the pages and the checker. |

## The feedback system

- **Six areas, in the owner's order**: graphics, immersion, gameplay depth, navigation, enjoyment, replayability. Three statements each, each one naming a thing a tester can point at.
- **A score of 1 to 5** in words ("No" … "Yes"), plus **"Not seen"**. Not seen is stored as 0, never as 1: a screen the tester did not reach must not pull an average down, and the summary prints how many statements were not seen beside the mean.
- **One first problem** with an area and a severity (stops play / annoys / small). One problem is answered better than ten.
- **Notes** per area and for the first problem, optional.
- **Session facts from fixed lists only**: screen band, zoom, minutes, how far the tester got, input. The page reads nothing from the browser.
- **A local draft** on every change, so a closed tab does not lose the session. The draft lives in the page's own storage and leaves only through the export button.

## No private data, by construction

- The export allowlist is a closed list. A key that is not on it fails the check, so a private field cannot travel by accident.
- Free text is left out unless the tester ticks "Include the notes I typed". Without that tick the file holds scores and fixed choices only.
- The checker refuses any string that looks like an e-mail address, a home folder (`C:\Users\…`, `/home/…`), a phone number, or a link with a query. It names the field so the tester can remove it.
- Consent is a gate, not a note: the export button is disabled until the box is ticked, and a file with `consent: false` is refused by the checker.
- The page makes no request. The browser check below recorded 33 requests, every one to the local server, all of them the page's own `.html`, `.css` and `.js` and the seven captures.

## The owner artwork sheet

`QA/playtest/art-review.html` shows the seven pictures a player meets first: Executive, Office, People, Elections, Press, Chamber and Courts. Each row has the before capture, the now capture, the now capture at 2× density, and the studio's own numbers (scale, share of the picture shown, heading contrast, rendered sharpness). The full page with every measurement is `QA/screenshots/art-desktop-polish/index.html`, built by the #255 studio run; this sheet neither re-measures nor re-generates anything.

A verdict is `keep`, `hold` or `new`. There is no fourth option and no default: a picture is not approved by a robot, and an unreviewed row is absent from the file, not assumed.

## The visual review, by player impact

Full text in `QA/playtest/VISUAL-REVIEW.md`.

| # | Finding | Seen on | Size of the fix |
|---|---|---|---|
| 1 | **Executive: the band under the banner is empty.** The duplicate suppression I added in #255 removed the second painting and left about 1,100×145 px of nothing under the banner. | every visit to a core tab | CSS + one room choice |
| 2 | Press: two rows of tabs and an empty right half; the edition card sits on the busiest part of the painting. | every press visit | CSS + one string |
| 3 | Office and People open with nearly the same room (`legislative-office` and `citizen-office`). | second tab of a session | one banner choice |
| 4 | Elections: the cycle card cuts the painting's brightest window. Contrast is fine (10.53:1); composition is not. | every election | CSS |
| 5 | People: the relationship bar can look empty at 0 friendly / 98 neutral. | first People visit | CSS |
| 6 | At 2× the painted plates are doubled by the display and read soft. | high-density screens | needs a larger source; no new art now |

Items 1 to 5 are layout. None needs a picture, a GPU job or a new tool. Item 1 is a defect in my own #255 change and is the first thing to fix.

## Checks run on this branch

- `node --test tests/playtest-kit.test.js` — **16 tests, 16 pass, 0 fail**.
- A real session in Chromium against `http://127.0.0.1:8137/QA/playtest/` (1440×900), driving the pages as a tester would:
  - feedback page: 18 statement rows, 18 "not seen" buttons; the export was **disabled at start**, **still disabled after consent** (because statements were open), and **enabled after all 18 were answered**; the draft survived a reload with the answer and the consent box; the exported file parses and passes `--check`.
  - art-review page: **7 verdict rows**, all **21 images loaded** (`naturalWidth > 0`; the first run showed 0 because the pictures were lazy), export disabled until consent, 7 of 7 reviewed, and the exported file passes `--check`.
  - **0 page errors**, **0 requests outside the local server**.
- `node tools/qa/playtest/feedback-export.js --kind=feedback --check <file>` — `{"ok":true,"errors":[],"warnings":[]}`.
- `node tools/qa/playtest/feedback-export.js --kind=art --check <file>` — `{"ok":true,"errors":[],"warnings":[]}`.
- `--summary` prints a six-row table with means, "not seen" counts and the first problem.
- `node tools/package.js` — the playtest package builds: `dist/Republic` 17 MB, 588 files, `index.html`, `src`, `assets`, `HOW_TO_PLAY.txt` only. No `QA/`, `tools/` or `tests/` path is in it, so a tester cannot read the answers by accident. `dist/` stays out of git.

## What was not done

- **No one has played yet.** This lane prepares the session and proves the kit works mechanically. It did not run a human playtest, and it does not report player opinion.
- No production source or approved asset was changed. The six findings are recommendations with a fix size, not patches: the dispatch put production source out of scope for this lane.
- No artwork was generated, upscaled or replaced.
- Hosted CI was not waited for, as the instruction said.
- Nothing was distributed, published or shared.

## Limits of the kit

- The scores are self-reported by one or two testers. The summary shows means and "not seen" counts, not a confidence interval; treat a difference under one point as noise.
- The seven reviewed pictures are the ones a player meets first. Screens outside that set have no row, and the sheet says so by listing only seven.
- The checker refuses what it can recognise (e-mail, home path, phone, link with a query). It cannot recognise a name written in a note; the guide asks the tester not to write one, and notes travel only with consent.
