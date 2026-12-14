# Desktop experience integration and immersion (Freebuff lane, 2026-12-13)

Base: PR **#233** at `a8b20bd8` on the verified **#232** (`9dccaf98`). Branch
`freebuff/desktop-experience-233`. `SAVE_VER` stays 11; every field added here is optional.
No artwork, portrait, mobile, spending, merge or release work. `claude/political-strategy`
was not modified.

## 1. Independent evaluation of #231 (`d58e928b`)

**What was evaluated.** The three commits of #231 were cherry-picked with attribution
(`3dc4c667` credibility guard rail and audit tooling, `197b67b6` legislative-record election
term, `79f09b53` experiment switch ELX). The evidence note and tools came with them.

**Method.** Same mandatory gates as every desktop candidate, plus the balance test that
covers long economies:

| Candidate | Full suite | Six-career interface | Macro balance (`tests/macro-shocks.test.js`) |
|---|---|---|---|
| `a8b20bd8` (#233 base) | 1,535 / 1,535 | accepted (CA 4/4/4, OH 1/1/1) | pass |
| + credibility only (`f833a72d`) | pass (focused) | not run | **pass** |
| + legislative-record term always on (`838dc1fa`) | 1,542 / 1,543 | **accepted:true** (CA 4/4/4, OH 1/1/1) | **FAIL: 19.2% of quarters with falling real output (160 of 832; limit 19%, historical norm ≈13%)** |
| consolidated candidate (record term behind `ELX`) | see PR | see PR | pass |

**Finding.** The credibility guard rail is a behavioral rule with no random numbers and no
electoral weight; it passes every gate. The legislative-record term adds up to ±3 points to
the player's election terms. That is small, but it changes which races the player wins, and
therefore which laws reach the economy: over eight 28-year careers it moved the share of
quarters with falling real output from the accepted band to 19.2%, above the declared limit.
The six-career interface gate returned `accepted:true` with the term always on, so the
interface gate could not catch this; the macro gate did.

**Decision.** Do not adopt the record term in the default build. The credible, evidence-backed
part is integrated; the electoral-weighting part is kept exactly as an experiment switch:

- `ELX` is 0 by default and is not saved. `ELX 0` reproduces the shipped rules: approval
  term only. `ELX 1` (moderate) and `ELX 2` (strong) add the approval-vs-peers term and
  scale the legislative-record term.
- `recordPts()` and `perfEx()` remain available for owner review through
  `ELX=1 node tools/qa/gui/career-interface.js` and `tools/qa/political/races.js`.
- Tests state both sides: the default build does not read the record
  (`tests/record-term.test.js`, new first test) and the term explains itself when the switch
  is on.

This is a deliberate non-adoption on measured grounds, not a rejection of the analysis. The
research note records the same measurement.

## 2. The 63 unanswered decisions

The experience audit now records the kind and the stated outcome of every item that expired.
Across eight careers and 336 quarters (1,235 decisions), 63 expired and **none expired without
a stated outcome** after this change (before, most said "Passed without action." or nothing).

| Kind | Count | What the player is now told |
|---|---|---|
| Story ask (`sx`) | 37 | "Overtaken by events." in the story file; the story closes on its own schedule |
| Executive decision (`exec`) | 14 | the ordinary rule governs; the deadline passed |
| Story file (`sto`) | 5 | resolved by its default path, recorded in the file |
| Interest group (`grp`) | 3 | "You left the [group] unanswered; they read it as a snub." |
| Colleague request (`ask`) | 2 | "You never answered; they noticed." (relationship cost already applied) |
| Vote (`vote`) | 1 | "You left the vote to your own judgment; the roll call records it." |
| Objection window (`obj`) | 1 | "You filed no objection; the chair goes ahead." |

Classification: the 37 story asks and the 5 story files are **intentional**: stories are
designed to close, and the story screen keeps the outcome. The remaining 21 are **choices the
player can miss**, not engine defects; what was defective was the feedback. Each kind now
states its own true default (previously most said "Passed without action." even when the
chamber had done something), and a decision the player could have taken is written to the
digest, so advancing time reports it instead of dropping it silently.

## 3. Repetitive news and political feedback

Headline templates now rotate deterministically (by case, bill, governor or quarter; no new
random draws). Before → after in the 336-quarter audit:

| Before | After |
|---|---|
| 13× "@ upholds @" | not in the top list (three rulings phrasings) |
| 12× "Lawsuit challenges @" | not in the top list ("Suit filed over", "Court test for") |
| 12× "Judge allows @ to take effect" | not in the top list (three injunction phrasings) |
| 12× "Federal law: @" | not in the top list ("Congress sends … to the president", "… clears Congress") |
| 11× "Ethics probe targets Gov. @" | not in the top list (three phrasings) |
| 11× "Gov. @ of @ attacks the President's deficits" | 12× before; now at most once per governor per eight quarters |
| 10× "@ unveils a budget for FY#" | not in the top list (three phrasings) |
| 10× "Their position: against …, because of a deficit." | three accounts, and the paragraph names the bill |

The remaining repeat ("@: @" 25×) is one headline per state law, each naming a different law;
name normalization collapses them in the audit, and they are not duplicates.

## 4. Promises judged by recorded floor votes

New `tests/promise-votes.test.js` (5 tests) drives the real roll call (`chamberVote` +
`relUpdate`) and checks the consequences:

- a member's promise is kept by a recorded Yea and broken by a recorded Nay; Not Voting leaves
  it open; the roll-call record on the bill carries the count;
- the player's own promise is judged the same way, both directions (back/oppose), and Present
  satisfies neither;
- a bill decided without a recorded vote leaves the promise unresolved, with the reason;
- an archived bill no longer voids a live promise on a different bill.

**Defect found and fixed.** `pledgesDue` voided promises with an operator-precedence slip
(`!b && inDone || inArch`), so archiving any bill voided every open promise it could see, and
voided promises carried no reason. It now voids only when the promise's own bill left the
docket, dates the end, and states why.

## 5. Immersion using existing systems

- **History → Your word.** The career record now lists the last six promises with status
  (Kept, Broken, Open, Unresolved), the dates, and the reason. Vote promises are visibly tied
  to the roll call that judged them. No new saved state.
- **Interest-group voices.** The position paragraph has three accounts chosen from the bill and
  the group, naming the bill in all three and stating what the group will do at the roll call.
- **Closure instead of silence.** Every expired decision states its outcome and the important
  ones appear in the advance-time digest.

## 6. Gates

Full suite, six-career interface contract and `audit-m16` results for the tip of
`freebuff/desktop-experience-233` are in the PR body and the ledger comment, with the exact
commit. The base run and the experiment runs are in the table above.

## 7. Limits

- The electoral model is evaluated through bots and the mandated gates, not through human
  play; the 19.2% result is a hard gate failure, not a claim that the model is wrong.
- Story expiries (37) were classified from the engine and the audit, not from a human session
  with the story screen open.
- The remaining headline repetition is mostly distinct events with similar grammar; a full
  newsroom rewrite is out of scope here.
- Owner review of the new History card is still pending; the Freebuff lane read it graphically (screenshot above).

**Graphical check.** A 12-quarter Chromium career (`OH`, Democrat, seed 8, from office) ran with 238 actions, 0 failures and 0 page errors. The History screen was read at full size: *Your word* renders as a card with the promise text, status, dates and the explanatory line; the row reads "vote for Minimum Wage Act  Kept Q3 2028 → Q1 2030". Screenshot: `qa/screenshots/intel/exp233/09-history.png`.
