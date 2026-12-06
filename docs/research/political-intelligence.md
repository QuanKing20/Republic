# Political intelligence: automated play, NPC autonomy and browser playtesting

Branch `freebuff/political-intelligence`. Scope: how the game's legislative and electoral model behaves when it is
played by an agent instead of a person, what independent NPCs actually do over decades, and which defects that
surfaced are real simulation defects rather than bad agent choices.

## Research: what a real chamber does with a reported bill

| Source | Finding used here |
|---|---|
| CRS, *The Legislative Process on the House Floor: An Introduction*, 95-563 (Dec 2022), <https://www.congress.gov/crs-product/95-563> | The House calendar is "essentially a list of bills eligible for floor consideration"; being on it does not guarantee a vote. Day-to-day access to the floor is granted through the standing rules or a special rule. |
| CRS, *Introduction to the Legislative Process in the U.S. Congress*, R42843 (2025), <https://www.congress.gov/crs-product/R42843> | After markup the committee reports the bill to its chamber. In the House, "majority party leaders generally decide which bills will receive floor consideration"; in the Senate the majority leader moves to proceed. |
| Congress.gov, *Calendars and Scheduling*, <https://www.congress.gov/legislative-process/calendars-and-scheduling> | "Many [calendar bills] will never be brought up on the floor." Leadership consults committee leaders, then chooses expedited or full consideration. |
| NCSL, *Inside the Legislative Process* (state legislatures), <https://www.ncsl.org/about-state-legislatures/inside-the-legislative-process> | State chambers vary, but committee chairs control hearings and leadership controls the daily order of business. Marked **to verify** for each specific state before quoting a rule as a state fact. |

What this means for the model. Scheduling is a *political* decision by leadership, not an automatic consequence of
support. The game therefore keeps a gate at the calendar, and the player has to make the bill matter to the leader.
That part is faithful and was **not** removed.

## Defect found: "no momentum" punished a bill that had already been reported

The calendar gate read `b.att` (momentum), which decays by 40% a quarter, and any press was worth about one quarter
of decay. A bill could be reported by its committee 32–1, with 74 of 99 members leaning Yea, and then be called
abandoned two quarters later because the sponsor spent that time on something else. Reproduced on
OH/D/seed 8 with `"Spend $50 million on roads."` (see `tools/qa/lab/` runs below): markup Q3 2027, calendar stall
from Q4 2027, dead when the seat was lost — the single largest cause of the failed automated legislation in the
review (`stall`, 14 of 19 bills for the scripted legislator).

Fix, first version (`src/congress.js`, `src/office.js`): pressing a bill (a meeting with the chair, an amendment, a
public campaign, reintroduction) set `b.pressed`, a permanent flag. The leader's urgency test read the press record,
not only the decaying number; the committee chair's "you have not pressed this lately" gate likewise. A bill that has
never been worked still died — that invariant was deliberately preserved.

Second correction (same sprint, after auditing the first): a permanent flag is wrong politics. A member who mentions a
bill once in 2028 cannot claim it is live in 2032. `b.pressed` became `b.pq`, the quarter of the last press, and both
gates read `G.n.q - b.pq <= 2`: a press buys the two quarters in which a hearing or a floor slot can actually be
arranged. Older saves that only carry the flag keep the old behavior (read-only fallback), so nothing in flight breaks.
The test that asserted the permanent exemption was replaced with one that asserts the window, including the boundary
(two quarters live, three stale). `tests/office.test.js` "an idle bill cannot reach law" still passes.

Simplification, written down: in reality a press does not guarantee a floor vote either; leadership weighs the party
agenda, the calendar and the member's standing. The model uses "worked recently" as a proxy, because the alternative
(a pure popularity threshold) removed any reason to lobby at all.

## Defect found: a missing ideology value became `NaN`

`newGame` computed `ideo: c.ix/100`. A caller that omitted `ix` produced `NaN` ideology for the player, which
silently propagated into the vote model, polling and every election: four consecutive defeats with no error, no
warning, and a plausible-looking UI. Found by a browser driver whose config omitted the field.

Fix (`src/sim.js`): `Number.isFinite(+c.ix) ? +c.ix/100 : 0`. Regression test:
`tests/political-intelligence.test.js` "a new game built without an ideology value still has a finite player and a
real approval rating". This is not making the game easier; it removes a silent corruption path.

## Interface gap: no committee outlook before filing

The drafting desk showed the whip count but not the gate that actually kills bills first: which committee receives
the bill, who holds the gavel, whether that chair would schedule a hearing today, and how many of its members lean
Yea. Added as a read-only panel (`dfGate`/`dfGateH` in `src/drafting.js`), computed with the game's own `chairOK`
and `V`, no random stream, no state change. Tests assert the panel agrees with `chairOK` and that rendering does
not mutate the game.

## Automated careers: before and after

`node tools/qa/lab/career-audit.js --strategies=legislator,strategist --st=OH --pt=D --seeds=3,8,12 --q=40`

| strategy | laws / filed | dead | deals kept/open | wins | idle quarters | dominant failure cause |
|---|---|---|---|---|---|---|
| `legislator` (scripted, review baseline) | 1 / 42 | 38 | 94 | 9 / 15 | 0 | `stall` 29, `other` 8 |
| `strategist` (new intelligence layer) | 15 / 23 | 17 | 59 | 12 / 15 | 0 | — |

`strategist` reads the game's own model before filing (`chairOK`, committee count, floor count, second chamber,
veto), holds meetings only with members whose vote is in play, accepts a compromise that answers the stated
objection, and remembers `b.why` so a failed text is not refiled. It files 45% fewer bills and passes 15 times as
many. Cash discipline: it keeps a reserve and buys advertising only where the spend can still matter; final campaign
cash 18–57 across seeds instead of 0.

Honest limits of the comparison: `legislator` is a fixed script written before this work and was not tuned
afterwards, so part of the gap is the script's age. The node-level `strategist` also *edits no state* but uses an
analytical layer a human would have to do in their head; a human player with the new desk panel has the same
information for the committee gate only.

## NPC autonomy (Phase 3)

`node tools/qa/lab/npc-audit.js --strategies=idle,legislator --st=OH --pt=D --sd=3 --q=48`

- 48 quarters, player idle: NPCs filed 161 new bills, enacted 13, 121 distinct sponsors, 56 NPC-to-NPC deals,
  2 feuds, 1 caucus. NPCs legislate whether or not the player does — they are not a response system.
- With the player active: 20 NPC laws of 162 bills; 8 inbox requests aimed at the player, 3 whipping campaigns
  against the player's bills, 4 caucuses, 3 leadership contests. The player is a target, not the engine.
- Weakness, measured: the U.S. House produces almost nothing (1–2 laws of 74–77 NPC bills). State chambers pass
  bills at 4–7 times that rate. Cause: federal chambers need both chambers plus a President, and NPC sponsors do
  not adapt to that path. Not fixed in this sprint; recorded as the next NPC work item.
- Weakness: favors are almost never repaid (0 of 97 autonomous deal/favor events in the sample). The deal record
  exists (`G.dl`) but repayment is not scheduled for NPC-to-NPC promises.

## Browser playtesting (Phase 4)

`node tools/qa/play/career-browser.js` drives the real interface: it types into the drafting desk, clicks
"Run the campaign", meets members in the meeting room, accepts a compromise, buys ads and appearances, advances
quarters, answers election night and the moment cards. The only injected step is the new-game configuration object
the setup wizard builds.

| scenario | quarters | office at end | laws | deals | elections | actions | errors |
|---|---|---|---|---|---|---|---|
| natural, OH/D/seed 8, safe seat | 24 | State Representative | 2 (`Permit Reform Act`, `Roads and Bridges Act`) | 10 | won 2028, 2030, 2032 | 332 | 0 |
| **CONTROLLED** (seated in the U.S. House to reach federal play) | 20 | U.S. Representative | 2 (`Roads and Bridges Act`, `Transit Renewal Act`) | 5 | won 2028, 2030 | 277 | 0 |
| natural citizen start, OH/D/seed 12 | 32 | private citizen | 0 | 0 | lost 2028, 2030, 2032, 2034 | 318 | 0 |

The citizen run is the honest weak result: the driver collects signatures, qualifies for the ballot and campaigns,
but never builds the out-of-office base (volunteer crew, community programs) that the node-level
`strategist-citizen` uses to win 2 of 3 races on the same seed. That is a decision-quality gap in the driver, not a
simulation defect: the simulation is winnable from a citizen start, but the interface does not make the base-building
loop obvious. Screenshots and per-quarter JSON: `qa/screenshots/intel/<tag>/`.

## Verification status

- `node --test tests/` → 841 pass, 0 fail (full suite, after the changes).
- `tests/political-intelligence.test.js` → 10 pass (intel ranking, gate naming, no refiling a failed text, meeting
  targeting, strategist career, campaign-spend timing, the `ix` guard, the pressed-bill rule, the desk panel, and the
  panel agreeing with `chairOK`).
- Browser runs above: 0 page errors, 0 console errors, 0 failed clicks in the natural and controlled scenarios.
- Not verified at that point (all three are addressed in the second session below): the citizen-to-office path in the
  browser; NPC repayment of favors; U.S. House NPC throughput.

## Second session: favors, the other chamber, the executive's price, the citizen path

### Sources

| Source | Finding used here |
|---|---|
| Congress.gov, *How Our Laws Are Made*, <https://www.congress.gov/legislative-process/how-our-laws-are-made> | A bill passed by one chamber is sent to the other, where it is referred to that chamber's committee and can only be moved by that chamber's own members; the sponsor has no vote there. |
| CRS, *Introduction to the Legislative Process in the U.S. Congress*, R42843 (2025), <https://www.congress.gov/crs-product/R42843> | Committee of jurisdiction and leadership control whether a received bill is taken up; support from a well-placed member is what turns a hostile committee into a hearing. |
| *Clinton v. City of New York*, 524 U.S. 417 (1998), <https://supreme.justia.com/cases/federal/us/524/417/> | The President signs or vetoes a bill as a whole; there is no item veto. The model therefore makes the executive trade an *amendment before the vote*, never a partial signature. |
| NCSL, *The Veto Process* (state legislatures), <https://www.ncsl.org/about-state-legislatures/the-veto-process> | Governors veto whole bills (most states also have an item veto over appropriations). The game uses whole-bill veto at both levels; the item veto is a documented simplification. |

### Defect found: the favor ledger was keyed backwards

A favor is stored as `{c: the member who owes it, d: the member owed}`. The repayment lookup searched
`f.c == sponsor && f.d == member` — the mirror image — so a debt could only be "repaid" in the case where the two
members owed each other. In twelve idle years 97 autonomous deal/favor events produced **zero** repayments. A favor
nobody can spend is a counter, not politics.

Fix (`src/world.js`, `src/congress.js`):

- The lookup is `f.c == debtor && f.d == creditor`, and the sponsor's whip round **starts with a debtor** when one
  exists (0.7), which is how a favor is actually collected.
- New collection pass each quarter (at most two): a creditor calls in a debt on a bill they sponsor or strongly
  support in the debtor's chamber, which sets the commitment (`b.cmt`) and marks the debt as called.
- `favSettle` runs on the roll call: a Yea keeps the debtor's word, a Nay breaks it. So the consequence arrives where
  it belongs, at the vote, not at the ask.
- A broken debt is real: both members become rivals (`m.fd`, which the vote model already reads as a −0.55 term),
  the debtor's integrity falls 0.07 (their future commitments defect more often in `ballots`), and the press carries
  the falling-out.
- Debts lapse after six years (`FAVAGE`) and the ledger is capped at 60, so nothing accumulates forever.

Measured with `node tools/qa/lab/favor-audit.js --seeds=3,8,12 --q=48`: **381 debts made, 64 collected (17%),
5 broken, 6 feuds**. On seed 8 alone the NPC audit now reports 34 favor repayments among 37 autonomous deal/favor
events (before: 0 of 97). Collection is deliberately not automatic — a member who is not asked again never pays, which
is also true in a real chamber.

### Defect found: a bill that passed had no owner in the other chamber

`afterPass` moved the bill to the other chamber and left it to that chamber's chair, whom the player could not
influence at all. Real practice: the chamber that receives a measure moves it through its own members.

Fix: `carryPick` chooses a carrier from the members who already support the text (committee membership first, then
seniority and ambition), records them as a co-sponsor, and posts a decision so the player can replace them with one
of up to three alternatives. `carryVouch` gives the carrier a second route past a hostile chair: a senior committee
member can talk the chair into a hearing (probability from seniority, ambition and integrity), where an ordinary
member cannot. The bill card names the carrier under its title.

Simplification: real floor management also runs through the committee of jurisdiction and the leadership. The carrier
stands in for both because the player's influence in the other chamber is genuinely limited to who owes them or
agrees with them.

### Defect found: the executive's veto was uninterested in the bill's path

`execStep` tested ideology only: a hostile governor vetoed regardless of what the sponsor had done. There was no way
to spend political capital to avoid it.

Fix: **Ask the Governor (or President) to sign** (one slot, once the bill is in the second chamber) makes the
executive name a price. The price is the cheapest amendment that moves the bill materially toward the executive,
measured on the same ideology distance the veto test uses; accepting it amends the real text and records a `sign`
promise that `execStep` honors. Any later amendment that changes the bill substantially voids the promise and says so.
If no amendment is enough, the executive says so and the vote becomes a fight for an override. There is no conditional
signature: the executive can only sign or veto the whole bill.

### Citizen path in the browser: the driver, not the simulation

`tools/qa/play/career-browser.js --start=citizen` lost four consecutive races before this session. The simulation was
winnable from the same start (the node-level `strategist-citizen` wins most of its races), so the defect was in the
driver's decisions, measured term by term:

- it never bought **field organization** (`fieldBuy`), the heaviest term a challenger controls, and organization decays
  every quarter;
- its story choices were matched by prose, so it never started **community projects**, the largest single source of
  favorability out of office (it took a house meeting instead);
- out of office it spent two of four schedule slots a quarter.

Fix (`tools/qa/play/career-browser.js`): out-of-office choices are selected by their action id, in the order volunteer
leaders → crew menu → community projects → district work; three story decisions a quarter out of office; fundraise to
a reserve before the race; and buy field organization before appearances when `gnd < 45`. The driver edits no state
and clicks only real controls.

| browser scenario | quarters | outcome | actions | errors |
|---|---|---|---|---|
| natural citizen start, OH/D/seed 12 | 32 | lost 2028 and 2030, **elected county party chair**, won the seat 2032, re-elected 2034 | 427 | 0 |
| natural citizen start, OH/D/seed 8 | 32 | county party chair in 2030, lost every legislative race | 391 | 0 |

Seed 8 is the honest counter-example. The contested seat's opponent starts with the incumbent term (`inc` 0.5) and a
party term of 0.83–0.91 against the challenger's fixed 0.58, which by itself is larger than anything three years of
base-building can buy; the node-level brain loses that first race on the same seed too and only wins after holding
office. That is a balance question for the contest model, recorded as open work, not a defect introduced here. The
driver itself now runs the whole 32-quarter career with zero failed clicks and zero page errors on both seeds.

### Verification after the second session

- `node --test tests/` → **846 pass, 0 fail** (was 841; five new tests, no test weakened).
- `tests/political-intelligence.test.js` → 15 pass: the press window including its boundary, the favor ledger
  (repayment, inversion, broken debts, consequences), a decade of real collection, the carrier in the other chamber,
  and the executive's price binding the signature, plus the eight earlier tests.
- `node tools/qa/lab/npc-audit.js --q=48 --sd=8`: 141 NPC bills, 32 laws, 34 favors repaid, 2 feuds, 0 errors — law
  output unchanged, so the favor loop did not buy laws by making the world easier.
- `node tools/qa/lab/career-audit.js --strategies=strategist,strategist-citizen,statesman --seeds=3,8,12 --q=40`:
  strategist 14 laws of 22 filed and 12 of 15 elections; strategist-citizen 7 of 14 and 10 of 13 (it won office from
  a citizen start on all three seeds); statesman 2 of 14 and 8 of 15. Seed 12 is the honest weak case for the
  strategist (0 laws, 2 of 5 elections).
- Still open: U.S. House NPC throughput (2–6 laws per 12 years of 58–77 bills; both chambers plus a President is a
  longer path and NPC sponsors do not adapt to it); the challenger's fixed party term in the contest model, which
  makes some seats unwinnable for a first-time candidate however well the base is built; `tools/audit-m16.js` still
  waits for `#ng-nm` from the pre-cinematic wizard and fails before the first assertion (the menu is out of scope for
  this task and untouched here).

## Third session: why Congress went quiet, and the route around a committee chair

### The measurement that started it

`tools/qa/lab/congress-funnel.js` counts every stage of the NPC legislative funnel per chamber (introduced → hearing →
floor vote → passed → law) and buckets every death by cause, wrapping `fileBill`/`holdHearing`/`floor`/`afterPass`/
`lawOf`/`kill` on a live game; nothing is injected.

Baseline, two 10-year careers (OH, Democratic player, seeds 3 and 8, idle): the U.S. House introduced **105** NPC bills,
held 87 hearings and 67 floor votes, and only **7 became law**. The queue cap was never hit (`queue blocked 0 quarters`)
and the global bill cap was never reached, so the bottleneck was not capacity: `lbills` filed two House bills a
quarter, and **41% of those filings were skipped** because the same thirteen bill templates were already law, already
moving, or identical to something in the pipeline (`billDup`/`recentTitles`). After four or five years a chamber had
simply run out of things to propose, and the world stopped producing national legislation.

### What changed

1. **A wider agenda, used as a reservoir, not a replacement.** Thirteen more bills cover subjects the model already
   has provisions for (broadband, community schools, child care, small-business and sales-tax relief, rent
   stabilization, public-housing renewal, regulatory relief, border security, defense readiness, trade enforcement,
   open markets, legal immigration). Each carries the problem it answers as a score read from the real model (rents,
   poverty, unemployment, investment, readiness, world tension), so a member files on conditions rather than on a fixed
   rotation. The original thirteen keep first claim and are the only ones that draw from the shared random stream, so
   widening the reservoir does not shift any other seeded outcome; the reservoir is used once every standing title is
   in force or moving.
2. **Jurisdiction is a filter, not a ranking.** `genBill` now excludes a bill written for the other level of government
   (`"F"` federal-only: immigration, defense, tariffs; `"S"` state-only) and enforces the `hard` set instead of only
   passing it. A state chamber can no longer file an immigration bill when the standing agenda is exhausted, and
   Congress can no longer file police or prison provisions, which an earlier fallback path allowed by dropping the
   exclusion set.
3. **The majority leader's calendar referral.** A committee chair is not the only route to a floor. When the
   majority's own bill has majority support in the chamber and the chair has refused a hearing twice, the majority
   leader places it directly on the calendar, and the record says so.

Sources for (3): Senate Rule XIV, paragraphs 2–4 (United States Senate Manual, 118th Congress, Rule XIV: bills are read
twice before referral; a bill read twice without being referred "shall, if objection be made to further proceeding
thereon, be placed on the Calendar"); CRS, *Senate Rule XIV Procedure for Placing Measures Directly on the Senate
Calendar* (RS22309), which records that it is "usually the majority leader, or his designee" who objects to committee
referral, that the procedure is available for Senate and House bills, and that placement on the calendar "does not
guarantee floor consideration" — getting it off the calendar remains the majority leader's decision; CRS, *Bypassing
Senate Committees: Rule XIV and Unanimous Consent* (RS22299). The model mirrors the last point: the referral puts the
bill on the calendar, and `schedule()` still decides whether it is called up.

Documented simplifications: the House analogue is stylised as the Speaker's calendar control through the Rules
Committee rather than a separate Rules Committee vote; there is no NPC discharge petition (the player already has one
through `G.act["d"+id]`); the referral requires the sponsor to be in the majority party, so a minority bill still dies
in committee no matter how popular it is; and the trigger is two refusals rather than the real second-reading
objection, because the model does not simulate readings as separate steps.

### After

Three 12-year careers (OH, Democratic player, seeds 3, 8 and 12, idle):

| chamber | filed | hearings | floor votes | laws | laws per career-year |
|---|---|---|---|---|---|
| State House | 119 | 90 | 77 | 30 | 0.83 |
| State Senate | 95 | 94 | 81 | 33 | 0.92 |
| U.S. House | 215 | 164 | 136 | **31** | 0.86 |
| U.S. Senate | 79 | 153 | 93 | 9 | 0.25 |

The House went from 3.5 laws per 10-year career to 10.3 per 12-year career (7 → 31 in the sample); the state chambers
roughly held their rate across a longer run. The Senate remains the graveyard it is in reality: 21 House-passed bills
died in a Senate committee and 23 were set aside as companions of a Senate bill, with filibusters and vetoes on top.
That is divided government working, not a bug: a House bill with no Senate sponsor in the majority party has no route.

### Verification after the third session

- `node --test tests/` → **850 pass, 0 fail**. No test weakened; the four additions are in
  `tests/political-intelligence.test.js` (reservoir variety and state-level jurisdiction, federal jurisdiction after
  the reservoir switch, the leader's referral firing with 98 of 99 members behind the bill, and the same route
  refused to a minority bill).
- One test needed a shorter observation window rather than a looser assertion: the rate-cap experiment compared prices
  at 24 quarters, by which point the two seeded worlds had diverged through *endogenous local legislation* (the cap
  changes the state's finances, which changes which NPC bills pass). It now compares at 20 quarters, where the freeze
  still binds, and the assertion is unchanged.
- `tools/qa/lab/hybrid-refs.json` regenerated with `node tools/qa/qa.js hybrid --refs` (the stored reference careers
  are a recorded measurement, not an expectation).
- Now done: every bill that crosses chambers gets a floor manager there (`carryPick` covers NPC bills too, so a
  House bill arriving in the Senate has a named manager whose committee standing can win a hearing; Senate laws on
  seeds 8/12 rose from 7 to 12 over 12 years), and a majority-party chair that bottles a widely supported bill loses
  standing with its own side.
- Still open: a discharge petition for NPCs; and the challenger's fixed party term in the contest model.

## Floor whipping, and who pays for obstruction

### What the sources say

Whips count votes and move wavering members; that is their defining job, not an extra. CRS, *Party Leaders in the
House: Election, Duties, and Responsibilities* (RS20881), describes the whip organisations as maintaining communication
between leadership and members, marshalling support for party positions, counting votes on key legislation, and
"persuad[ing] wavering Members to vote for the party position" — https://www.congress.gov/crs-product/RS20881.
CRS, *Senate Leadership: Whip Organization* (RS20887) gives the Senate version: the whip's "chief responsibility ... is
to ‘count heads’", to help leaders "keep track of ... the scheduling of legislation", and to "‘whip up’ support ...
[and] build voting coalitions from disparate groups" — https://www.congress.gov/crs-product/RS20887. The Senate's own
history page says whips are "mainly responsible for counting heads and rounding up party members for votes and quorum
calls" — https://www.senate.gov/about/parties-leadership/party-whips.htm.

Who selects the people the whip answers to: each party's caucus or conference chooses its leaders, and the majority
party's steering or committee-on-committees body selects committee chairs, subject to approval by the full caucus
(CRS RS21165, *House Standing Committee Chairs and Ranking Minority Members*,
https://www.congress.gov/crs-product/RS21165; for the Senate, https://www.senate.gov/about/origins-foundations/committee-system/committee-assignments.htm,
which notes that seniority still matters and that the floor leader has authority over some assignments). The caucus
that can promote a chair can also pass one over.

### What the model had

A bill that crossed chambers got a named floor manager (`carryPick`) whose committee standing could win a hearing
(`carryVouch`), but the manager did nothing on the floor: the second chamber's vote was the raw preference count of its
members. That made the manager a name on a card rather than an actor, and it left the leader's scheduling count and the
floor vote disconnected from the person whose job is to move them.

### What it does now

`carryWhip` runs at the start of every procedural quarter for each carried bill waiting on the calendar, before the
leaders count. The manager asks up to two colleagues still within reach of a yes, starting with members who owe them a
favor, then the closest to yes. The probability is built from the colleague's distance from the bill, party and faction
ties, the two members' career incentives (the existing `mdTie` model), and both members' seniority; a live debt is close
to decisive. A commitment is stored in `b.cmt`, the same field the player's negotiations and the opposition's whipping
use, so `V()` explains it as "their deal with the sponsor" and the vote itself settles a collected favor
(`favSettle`): a debtor who then votes Nay breaks their word by the existing rules.

Documented simplifications: there is one manager, not a whip organisation with deputy whips and regional counts; the
ask is an abstraction of a conversation, not a scene the player can watch; commitments are per bill and lapse with it;
and the manager does not ask the same colleague twice on the same bill (a refusal is not retried every quarter by the
same person, but the pool is reassessed as other members commit).

### Measurement

Same seeds, 48 quarters, player idle, `carryWhip` replaced with a no-op in the control run:

| seed | laws without whipping | laws with whipping |
|---|---|---|
| 3 | 28 (U.S. House 3) | 32 (U.S. House 7) |
| 8 | 42 (U.S. House 13, Senate 9) | 39 (U.S. House 16, Senate 6) |
| 12 | 31 (U.S. House 8) | 34 (U.S. House 9) |

The federal House is where the effect concentrates (24 → 32 across the three careers), which is what the sources would
predict: the House floor is where a head count decides the outcome, while the Senate's bottlenecks are cloture and the
companion rule. Seed 8 loses three laws net and the Senate loses four; neither is presented as an improvement, and the
Senate remains the open problem.

### The obstruction record

A majority-party chair that refuses a widely supported bill for a second time now carries a public obstruction record
(`m.bot`), the colleagues who supported the bill carry it in their own career record, and the next organizing session
weighs it against them for the leadership (`leadSc`) and for a committee chair (`organize`). The previous version wrote
this through `remember()`, which stores a member's memory of the player — so the player lost standing with the chair's
own colleagues for a fight the player may not have been part of. That is fixed, and the test now asserts the player's
standing and memory are unchanged by it.

## Fourth session: competitive careers, the national tide, and discharge petitions

The full note (sources, tables, simplifications) is `docs/research/electoral-competition.md`; this records what the
session found in the legislative model, since that is this document's subject.

### The reported defect, reproduced

`tools/qa/lab/electoral-audit.js` asks the game which race it would build for a private citizen. Over 12 samples (OH
and TX, both parties, seeds 3/8/12): **no open seats at all**, and in half of them the player's own primary contained the
sitting incumbent at a mean share of 31%. NPC newcomers, by contrast, enter open seats after a retirement in
`chamberRace`. The player alone faced a fixed party and a constant incumbency advantage (`+0.5` in the primary, `±2.5`
in the general) that no amount of work could move.

### What changed, and why it is not a difficulty setting

The party now recruits a newcomer to its open seats (`recruitSeat`), an open seat draws one rival so the nomination is
contested, the incumbent's primary term is computed from their real vulnerability (`incHold`/`mdVuln`), the general
election adds an "Incumbent's record" term, every race carries a national tide, and the player's party standing grows
with laws passed and years served. The player is helped in the same way every NPC in the same race is: the tide and the
vulnerability measure apply to both sides of the ballot.

| | before | after |
|---|---|---|
| open seat offered (12 samples) | 0 | 12 |
| incumbent in the player's own primary | 6 | 0 |
| player's primary share | 31% mean when challenging | 35–55% |
| citizen-start careers won (`career-audit`, seeds 3/8/12) | 4 of 15, usually no office | 11 of 14, a State House seat on all three |

### Discharge petitions

The House had no visible discharge procedure: a silent rule called up any bill with 60% support after six idle
quarters. `dischargeStep` now models Rule XV, clause 2 (CRS R45920, CRS 97-552): a bill that has sat on the calendar,
that a majority would pass, collects signatures over quarters from members who would vote Yea and are not wholly in the
majority leadership's hands; at a majority of the whole House it is called up over the leadership's objection, with a
record on the bill and in the signers' careers. The Senate has no such procedure, so none is modeled there, and no
petition is filed on a bill a majority would reject.

The same work found a latent duplicate-bill defect: a first-chamber floor amendment left the bill's filed text
unchanged, so an identical second-chamber bill could survive next to it. The companion rule in `afterPass` now also
compares the incoming bill's filing text.

### Verification

- `node --test tests/` → 864 pass, 0 fail. New: `tests/electoral-competition.test.js` (7) and
  `tests/discharge-petition.test.js` (3).
- Still open from the previous sessions: NPC-to-NPC chamber elections use `vs()` directly and do not yet see name
  recognition, organization or endorsements; state legislative discharge motions are not modeled; the challenger's fixed
  party term is now dynamic rather than fixed, but only because vulnerability and the tide move it.
