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
