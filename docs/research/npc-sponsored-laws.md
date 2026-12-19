# Laws the player did not sponsor

Status: implemented 2026-12-14 on `freebuff/desktop-experience-233` (`src/congress.js` `lawOf`, `src/office.js`
`npcLawReview`/`conLaw`/`conLawQ`, `src/almanac.js` `lgFollow`, `src/ui.js` `npcLawsH`).
Scope: state laws the player's own legislature passes without the player, and the record they produce.

## Why this note
The mission asks what happens downstream of a law that another member carries, and whether the game connects
economic conditions, enacted policy, court rulings and executive decisions into consequences a player can see. The
game already gave the player's own laws a multi-horizon measured record (`G.snap`, 2/6/12 quarters). Every other
state law in the same chamber became a real law with real effects and no record at all: no measured outcome, no
reaction from constituents, interest groups or the press, and no cost or credit for the sponsor. A player could
spend twenty years in a chamber where half the laws that changed the state belonged to somebody else and left no
trace.

## Findings from the research
- **Voters reward legislative effectiveness only when they are told about it.** Survey experiments find that
  constituents know very little about a member's lawmaking effectiveness, but when given objective information
  they approve of effective members more and ineffective members less, including across party lines (PSRM 2023).
  The game therefore moves opinion only where a measured result exists and the evidence grade is at least
  moderate; a law whose outcome cannot be separated from other laws moves nobody.
  <https://www.cambridge.org/core/journals/political-science-research-and-methods/article/do-constituents-know-or-care-about-the-lawmaking-effectiveness-of-their-representatives/27D2131C423FED666198B9A008F9D676>
- **Productivity is punished when it is visible.** Experiments show respondents reduce support for a representative
  whose failure to move bills is pointed out, and reward effective and bipartisan lawmaking to a lesser degree
  (Journal of Elections, Public Opinion and Parties 2024). A law that visibly failed should therefore cost its
  sponsor more than a working law gains them, which is why the standing change is symmetric but the failure also
  raises the salience of the issue.
  <https://www.tandfonline.com/doi/abs/10.1080/17457289.2024.2339419>
- **Effectiveness pays at the primary, where voters have information.** Congressional primaries from 1980 to 2016
  show effective incumbents face fewer quality challengers and lose less often (Journal of Politics 2022). This is
  the model for the sponsor's standing: it changes the sponsor's own prospects, not the player's, unless the player
  voted for the law.
  <https://www.journals.uchicago.edu/doi/10.1086/718974>
- **State legislatures are where most lawmaking happens, and it is measurable.** State Legislative Effectiveness
  Scores built from sponsorship, progress and substantive importance across 97 chambers (APSR 2025) support
  modelling the state chamber as a real legislature rather than a backdrop.
  <https://www.cambridge.org/core/journals/american-political-science-review/article/legislative-effectiveness-in-the-american-states/E235B546F05F29CB5FB2AFC52EAD206C>
- **Accountability attaches to the majority, not to everyone.** A study of 24,000 state legislative races finds
  voters punish budget gridlock, but only for incumbents of the majority party (PLOS One 2020). The record
  therefore names the sponsor and, where the sponsor is identifiable, their party; it does not spread blame over
  the whole chamber.
  <https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0229789>
- **Voters react to noise as readily as to substance.** Grandstanding speeches are rewarded by voters who are
  ignorant of effectiveness, while donors reward effective lawmaking (PNAS 2023). This is the reason the new system
  never converts a headline into approval: only the measured ledger and the player's own recorded vote move
  anything.
  <https://www.pnas.org/doi/10.1073/pnas.2214697120>
- **Term limits change behaviour.** Legislators who can no longer seek reelection sponsor fewer bills and attend
  fewer votes (APSR 2022). This is already the rule for other states' governors (`alMood`) and is unchanged here.
  <https://www.cambridge.org/core/journals/american-political-science-review/article/how-do-electoral-incentives-affect-legislator-behavior-evidence-from-us-state-legislatures/69FDAD3BC783416CACDAD38F26FB604F>

## Rules the model follows
1. **One record, one method.** A state law the player did not carry is recorded with the same fields as the
   player's own (`iss`, starting conditions, industry snapshot, reserves, income fifths, pre-enactment trend,
   placebo snapshot) and reviewed by the same `lawLedger` at 2, 6 and 12 quarters, through the same
   difference-in-differences against the other states, the same placebo band (`±`) and the same evidence grade.
   Federal laws are excluded: a nationwide change moves the comparison states too, so it cannot be measured this
   way (the existing ledger says the same about the player's federal laws).
2. **A verdict needs evidence.** A result moves anything only with a clear verdict and an evidence score of at
   least 2 (moderate). One signal with nothing contradicting it moves the sponsor at less than half weight and is
   described as an early sign. Everything else leaves the record "inconclusive", and the resident's letter says in
   so many words that nobody can tell whether the law is connected to what they see.
3. **The consequence is the sponsor's.** A working law lifts the sponsor's standing; a backfiring law lowers it,
   by the same amount. The change is written to the sponsor's career timeline (`chron`) and to the world history
   (`alog`) with their name, so their dossier explains it.
4. **The player is judged only by their own recorded vote.** If the player voted Yea, the measured result enters
   the player's public record (`pub`), interest groups judge the law as they would the player's own, and the
   player's diary says which way they voted. A Nay on a law that failed works in the player's favor. Not voting
   carries nothing. This keeps the rule that behaviour runs through records, never a flat bonus.
5. **Failure keeps the issue alive.** A clear failure raises the issue's salience (`G.sal`), which is already read
   by the vote model (public pressure), by the shape of future letters and by the issue weighting of new
   constituency mail. That is how a law passed by somebody else changes what the player is asked about.
6. **No random numbers.** The record, the review and the wording draw nothing from the seeded stream. Saves keep
   version 11: `G.nlaws` is an optional list, and an older save simply starts collecting it.

## Documented simplifications
- Only the player's own state's chamber is recorded. Other states' laws already produce world history and their
  governors' standing through `alReview`; the player's constituents cannot vote on them.
- The sponsor is a single member, not a coalition. Real credit is shared with committee chairs and the caucus;
  the game names the carrier it already stores on the bill.
- Interest groups react only when the player voted Yea, because their relationship with the player is the thing
  the model stores.
- The evidence model is the existing one, unchanged: with several laws in force the same window, the ledger
  reports that it cannot separate them. In measured play this is the common case (80 of 99 records), and the
  record says so rather than inventing a cause.

## Verification status
- Measured in natural play (`tools/qa/lab/npc-law-audit.js`, `tools/qa/lab/constituent-audit.js`, 9 careers:
  legislator, cautious and statesman strategies × seeds 3/8/12 × 40 quarters): 104 laws without the player
  recorded, 99 reviewed, 21 of 31 letters about them before the letter rework and 22 of 31 after, 40 records with
  a recorded vote, 0 errors.
- Regression: `tests/office-npc-laws.test.js` (8 tests) fails 8/8 on `a53a468c3` and passes here.
- Not verified: a human-length session (200+ quarters) with several laws per quarter; the long-run balance gates
  were run through the existing suite and soak tests, not re-measured for this feature alone.
