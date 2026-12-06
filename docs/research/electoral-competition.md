# Electoral competition: open seats, incumbent vulnerability and the national tide

Branch `freebuff/political-intelligence`. The owner's report was that some citizen candidates face an effectively
insurmountable fixed party and incumbency disadvantage. This note records what the model actually did, what the sources
say about the real institutions, what changed, and what was measured.

## Sources

| Source | Finding used here |
|---|---|
| CRS, *Discharge Procedure in the House* (R45920), <https://www.congress.gov/crs-product/R45920> | Rule XV, clause 2: **any Member** may file a discharge motion on a measure that has been in committee at least **30 legislative days**; the petition is kept by the Clerk, Members sign at the rostrum, and the threshold is **218 signatures**. Discharge is "designed to be time-consuming to execute and difficult to accomplish", and it is the only route around a committee, the majority leadership and the Rules Committee. |
| CRS, *The Discharge Rule in the House: Principal Features and Uses* (97-552), <https://www.congress.gov/crs-report/97-552> | "Seldom is a petition filed this soon; Members generally refrain from initiating one until they consider it clear that the committee does not plan to act." Delegates may not sign; private bills are excluded. After 218 signatures a motion is offered only on a discharge day. |
| House Rule XV (118th Congress), <https://rules.house.gov/> | The rule itself: the petition is available to any Member, a majority of the whole House is required, and the motion is privileged once the threshold is met. |
| OpenSecrets, *Reelection Rates in Congress, 1964–2024*, <https://www.opensecrets.org/elections-hub/reelection-rates> | House incumbents were reelected at 96.6% (2024), 93.2% (2022), 91% (2018) and 85.4% (2010). Holding a seat is a large and variable advantage — not a constant. |
| American Presidency Project, *Seats in Congress Gained/Lost by the President's Party in Mid-Term Elections*, <https://www.presidency.ucsb.edu/statistics/data/seats-congress-gainedlost-the-presidents-party-mid-term-elections> | The president's party lost House seats in 18 of the 20 midterms from 1946 to 2022. A midterm is not a neutral year, and the size of the loss tracks the president's standing and the economy. |
| Electoral competition research, <https://doi.org/10.1080/15377857.2024.2371764> | The research frame for competitiveness: district partisanship, candidate quality and national conditions are separate inputs, and a model that collapses them cannot tell a safe seat from a swing seat in a wave year. |

**To verify** before quoting as a state fact: district residency rules for state legislative candidates (they differ by
state and are not enforced in the model), and the share of state legislative seats that go uncontested.

## What the model did

`buildContest("seat")` chose the seat whose district lean was nearest the player's own district and never asked whether
its holder was standing again. NPC newcomers, in contrast, enter open seats: `chamberRace` retires a member and
`nominee()` fills the vacancy with a fresh candidate or someone moving up. The player alone was never recruited to one.

Measured with `node tools/qa/lab/electoral-audit.js --st=OH,TX --pt=D,R --sd=3,8,12` (12 samples, a private citizen
asking the game for the contest it would build):

| | before |
|---|---|
| samples with an open seat | **0 of 12** |
| samples with the sitting incumbent in the player's own primary | **6 of 12**, at a mean primary share of **31%** |
| the other six | an unopposed nomination, then a general election against an incumbent of the other party |

Incumbency was a constant in both vote models: `+0.5` in the primary score (`pScore`) and `±2.5` in the general
(`vs()`), regardless of the incumbent's record, scandals or tenure. The player's party standing in a primary contained a
fixed `0.3` for cash, so three years of work could not move it. Nothing in either model responded to a national tide:
the same seat produced the same result in a wave year and a quiet one.

## What changed

1. **`willRun(hd,k,yr,st)`** (`src/contest.js`) is now the single, pure test for "does the holder stand again", used by
   the contest, by the NPC retirement logic and by the candidacy screen, so the screen cannot promise a race the
   simulation does not run.
2. **`recruitSeat(me,yr)`** decides which seat a newcomer contests: the party's own open seats first, then the other
   party's open seats, then its own incumbent-held seats, then the other party's, nearest to the candidate's own district
   breaking ties. A party recruits for its openings before it asks a first-time candidate to take on its own sitting
   member; the last tie-break keeps the seat in the candidate's own part of the state.
3. **An open seat draws a field.** One credible rival joins the player's primary; a sitting incumbent is never given a
   retroactive primary opponent just to make the race look busy. This is what stops the open seat from becoming a free
   nomination.
4. **`incHold(c)`** replaces the constant `0.5` in the primary: `0.5 − 0.45 × mdVuln(c)`, clamped to `0.05–0.95`.
   `mdVuln` is the measure NPC strategists already used to decide whether an incumbent looks beatable (scandal, tenure,
   money, the national mood against their party, and the player's job approval). It is shown in the primary breakdown as
   "Holding the seat", so the number a player reads is the number the score uses.
5. **`natTide()`** adds a "National tide" term to every contest:
   `1.2 + 1.8 × midterm + 1.6 × max(0, unemployment − 4.4) + 1.1 × max(0, − mood)`, in points toward the party out of the
   White House, scaled by office (president 1.0, federal 0.85, governor 0.6, state senate 0.5, state house 0.45). It
   applies to the player and to every opponent in the same race, and to the NPC governor and presidential contests.
6. **"Incumbent's record"** is a named general-election term, `− party × 1.5 × mdVuln(incumbent)`: a damaged incumbent
   costs their own party votes, a strong one adds some.
7. **Party standing for the player** (`primScore`) now grows with the record: `0.3 + 0.1 × laws passed + 0.02 × years in
   office`, capped at 0.8, instead of a fixed constant. NPC standing is unchanged.

Documented simplifications: state House districts are fictional and residency is not enforced, so a candidate may be
recruited to a nearby open seat; the party's recruitment is a ranking rule, not a county committee scene; the national
tide is a single national number rather than per-state nationalization; and the Senate is unaffected by the open-seat
rule (its races are statewide and unchanged).

## Discharge petitions (a separate defect found by the same work)

A duplicate-bill invariant broke once the election changes shifted an NPC path. Investigating it exposed two things: a
U.S. House bill that crossed to the Senate could be duplicated when the House amended the text on the floor (fixed in
`afterPass`'s companion rule, which now also compares the incoming bill's filing text), and the House had no visible
discharge procedure — a silent rule discharged any bill with 60% support after six idle quarters.

`dischargeStep()` (`src/congress.js`, called at the start of `procTick` before the leaders schedule) now models the
procedure the sources describe:

- only in the U.S. House (the Senate has no discharge rule; no petition is modeled there);
- only after the bill has sat on the calendar for two quarters without being called — a petition is not filed the week a
  bill arrives;
- only on a bill a majority of the House would actually pass, because a petition on a losing bill is theater;
- signatures are collected a third at a time each quarter, from members who would vote Yea and are not wholly in the
  majority leadership's hands (the leadership's loyalists sign last);
- at a majority of the whole House the bill is called up over the leadership's objection, with a record on the bill, a
  line in the press, and a career note for the first signers.

The 30-legislative-day waiting period is compressed to two quarters, and the discharge-day calendar is not modeled: both
are written down as simplifications rather than guessed at.

## Measurements

**First race** (`tools/qa/lab/electoral-audit.js`, OH/TX, Democratic and Republican, seeds 3/8/12):

| | before | after |
|---|---|---|
| open seat offered | 0 of 12 | **12 of 12** |
| incumbent in the player's own primary | 6 of 12 | **0 of 12** |
| player's primary share | 31% mean when challenging | **35–55%** against one rival |
| contested primary | 6 of 12 (only when challenging) | **12 of 12** |

**Long-run chamber turnover** (idle player, 24 quarters, home chamber): 2–10 seats changed hands per career across the
12 samples, with 1–8 incumbent defeats — measured after the change, before the same probe reported the same order of
magnitude, so the change did not make the world's elections churn.

**Careers from a citizen start** (`node tools/qa/lab/career-audit.js --strategies=strategist,strategist-citizen
--st=OH --pt=D --seeds=3,8,12 --q=40`, the same seeds and quarters on the unmodified base commit and on this branch):

| strategy | base: elections won | base: final office | branch: elections won | branch: final office |
|---|---|---|---|---|
| `strategist` | 10 / 15 | State House (2 of 3 seeds), citizen (seed 12) | **14 / 15** | State House on all three seeds |
| `strategist-citizen` | **4 / 15** | citizen on two of three seeds | **11 / 14** | State House on all three seeds |

The citizen path is the headline: a scripted candidate that used to win 4 of 15 races and usually never held office now
wins 11 of 14 and reaches the chamber. It is not a handout: every one of those races is now a contested primary against
a real rival, and the general election still runs against a full field.

**Discharge petitions**: in a 48-quarter idle career (`tests/discharge-petition.test.js`) NPC sponsors use the procedure;
every completion has a majority of signatures; no petition is opened on a bill a majority would reject, and none exists
in the Senate.

## Verification

- `node --test tests/` → **864 pass, 0 fail** (was 852 at the end of the previous session; the additions are the seven
  electoral tests and three discharge tests, and no test was weakened).
- `tests/electoral-competition.test.js` (7): recruitment to open seats, the screen agreeing with the race, a contested
  primary, vulnerability rather than a fixed incumbency term, the tide's size and sign, party standing that grows with
  the record, and the incumbent's record term.
- `tests/discharge-petition.test.js` (3): signatures and the majority threshold, refusal on a losing bill and in the
  Senate, and a long idle run using the procedure.
- Browser career (`node tools/qa/play/career-browser.js`): recorded below.

## Open work

- NPC-to-NPC chamber elections still use `vs()` directly, with no name recognition, organization or endorsements. The
  player meets the richer model because their opponents are contest candidates, but the two models are not yet one; that
  is the next electoral item.
- State legislative discharge motions are not modeled (many states have them; the rules differ).
- District residency and the physical location of a recruited seat are simplified.
- Unopposed state legislative races are common in reality; the model always gives an open seat a rival. Worth revisiting
  once district-level data exists.

## Integration onto the current alpha (2026-12-06)

The same rules were ported onto `chatgpt/integrated-alpha` at `764280a`, which had none of them (`recruitSeat`, `willRun`,
`natTide` and `incHold` were absent from `src/contest.js`). The port is limited to `src/contest.js`, `src/campaign.js`,
`src/candidacy.js`, `src/career.js` and this note; `mdVuln` already existed on alpha.

Identical audit command on both trees (`node tools/qa/lab/career-audit.js --strategies=grassroots,strategist-citizen
--st=OH --pt=D --seeds=3,8,12 --q=40`):

| strategy | alpha base | this port |
|---|---|---|
| `grassroots` | 5 / 12 elections, 0 laws, citizen on seeds 3 and 8 | 10 / 12 elections, 1 law, State House on seeds 3 and 8 |
| `strategist-citizen` | 4 / 15 elections, 0 laws filed, citizen on seed 8 | 11 / 14 elections, 7 laws, State House on all three seeds |

Browser career on the same seed that previously lost five straight races (`career-browser.js --st=OH --pt=D --sd=12
--start=citizen --q=44`): alpha lost 2028, 2030, 2032, 2034 and 2036; the port loses 2028, wins the county party chair,
then wins the seat in 2030, is re-elected in 2032, loses 2034 as an incumbent and wins again in 2036, with one law passed
and 579 interface actions. The 2034 loss is the model working as intended, not a failure to progress: a first-term member
in a lean-Republican year is beatable.

The shifted election sequence also exposed the latent BL-004 duplicate: a first-chamber floor amendment changes the passed
text but not the filed text, so a second-chamber twin survived. `afterPass` now also compares the incoming bill's filed
text, which is the existing companion rule's intent. Alpha suite after the port: **865 pass, 0 fail**.

One simplification carried over: the player's own primary in an open seat always draws one rival, even where a real
party would leave the nomination uncontested.

## Browser careers in a second and third state (2026-12-06)

Both careers start as an ordinary citizen (`--start=citizen`), thirty-six quarters, no manual promotion of any kind:

| command | outcome |
|---|---|
| `career-browser.js --st=TX --pt=R --sd=3 --start=citizen --q=36` | lost 2028, elected county party chair, won the legislative seat in 2030 and re-election in 2032 and 2034; Roads and Bridges Act enacted; 6 deals; 467 interface actions; 0 failures, 0 page errors |
| `career-browser.js --st=CA --pt=D --sd=15 --start=citizen --q=36` | lost 2028, elected county party chair, won the legislative seat in 2030 and re-election in 2032 and 2034; Transit Renewal Act enacted; 6 deals; 463 interface actions; 0 failures, 0 page errors |

Progression is earned: the 2028 loss is followed by a party-organisation step, then a first win, and re-election requires
holding the seat. The two careers are also nearly **identical in sequence** in opposite parties and opposite-leaning
states. That is recorded as an open question, not a success: state composition and party should change the size of the
first win and the probability of the 2034 defence more than they currently appear to. A state/party differential audit
is the next measurement before claiming state-specific electoral character.
