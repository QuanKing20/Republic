# Election night and official results (desktop presentation, 2026-12-07)

Status: researched from the Associated Press's own published explanations of race calling
(links below, read 2026-12-07). The presentation built from this note is in `src/hq.js`
(`nightH`, `officialH`), `src/career.js` (`mkNight`) and `src/ui4.css`. Numbers quoted from
the sources are marked verified for this session; anything else is marked **to verify**.

## Sources

- AP, *How we declare winners* — https://www.ap.org/elections/our-role-in-the-u-s-elections/how-we-declare-winners
- AP, *How We Call Races: The Process of Declaring a Winner* — https://www.ap.org/en-us/topics/politics/elections/how-we-call-races
- AP, *EXPLAINER: Calling a race is tricky. How AP does it* (2020) — https://www.ap.org/media-center/ap-in-the-news/2020/explainer-calling-a-race-is-tricky-how-ap-does-it
- AP, *Q&A: How AP counts the vote* — https://www.ap.org/the-definitive-source/behind-the-news/q-a-how-ap-counts-the-vote
- AP, *EXPLAINER: Why does The Associated Press call US elections* — https://www.ap.org/media-center/ap-in-the-news/2022/explainer-why-does-the-associated-press-call-us-elections

## Findings (verified in the sources above)

1. **A call is not a projection.** AP states it "does not make projections or name apparent
   or likely winners"; it calls a race only when the trailing candidate "no longer [has] a
   path to victory". The single question is whether the trailing candidates can catch the
   leader.
2. **Calls are made before results are official.** Vote counting continues through the
   canvass and certification; a call is a statement of arithmetic, not of certification.
3. **The vocabulary is specific.** "Too close to call" was formalised in 2019 for a race
   whose tabulation has reached its primary conclusion without a clear winner. AP may also
   decline to call when the margin is under about 0.5 points, and on election night in state
   legislative races when it is under about 2 points or 100 votes. (Both figures are stated
   as "generally" in the source.)
4. **Reporting arrives in batches and in an order that matters.** Counties report at
   different times; rural, suburban and urban areas report in a different sequence in
   different states, and early leads can reverse as a result ("the race tightens").
5. **Deciding what is left is the craft.** The decision team weighs how many ballots remain,
   how they were cast, and the voting history of the areas still counting, not only the
   current percentage.

## What Republic does (design decisions)

- **Two separate surfaces.** Election night (`nightH`) is a live broadcast: a reporting
  meter, the candidates' running shares, the state calls as they arrive, and the Electoral
  College bar for a presidential race. The page afterwards (`officialH`) is a record: the
  winner, the official shares, the areas as they reported, and how far the last published
  poll was from the outcome.
- **A result is never called a projection.** The night's block says "LIVE / FINAL" and the
  result block says "Official result … This is the result, not a projection." The word
  "estimate" is kept for polling only.
- **Areas report in an order, and the order is shown.** `blocRes` gives rural, suburban and
  city shares; `mkNight` reveals them in a fixed order and states which area has just
  reported, so the running total can tighten the way a real count does.
- **The poll is compared with the count afterwards, in points.** The result names the last
  published poll and the finished share, and says that polls cannot see turnout. A poll is
  never shown as a prediction.
- **Simplifications, deliberate and listed:**
  - Republic reports a single jurisdiction's count in six batches; it does not model county
    boards, provisional ballots, mail-ballot curing or certification deadlines.
  - There is no "too early to call" state: a race resolves through `winP` rather than a
    margin threshold, because the underlying model already contains the uncertainty.
  - The margin thresholds AP uses (0.5 points; 2 points or 100 votes for state legislative
    races) are **not** implemented; a near-tie is possible and is reported as one.
  - No recounts, audits or contests are modelled. A called race is final in the game.

## Verification status

- Read from the AP pages above on 2026-12-07: the "no projections" rule, the
  trailing-candidate test, the 2019 "too close to call" practice, the ~0.5 point and state
  legislative thresholds, and the statement that calls precede certification.
- **To verify** before any further work on recounts or certification: each state's statutory
  recount margins and certification deadlines (state election codes), and the real order in
  which rural, suburban and urban precincts report in Ohio.
- The presentation is tested by `tests/people-coalition.test.js` (result record, presidential
  national shares, no result without a race) and measured by `tools/qa/campaign-shots.js`
  (fixed-bar obstruction) at four widths.
