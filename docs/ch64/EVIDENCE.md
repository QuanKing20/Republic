# CH64 — Independent gameplay and political outcome audit: technical evidence

Mission: Republic #65 comment `7848818455`.
Branch: `freebuff/chamber-player-outcome-audit-1218`.
Base: exact #349 `031f3eaf82a83f5495e0be6c433ed3b7f4ce0ad5`.
Owner label: `fb2-chamber-player-outcome-audit-1218`; claim marker `38b3b21d07c41f84b5626bc4019d29a9fb25eafe`.
No production changes, no merge.

## Package built and run

Built the offline comparison package from the pinned scripts:

```sh
python tools/qa/comparison-v8_4_1/build.py
python tools/qa/comparison-v8_4_2/build.py
node tools/qa/ch61/build.js
python tools/qa/ch61/package.py
```

- Entry: `dist/ChamberV84Consolidated/Game/index.html` (loaded as `file://.../index.html?ch42=off`).
- `index.html` SHA-256: `68a3367e9bde8c6837baba04dec2ce65a2757a6c4f21b4b6b37a08d7c99403ea`.
- Rebuilt ZIP: `dist/Republic-Chamber-Consolidated-Internal-1218.zip`, 16,520,764 bytes, SHA-256 `edcfaf5fdcc3a4d3bddc0d266626fc8c1d06953499e9d0d90e6e834ff6c4b379`. The ZIP hash differs from the committed `docs/ch61/package.json` because of rebuild timestamps; `docs/ch61/package.json` was left untouched.
- Host: Windows, Node v26.14.0, Playwright 1.65.2, headless Chromium, viewport 1440x900, offline context.
- No owner saves were used; each journey started fresh.
- Every in-journey action was a real Chromium click/keyboard input. `page.evaluate` was used only to read state/text and, for J3/J3-order, to apply the labelled synthetic governor starting fixture (`G.off=1; syncSeat(); setExec('gov',G.me); G.cap=4`). No in-journey state edits or test-only action shortcuts.
- Page errors: **0** in J1, J2, J3 and the order probe.

Screenshots: `docs/ch64/shots/` (29 JPEGs, 1440x900).
Raw evidence: `docs/ch64/journey-evidence.json` (J1, J2, J3), `docs/ch64/order-probe-evidence.json` (order/court follow-up).
Reproduction scripts: `tools/qa/ch64/audit.cjs` (main driver; `--only=J1,J2,J3`, `--out=FILE`) and `tools/qa/ch64/order-probe.cjs`.

## Journey summary

| Journey | Role / state / seed | Quarters | Actions | Outcome |
|---|---|---|---|---|
| J1 | Maya Brooks, OH, D, organizer, safe seat, platform edu/hlt/hou, seed 101 | q0 Q1 2027 → q8 Q1 2029 (8 advances) | 46 | Collected 35+35+36 = 106 signatures, filed; eliminated in the 2028 Democratic primary; watched general result; ended with an auto-created 2030 campaign |
| J2 | Daniel Reed, CA, D, sitting State Representative, safe seat, platform edu/hlt/inf, seed 202 | q0 Q1 2027 → q11 Q4 2029 (11 advances) | 61 | Drafted/filed "Classroom Investment Act"; passed House, stalled on Senate calendar; won re-election 64.3% |
| J3 | Elena Vasquez, WI, R, governor (labelled synthetic start), platform edu/inf/wel, seed 303 | q0 Q1 2027 → q10 Q3 2029 (10 advances) | 42 | 7 cabinet nominations confirmed, 6 departments staffed + Commerce acting at end; decisions on rules, hiring, investigation; budget desk opened, not completed; approval 50→38 |
| J3-order | Same WI synthetic governor start, seed 303, new run | q0 Q1 2027 → q8 Q1 2029 (8 advances) | sign 1 order | Signed "Surge funding for education"; state court challenge filed next quarter; closed moot 2–1 after order expired |

### Disclosures / limitations

- **J3 role is synthetic.** It starts after the real wizard with the documented QA governor fixture above. The wizard itself creates a legislator; every post-setup decision, appointment and order is real gameplay.
- **J1 used the Elections campaign-task actions** ("Raise campaign funds", "Meet voters", "Prepare for debate") rather than the full deployment-console ad/field/appearance tools; the driver chose the campaign-task button each slot. This produced a losing primary path and the associated feedback findings; it is not an exhaustive test of every campaign tool.
- **J2's driver did not press/lobby for the bill in later quarters.** The final bill history explicitly says it was not scheduled because the player had not pressed it. The bill's failure is therefore a legitimate player-action outcome, not a bug.
- **J3's main driver missed the collapsed "Executive orders" fold.** `order-probe.cjs` covers orders separately with the same labelled fixture and 8 quarters. Its budget desk was opened but no budget was completed.
- Single seeds per journey; one Windows machine; no full regression suite or exhaustive UI audit. Screenshots were captured for key states only.

## J1 — Organizer to election (OH/D, seed 101)

Start (`docs/ch64/shots/j1-01-organizer-start.jpg`): citizen (`off=-1`), approval 50, $4k, name recognition 13, platform `edu/hlt/hou`, 0 signatures, Q1 2027.

Actions and costs:
- 3 real clicks "Collect ballot signatures" in Q1 2027: toasts "You gathered 35/35/36 valid signatures and talked to a hundred people you had not met."; total 106, requirement 100.
- 1 real click "File as a candidate": campaign created, `fl=1` (on ballot), fee $0, campaign cash $4k (`j1-02-filed-ballot.jpg`).
- Q1 2027 story action "Knock doors in your district" (1 slot).
- Q2–Q4 2027, Q1 2028: "Raise campaign funds" once → toast "Raised $20k from donors and allies." (cash 4→24); "Prepare for the debate" twice (prep 0→2); **18× "Meet voters"** across quarters. Every "Meet voters" click produced the same template naming a rotating issue (education/housing/healthcare): "Voters pressed you on [issue], which you promised to work on, and you had no bill and no result. It was an uncomfortable evening." Campaign `cs.fav` fell 0 → −6 after three q1 clicks; by Q1 2028 it was −19.54; no gain in organization or polling was observed from the action.
- Q2 2028 (q5): primary resolved. Campaign status `ph=gen`, `out="primary"`, `nom={D:"Morgan Tran", R:"Casey Keane"}`. Ballot page (`j1-05-elections-q3-2028.jpg`) says "You lost the Democratic primary for State legislative seat. Morgan Tran is the Democratic nominee." and "Not on the November ballot". Footer still says "Next: General election · Q4 2028" and panel says "This office is next on the ballot in 2028".
- Q3 2028: inbox decision "Pledge to act on welfare" adds `wel` to `G.plat` (now 4 keys). Four story actions (knock doors, house meeting on healthcare, kitchen-table fundraiser +$5k, public meeting).
- Q4 2028: general election night overlay (`j1-06-election-quarter-elections.jpg`, `j1-07-official-result.jpg`): "NOT ON THE NOVEMBER BALLOT · ELIMINATED IN THE PRIMARY"; official result Morgan Tran (D) 58.0% vs Casey Keane (R) 42.0%, margin 15.9 pts. A separate 2028 presidential result is also shown (R Luis Underhill 360 EV).
- After closing the result, Q4 2028 already shows a **new 2030 campaign** (`k:"seat", yr:2030, ph:"prim", fl:1`, campaign favorability reset, 2030 rival Joan Brooks at 42.2%), with **no `file_candidacy` or signature action after Q1 2027**. `j1-06`/`j1-07` show "CYCLE 2030", "On the ballot — State legislative seat · November 5, 2030 · Filing complete", "PRIMARY CAMPAIGN", and a "Withdraw from the race" button.
- Q4 2028–Q1 2029: driver clicked "Raise campaign funds" again once ($23k) and 7 more "Meet voters" (−2 campaign fav each).

State at end (q8 Q1 2029): still `off=-1`; approval 50→44; recognition 13→32.58; cash $23k; platform `edu/hlt/hou/wel` (4 keys); no bills; `camp={k:"seat", yr:2030, ph:"prim", fl:1}`, campaign fav −12.25. State economy drift: unemployment 4→3.05, wage index 68.57→74.23, reserve 208.02→239.13, laws 0→5 (NPC/legislature; not player-attributable).

### J1 findings

1. **Observed bug / state inconsistency — automatic ballot filing for the next cycle after elimination.** After the Q4 2028 result the game creates a 2030 campaign with `fl=1` ("filing complete", "On the ballot") without any player declaration or signature collection; the Q1 2027 path required 100 signatures and a filing click. This directly contradicts the early-game ballot-access mechanics. Evidence: J1 actions 1–4 vs. actions 38–46; q7/q8 snapshots; `j1-06`, `j1-07`, `j1-08`.
2. **Misleading feedback — post-elimination page.** After the primary loss the page simultaneously says not on the November ballot and "Next: General election · Q4 2028" / "This office is next on the ballot in 2028" (`j1-05`).
3. **Design criticism / misleading label — "Meet voters" without a record.** Available as a neutral-labeled campaign task; with no bill/result it deterministically damages campaign favorability (−2 per use) and repeats one of three issue names, with no warning or path for a citizen to acquire a bill/record. 18 of 24 campaign actions were this loop. Evidence: actions 8–10, 17–20, 24–27, 30–35; toast text; `j1-04`.
4. **Feedback clarity — polling vs. primary standing.** `j1-04` shows "POLLING 59.6% AHEAD (+5.0 points two-party vote)" in the "if you win the nomination" context while the nomination field shows Morgan Tran 55.3% PRIMARY; the player then lost the primary. After the 2030 auto-start, `j1-07` shows "Polling 48.6% BEHIND" beside "Joan Brooks 42.2% PRIMARY" — the headline and the comparison are easy to confuse.
5. **Platform cap inconsistency.** Platform started with exactly 3 keys from the wizard; the inbox "Pledge to act on welfare" added a 4th (`wel`) in both J1 and J2, while the UI/agenda shows the extra issue (J2 agenda lists Welfare; J1 end `plat` has 4 keys). J3's healthcare pledge did not add a 4th key, so the expansion is inconsistent.

## J2 — State legislator: bill, promises, re-election (CA/D, seed 202, State Representative)

Start (`j2-01-legislator-start.jpg`): sitting State Representative, CA, D, safe seat, approval 50, $0k, platform edu/hlt/inf, state unemployment 4, wage index 62.96, reserve 190.99, laws 0, Q1 2027 (end recognition 9.74). House/Senate D majority, Governor R (documented context; not changed).

Bill creation:
- Drafting desk: title **"Classroom Investment Act"**, text **"Spend $300 million on education. Raise the corporate tax by 0.5 points."** → "Analyze bill" (`j2-02-draft-analysis.jpg`): provisions spending + corporate tax; no rejected provisions; **"Chamber outlook: 63 of 80 would vote Yea — enough to pass."**
- "Review for introduction" → "File this bill" (`j2-03-bill-filed-chamber.jpg`); bill id 8, committee Education.

Quarterly play (11 advances, Q2 2027–Q4 2029; 61 logged actions):
- Q2 2027: inbox decisions "Choose witnesses", "Promise your vote", "Pledge to support it"; selected 2 witnesses; held a meeting with responses; campaign button "Close campaign". Office agenda (`j2-04-office-agenda-in-progress.jpg`): "Education — In progress: Classroom Investment Act"; Healthcare, Infrastructure "Not started".
- Q3 2027: "Work the bill"; "Endorse them"; **"Pledge to act on welfare"** (adds 4th platform key `wel` by q5); "Hear them out, no promise"; meeting.
- Q4 2027: "Promise your vote"; "Hear them out, no promise"; "Draft a bill"; meeting. Chamber screenshot (`j2-05-chamber-after-hearing.jpg`): bill "FLOOR — Awaiting scheduling by the leader. momentum strong. Floor count: 63 lean Yea of 80 (41 needed; 2 within a hair of the line). Not yet scheduled: State House Democratic leader Yasmin Ellison did not schedule it (leader support +0.0, 0% of the majority caucus in favor). NEXT STEP: You have the votes. Press the leader to schedule it, or file a discharge petition if the leadership stalls." Buttons: "Discharge petition", "Run the campaign".
- 2028: inbox "Whip the vote", "Promise your vote", "Pledge to act on welfare", etc.; meetings; bill moved to the **State Senate** (`ch:"SS"`). History: "Hearing waived: the State House already passed it."; "Markup: Education Committee voted 12–2 to report the bill to the floor; second reading, and the bill is placed on the calendar."; "Sen. Victor Reyes worked the floor and won Sen. Walter Petrov's commitment for the vote."; "The leader set a floor vote for next quarter. Current count: 34 Yea, 6 Nay (0 undecided; 21 needed)."
- Q2 2028 (q5): re-nominated (`nom.D = "Daniel Reed"`, `fl=1`; no filing click — sitting legislator ballot access was automatic), opponent Carmen Ulrich (R).
- Q4 2028 (q7): election night (`q7`, `OUR CAMPAIGN`): **Daniel Reed wins re-election 64.3% to 35.7%**, margin 28.5 pts; "You are sworn in as State Representative."
- Q1–Q4 2029: driver continued constituent inbox decisions (e.g., "Pledge to act on infrastructure", "Back Yasmin Ellison", "Draft a bill") but did not press the Senate bill. Final bill history includes: **"Not scheduled: No momentum: the leader sees no urgency because you have not pressed the bill. Lobby the leader or colleagues."** Bill remains `st:"calendar"`, `ch:"SS"`, 34 Yea / 6 Nay.

End (q11 Q4 2029): approval 48; $0k; recognition 9.74; platform `edu/hlt/inf/wel`; **bill id 8 still on Senate calendar, not law**; agenda: "Education — In progress: Classroom Investment Act is waiting for a floor vote. Count your votes first. Healthcare/Infrastructure/Welfare — Not started: No bill of yours addresses this yet." State: unemployment 4→4.29, wage index 62.96→69.25, reserve 190.99→**0**, lawCount 0→7. Six other laws passed (Schools Investment Act, Health Access Act, Infrastructure Jobs Act, Affordable Homes Act, Property Tax Relief Act, etc. — `j2-10-laws-final.jpg` shows outcome reviews and "2 in force" for Property Tax Relief, "Affordable Homes Act" with Q2 review: unemployment −0.1 pts, poverty +0.1 pts, housing cost/income −0.0×). District end: "Fox Run ... outer suburbs ... Leaning Democratic by 19 points (your party's ground); drifting Democratic; Construction; incomes 13% above the state average; education, infrastructure, housing."

### J2 findings

1. **Genuine causal legislative path exists, and legitimate failure is explained.** Witnesses, meetings, whip count, House passage, Senate committee and floor count all changed as a result of clicks; the bill failed because the player did not press it, and the bill history explicitly states that reason. No bug found in the bill pipeline.
2. **Promise completion vs. activity.** The agenda says Healthcare/Infrastructure "Not started" even though the lawbook shows active **Health Access Act** and **Infrastructure Jobs Act** passed in 2028–2029; it only counts the player's own bills (`agenda`: "No bill of yours addresses this yet"). This is a design choice, but "Not started" reads as no action on the issue and understates legislative output. The player's own bill never became law, so no promise was completed; the tracker correctly did not credit it for passage.
3. **Misleading interim feedback.** The bill card said the leader "set a floor vote for next quarter" with 34 Yea/6 Nay (21 needed) and strong momentum, yet the bill sat on the calendar for multiple quarters until a "Not scheduled: no momentum" note appeared. The final note is clear; the earlier "floor vote next quarter" phrasing overpromised.
4. **Bill/state consequences.** State reserve fell from $190.99 per person to $0, wages/unemployment moved, seven laws enacted; the lawbook distinguishes "other members' laws" and shows outcome reviews with uncertainty labels ("Limited evidence", "Adjusted comparisons, not proof of a law's causal effect"). Good political-simulation transparency.
5. **Sitting legislator auto-ballot.** Like J1's next cycle, no filing/signature action was required for the 2028 race; the primary resolved with the player as nominee. Difference from J1's first run may be incumbency, but it is another data point that ballot access depends on role/cycle rather than a consistent filing interaction.
6. **Welfare pledge expanded platform to 4 keys** (see J1 finding 5).

## J3 — Governor: appointments, decisions, orders, courts (WI/R, seed 303, synthetic start)

Fixture (labelled): newGame(WI, R, seed 303, sitting legislator) then wizard; then `G.off=1; syncSeat(); setExec("gov", G.me); G.cap=4`. Start (`j3-01-governor-executive-start.jpg`): Governor's Mansion, approval 50, $8k budget, 7 departments, all heads D from prior administration with performance 62; "0 orders in force · 0 cases before the courts"; UI shows 4 executive-order slots.

Main 10-quarter run (42 actions, 0 errors, Q1 2027–Q3 2029):
- **Appointments (real cabinet votes):** 7 `Nominate` clicks confirmed:
  - q1: Mateo Keane (Education) 21–12; Imani Tran (Health) 21–12.
  - q2: Casey Jensen (Infrastructure) 21–12; Opal Mbeki (Welfare) 21–12.
  - q3: Maya Holloway (Housing) 21–12; Yasmin Tran (Commerce) 18–15.
  - q4: Ingrid Yoder (Justice) 21–12.
  - Card outlooks were shown (e.g., "Chamber outlook 21–12: likely confirmed" / "1–32: likely rejected"; `j3-05-executive-midterm.jpg`). At end, 6 heads confirmed and Commerce had an acting head with a fresh "Name your Commerce Director" decision (candidates Mateo Yoder 20–13 likely confirmed, Ray Ramirez 20–13 likely confirmed, Joan Wozniak 5–28 likely rejected; `j3-07-executive-final.jpg`).
- **Executive decisions/rules/investigations:** inbox decisions included "Choose them myself" (nominee list), "Pledge to act on welfare", approve rules "Approve as drafted" (multiple, e.g. Telehealth licensing expansion; Tenant habitability and anti-retaliation standards), "Send a proposal", "Make education the priority of the year (1 slot)", "Host them (1 slot)", "Cooperate fully" on a State House investigation of the Commerce Department, "Authorise hiring (about +5% budget)" multiple times (Labor & Welfare staffing 48%, backlog 155, performance 50/100; Commerce 42/100), "Prosecute fully", etc. `j3-06-executive-late.jpg` shows the investigation and staffing decisions; `j3-03-courts-docket.jpg` shows the federal court docket (not the state docket).
- **Budget:** "Open the budget desk" was selected in the inbox; final state has `bud={l:"S", st:"draft", fy:2030, req all 0, dem:[]}` and UI `j3-07` shows "Budget — FY2030 being drafted" / "FY2030 budget open". No budget was submitted or enacted in this run (limitation).
- **End state (q10 Q3 2029):** approval 50→38; recognition 27.72; state unemployment 4→3.91, wage index 62.96→69.67, reserve 190.99→257.29, lawCount 0→6 (laws were of federal/other origin; executive outcomes are listed separately). End dashboard: "0 orders in force · 4 cases before the courts · FY2030 budget open"; "Needs your decision 3" includes Commerce Director vacancy, Housing department falling behind, etc.

### J3-order follow-up (same labelled fixture, new run, 8 quarters, 0 errors)

- Opened the collapsed "Executive orders" fold with a real click on its summary (`j3-09-orders-panel.jpg`); the panel listed 4 offered state orders with explicit legal-authority percentages:
  - Surge funding for education: add ~$201M/year education, cut ~$201M/year healthcare; **26% legal authority — no statute covers this; inherent powers only.**
  - Fast-track permits for construction and housing: 41% — inherent powers only; issued through notice and comment.
  - Tighten safety/consumer-protection standards: 41%.
  - Raise the wage floor for government contractors: 26%.
- Clicked "Sign (1 slot)" on **Surge funding for education** (`j3-10-order-signed.jpg`): cap 4→3; toast "Order signed: Surge funding for education. Legal authority 26%."; order id 1 `l:"S"` (state), `q:0`, `st:"active"`, `au:0.26`, `by:0` (player).
- Q2 2027: state court case **"Taxpayers Association v. State of WI"** filed (`lv:"S"`, `src:"order"`, `ord:1`, subject "Surge funding for education"). Docket path:
  - q1 `inj`; q2 `trial`: preliminary injunction 0–1; q4 `appeal`: trial ruling 0–1; q6 `sc` (appeal ruling 2–1); q8 Q1 2029: **closed — "moot by 2–1"**, defense "deference to the legislature and agency expertise"; order id 1 status **expired**.
- Final state-court page (`j3-11-state-court-ruling.jpg` / `j3-13-orders-final.jpg`): "STATE BENCH · Q1 2029 — 6 of 7 seats confirmed, 1 vacant. Nothing is pending. 1 binding rulings." "RECENT DECISIONS — Taxpayers Association v. State of WI — your case — Surge funding for education · Spending and separation of powers · filed Q2 2027 — Closed: moot by 2–1." "Courts hear only cases that arise from laws and orders actually enacted." `j3-12` shows the order/orders state after 3 quarters.
- Note: `Courts` defaults to the **Federal courts** sub-tab; state cases require clicking the **Wisconsin courts** sub-tab (the main J3 run did not, so its "cases" observations were federal docket only; the follow-up clicked it and captured the above). The final J3 main state snapshot's `ex.orders` also included a federal NPC order ("Fast-track permits...", `l:"F"`, `by:1569`); the Executive page's "Orders in force" count is for the governor's own state orders, so "0 orders in force" at end is consistent with the state order having expired, not a counting bug.

### J3 findings

1. **Executive appointment mechanics work and have real vote outcomes.** Nominees were confirmed by recorded tallies; one (Yasmin Tran) was 18–15 rather than the usual 21–12, showing contestable votes; outlook labels contradicted no result. A later vacancy (Commerce) was surfaced with a new nomination prompt.
2. **Decision volume is high and consequential in state indicators, but approval fell steadily.** State reserve rose 190.99→257.29, wages rose, unemployment fell, and six laws accrued over ten quarters while job approval fell 50→38; state outcomes are not attributable one-to-one to player choices in this run (multiple actors). Good depth, though inbox decisions (many "Approve as drafted" without visible direct effect) can feel repetitive; repeated identical decision labels ("Pledge to act on welfare", "Authorise hiring") do not always show the immediate causal delta.
3. **Orders are clearly framed with legal authority and produce real review.** Legal-authority percentages and basis are shown before signing; signing costs a slot and produces a named state-court case that moves through injunction → trial → appeal → state supreme court → closed; outcome "moot" follows the order's expiry. This is a strong simulation loop, though "moot" rather than a merits ruling means the order expired before a final merits decision; the game correctly shows the reason.
4. **Discoverability issue — Executive orders hidden in a collapsed fold** labeled "Executive orders" under "Levers of office"; the main J3 driver missed it for 10 quarters because folds must be opened by clicking the summary. Not a bug, but easy to overlook; the fold is the only place where state orders can be signed.
5. **Budget desk not completed in this audit; UI and state show it open/drafting.** The FY2030 budget remained in draft with zero requests and no negotiations in the main run. The budget mechanic is reachable and explains tradeoffs; this audit cannot attest to its full negotiation/legislature path.

## Cross-journey technical notes

- **Environment / RNG:** wizard accepted seed values in `#ng-sd` (101/202/303) and the game ran deterministically enough for repeated runs; snapshots record live RNG state as `rngState`, not the initial seed (initial seeds are in `config`).
- **Page errors:** none. No crash/console exception observed in any of the four runs.
- **Loading/offline:** package loaded from `file://` with no network; screenshots and evidence generated offline.
- **Not tested / out of scope:** graphical/UI redesign, whole-package nav coverage, full regression tests, production merge, paid resources, owner saves. No automated tests were used to replace gameplay; existing test files were not run.
- **Timebox:** paused at checkpoints; total wall clock stayed within the bounded audit session, with J2/J3 running concurrently in separate Chromium contexts. `audit.cjs --only` and separate `--out` made the split and resume safe; J3 was merged into `journey-evidence.json` from its separate run.
