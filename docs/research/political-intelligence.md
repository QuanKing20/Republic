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

Fix (`src/congress.js`, `src/office.js`): pressing a bill (a meeting with the chair, an amendment, a public
campaign, reintroduction) now sets `b.pressed`, which does not decay. The leader's urgency test reads the press
record, not only the decaying number; the committee chair's "you have not pressed this lately" gate likewise. A bill
that has never been worked still dies — `tests/office.test.js` "an idle bill cannot reach law; an engaged one can"
still passes, and that invariant was deliberately preserved.

Simplification, written down: in reality a press does not guarantee a floor vote either; leadership weighs the
party agenda, the calendar and the member's standing. The model uses "worked at least once" as a proxy, because the
alternative (a pure popularity threshold) removed any reason to lobby at all.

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
- Not verified: the citizen-to-office path in the browser (4 losses, driver policy too weak); NPC repayment of
  favors; U.S. House NPC throughput.
