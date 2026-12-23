# Player experience and gameplay immersion audit

Freebuff lane, 2026-12-13. Base: PR #232 at `9dccaf98` on `freebuff/desktop-integration-230`.
`SAVE_VER` stays 11; no saved shape changed (`a.rej` on a cabinet post is optional and
ignored by older saves). No electoral weighting, artwork, GPU work or career-progression
code was touched.

## Method

The audit measures the text a player actually reads, not what the code intends.

- `tools/qa/experience-audit.js` (new): plays eight careers through the real engine with
  the graphical-play strategies (legislator, citizen, governor, committee, press, outsider)
  for 42 quarters each (336 quarters), and records every inbox decision, news item, story
  ask, bill outcome and election night. It reports:
  - decisions with no "why it matters" line;
  - resolutions that are one generic word ("Noted", "Understood");
  - asks whose options state no stake or cost;
  - items that expire unanswered;
  - dead bills with no stated reason;
  - repeated headlines and repeated letter bodies.
- `tools/qa/play/career-browser.js`: real Chromium careers against `index.html` from
  `file://`, with screenshots (`qa/screenshots/intel/`). The screenshot helper now waits
  360 ms for the 0.3 s `.view.fx` fade: earlier screenshots were dim because they caught
  the fade, not because of a contrast defect.
- Seven player-visible defects were confirmed by these instruments before any edit, and
  `tests/experience.test.js` (9 tests) now holds each fix.

## Findings and corrections

| # | What the player saw | Correction | Evidence |
|---|---|---|---|
| 1 | A whip request said only that a bill was "coming to the floor"; nothing about where the votes stood. | Names the standing: "has N Yeas … where M are needed", and rotates three accounts of the pressure by bill and update count. | `tests/experience.test.js` |
| 2 | A hearing objection was a bare count; the player could not tell who was blocking or why. | Names the leading objector with party and quotes their objection. | same |
| 3 | "Proceed to markup" resolved to a bare acknowledgement. | States the next step and the vote it needs ("a majority of members elected"). | same |
| 4 | After a lost bill, "Move on" resolved to "Noted". | States the record cost of dropping it. | same |
| 5 | Every career milestone was published as "Career milestone". | Headline names the achievement; the body carries the date and office. | same |
| 6 | Every constituent letter on one issue was the same paragraph with a new name. | Three variants per issue, chosen deterministically; the closing question varies. | same |
| 7 | Debate "info" resolved to a bare acknowledgement. | Says its effect appears in the next published poll. | same |
| 8 | A rejected nominee's news did not say who blocked it; a second refusal of the same post read like the first. | Names the blocking member and party; a repeated refusal says it is the second or third nominee refused for the post, with its own headline. `a.rej` counts refusals and is cleared when the post is filled. | same |
| 9 | The Elections screen printed an empty bordered card for a citizen who holds no chamber seat. | `ladderH()` returns nothing when there is no standing to show. | same |
| 10 | The Elections screen said "You are not running this cycle" beside an open declaration card. | States the truth: "You have not filed for the 2028 election. Filing stays open for N more quarters …", or, once the window shuts, that the player is not on the ballot. A dated sit-out decision is reported as such. | same |

Measurement, same instrument and eight careers (rates, because the bot's path shifts when
option wording changes: 1,227 decisions before, 1,235 after):

| Measure | Before | After |
|---|---|---|
| Generic one-word resolutions | 3.5% (43) | 0 |
| Decisions without a "why" | 0 | 0 |
| Asks whose options state no stake | 0 | 0 |
| Dead bills without a stated reason | 0 | 0 |
| Repeated constituent-letter bodies | top of list | none in the top list |
| Errors across 336 quarters | 0 | 0 |

## Graphical playtests (real Chromium, `file://`)

- Office path, Ohio, Democrat, seed 8, 16 quarters: 310 actions, 0 failures, 0 page errors,
  one law enacted, climbed from the state House to the U.S. House. Screenshots in
  `qa/screenshots/intel/exp-office-2/`; the hearing, letter, whip and History screens were
  read at full size and are legible.
- Citizen path, Ohio, Democrat, seed 8, 24 quarters: 398 actions, 0 failures, 0 page errors.
  Lost the 2028 legislative race, was elected county party chair, won the seat in 2030 and
  2032, one law enacted. Screenshots in `qa/screenshots/intel/exp-citizen/`.

## A rejected experiment, recorded

To make a second refusal of the same cabinet post reachable sooner, the retry delay was
briefly changed. That shifted the seeded random stream and broke four seed-sensitive tests
(`career-progression`, `courts-orphan-nomination`, `m8` housing, `productivity-ceiling`),
all of which pass on the base revision. The cadence was restored and only the presentation
changed. A seed stream is a contract with every later quarter; text is not.

## Limits and open items

- The Press feed still repeats NPC world headlines ("@ upholds @", "Lawsuit challenges @",
  25 identical templates in 336 quarters). Player-facing inbox text is fixed; the world
  news templates are the next content target and were not rewritten here.
- 63 of 1,235 decisions expired unanswered under the bot: unanswered is a strategy outcome,
  but the share and the reasons deserve a pass.
- The interest-group position paragraph is still one template with the group's name.
- The auditor measures presence and shape of text, not whether a decision is fun; the
  browser careers were read page by page, but no owner review has happened.
- No presidential or judicial graphical playthrough in this pass; the judicial and
  executive surfaces were exercised only through the engine and the browser office career.

## How to reproduce

```
node tools/qa/experience-audit.js                 # 8 careers, 336 quarters
node tools/qa/experience-audit.js --only=legislator --quarters=24
node tools/qa/play/career-browser.js --st=OH --pt=D --sd=8 --start=office --q=16
node tools/qa/play/career-browser.js --st=OH --pt=D --sd=8 --start=citizen --q=24
node --test tests/experience.test.js
```
