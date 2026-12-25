# Legislative procedure: roll calls and thresholds

## Sources
- U.S. Constitution, Art. I §5 (quorum is a majority; the yeas and nays are entered on the journal at the desire of one fifth of those present), §3 (Vice President votes only to break a tie), §7 (veto; override by two thirds of each house), Art. V (amendments): https://constitution.congress.gov/constitution/
- House Clerk, electronic roll call pages (vote categories Yea, Nay, Present, Not Voting, with party breakdowns): https://clerk.house.gov/Votes — **verified 2026: pages list Yeas, Nays, Present and Not Voting; a Present vote is real but rare.**
- Rules of the House of Representatives (Rule XX, voting and quorum calls): https://rules.house.gov/ — **to verify wording**
- Standing Rules of the Senate (Rule XXII, cloture: three fifths of Senators duly chosen and sworn; two thirds of those present and voting on a change to the rules): https://www.rules.senate.gov/rules-of-the-senate — **to verify wording**
- Senate roll call votes (Yea, Nay, Present, Not Voting): https://www.senate.gov/legislative/votes.htm
- NCSL, executive veto powers and override thresholds: https://www.ncsl.org/about-state-legislatures/separation-of-powers-executive-veto-powers — **verified 2026: thresholds range from a simple majority to two thirds, measured either against members elected or members present, and differ by state.** Ballotpedia counts 36 states at two thirds, seven at three fifths, six at a simple majority: https://ballotpedia.org/Veto_overrides_in_state_legislatures

## Findings
- A member's recorded position is one of **Yea, Nay, Present, Not Voting**. *Present* counts toward the quorum but not toward the majority; *Not Voting* counts toward nothing.
- Congress passes ordinary bills by a **majority of those voting** with a quorum present. A Present vote or an absence therefore does not help the opposition; it only lowers the number needed.
- The Senate tie is broken by the Vice President. Cloture on legislation needs **60** Yeas (three fifths of the 100 Senators), not 60 of those voting.
- Veto override and constitutional amendments: two thirds of those voting, a quorum present, in each house.
- Most state constitutions require a **majority of all members elected** to pass a bill, so there a Present vote or an absence works like a Nay (**to verify per state; some use a majority of a quorum**). Override thresholds vary by state (see NCSL, Ballotpedia).

## State thresholds (M15, second pass)
Sources actually read in this session were search-result summaries; the NCSL and Ballotpedia pages themselves could not be fetched (the cloud session blocks those hosts), so the table below states which facts rest on which source.
- **Veto override, three fifths:** Delaware, Illinois, Maryland, Nebraska, North Carolina, Ohio, Rhode Island ([MultiState supermajority guide](https://www.multistate.us/elections/supermajorities-101); Ballotpedia, [Veto overrides in state legislatures](https://ballotpedia.org/Veto_overrides_in_state_legislatures), confirms Maryland, Illinois and North Carolina). North Carolina and Rhode Island measure three fifths of members *present and voting*; the others of members elected (**to verify per state**).
- **Veto override, simple majority of members elected:** Indiana, Kentucky, Tennessee (MultiState; Ballotpedia confirms Kentucky), Alabama (independent review of this project, 2026), Arkansas and West Virginia (background knowledge, **to verify**).
- **Every other state:** two thirds, modeled as two thirds of members elected. The sources disagree on the count (Ballotpedia 36 states, MultiState 37 states at two thirds), and some states use members present; per-state basis for the two-thirds states is **to verify** and stays a documented simplification.
- **Passing an ordinary bill:** a majority of all members elected in Arizona, Kansas, Kentucky, Minnesota, Nebraska, New York, Oregon, South Dakota, Utah and Washington (each state constitution, via search results); a majority of members present in New Mexico (legislative handbook) and, in an older source that **needs checking**, Wisconsin. The game applies "members elected" everywhere except New Mexico and Wisconsin (`PASSP`). Revenue-bill supermajorities (for example Oregon's three fifths) are not modeled.
- **Federal:** override needs two thirds of those voting with a quorum present (Constitution, Art. I, §5 and §7); the Vice President votes only to break a tie (Art. I, §3), never on cloture or an override, and a tie-breaking vote cannot create a quorum.
- Code: `OVR` and `PASSP` in `src/data.js`; `carried`, `overrides`, `ovRule`, `vpTie` in `src/congress.js`. Tests: `tests/m15.test.js`.

## Voting semantics (M15)
Yea, Nay, Present and Not Voting are four different facts. In relationships, deals, caucuses, interest groups and records: **Nay** is opposition; **Present** is a recorded position that is neither support nor opposition (it never keeps a promise to vote Yea or to vote Nay, and moves no group or caucus standing); **Not Voting** forms no memory at all. The player's own votes are recorded too (800 roll calls, with the bill title, the result and whether the vote followed the party majority); legislators keep 120 roll calls plus lifetime totals.

## Design decisions
- Federal chambers (`USH`, `USS`): passage = quorum present and Yeas > Nays; override = quorum present and Yeas ≥ two thirds of Yeas+Nays; cloture = 60 Yeas; Senate ties are broken by the Vice President only when a quorum is present.
- State chambers (`SH`, `SS`): passage and override follow the per-state table above. **Simplification:** two thirds of members elected is the default for states whose basis is unverified.
- Attendance: about 3% of members miss an ordinary roll call; leaders get nearly everyone to the floor on a close vote (0.8%). About 1% of members who would vote Nay vote Present instead. These rates are deterministic per member and bill (`hn`), never `rnd()`. They are judgment-based approximations of typical House attendance, not measured values.
- The player can vote Yea, Nay or Present on a close vote; Present is a real tactic (it protects you from a Nay on the record and does not help a federal majority; in a state it is exactly a Nay).
- Records: a member's voting record stores 1 (Yea), 0 (Nay), 2 (Present), 3 (Not Voting). Interface text uses the chamber's own words: Yeas, Nays, Present, Not Voting.

## M16 addendum: state passage standards and readings (search-level, to verify)
- Passage by a majority of **members elected** (not just present) is written into the constitutions of Nebraska, Utah and Louisiana (search results: https://www.nebraskalegislature.gov/laws/articles.php?article=III-13, https://legis.la.gov/legis/Law.aspx?d=206411, https://le.utah.gov/xcode/ArticleVI/UC_AVI_S22_1800010118000101.html). New Mexico lists a majority of members present (https://nmlegis.gov/publications/handbook/house_legislative_voting_24.pdf). A 1960s Maryland convention record said about two-thirds of states used members elected; treat as dated.
- Three readings: Louisiana requires reading by title on three separate days in each house; Minnesota requires three reports; Kentucky lets a majority of all members elected dispense with the second and third readings (same sources). Wisconsin sets three-fifths of members elected for some fiscal bills.
- Game status: per-state thresholds exist in `OVR` and `PASSP` (src/data.js). The game does not yet simulate readings, motions or calendars; this stays open in docs/COMPLETION.md. Every state's rule remains **to verify** against its constitution and chamber rules until read directly.

## M17: floor procedure (House paths, Senate practice, readings)
Sources (CRS and House Practice, found by search; summaries read, full PDFs not opened — **search-level verification**):
- Suspension of the rules in the House: debate limited to 40 minutes, no floor amendments, passage needs two thirds of those present and voting with a quorum; a failed suspension does not end the matter, the bill can return under a Rules Committee special rule, which needs a simple majority. https://sgp.fas.org/crs/misc/98-314.pdf , https://sgp.fas.org/crs/misc/R46364.pdf , https://www.gpo.gov/fdsys/pkg/GPO-HPRACTICE-115/html/GPO-HPRACTICE-115-54.htm
- Discharge petition: 218 signatures (a majority of the whole House); a motion to discharge follows only after at least seven legislative days and on a second or fourth Monday. https://sgp.fas.org/crs/misc/R45920.pdf
- Senate: most measures reach the floor by unanimous consent; the motion to proceed is used when consent cannot be obtained; cloture needs three fifths, followed by up to 30 hours of consideration. https://www.everycrsreport.com/reports/RS21255.html , https://www.congress.gov/crs_external_products/RS/PDF/RS20668/RS20668.17.pdf
- States: a bill is read the first time (by title) on introduction and referral, read a second time when reported from committee, and read a third time before final passage (Louisiana: by title on three separate days; Minnesota: three reports; Kentucky: second and third readings may be dispensed with by a majority of members elected). Search-level, **to verify per state**.

Implemented (M17): in the U.S. House, a bill the leadership schedules with at least 70% of all members projected in favor moves **under suspension** (two thirds of those voting, with a quorum); if it falls short it returns to the calendar and is brought up **under a special rule** (majority) the next time. Other bills go under a special rule. Discharged bills follow the discharge procedure as before. State chamber histories use the reading language (first reading and referral, second reading on report, third reading on passage). Simplification: the time step is a quarter, so "separate days" requirements are always met; the Rules Committee special rule is not a separate recorded vote; Senate unanimous-consent passage and holds are not modeled (all Senate passage is by roll call, with cloture at 60). Code: `fpath`, `suspOK`, `floor` (src/congress.js). Tests: `tests/m16c.test.js`.

## M19: buying cloture (Rule XXII in practice)

### Sources
- CRS, *Invoking Cloture in the Senate* (98-425): at least 16 Senators sign the motion; it lies over until the second calendar day on which the Senate is in session; the vote is one hour after the Senate convenes that day, after a quorum call; three fifths of Senators duly chosen and sworn (usually 60) on legislation. https://www.congress.gov/crs-product/98-425 — **read 2026.**
- CRS, *Filibusters and Cloture in the Senate* (RL30360): 60 votes on legislation, two thirds of those present and voting on a change to the standing rules, a simple majority on nominations (2013 and 2017 precedents); after cloture, consideration is limited to 30 hours and only germaneness-qualified amendments filed in advance may be offered. https://www.congress.gov/crs-product/RL30360
- CRS, *Proposals to Change the Operation of Cloture* (R41342): the present rule dates from 1986; the motion needs 16 signatures; the presiding officer puts “Is it the sense of the Senate that the debate shall be brought to a close?” and the vote is a mandatory yea-and-nay. https://www.congress.gov/crs-product/R41342
- Senate Manual, Rule XXII (110th Congress, govinfo): the rule text quoted above. https://www.govinfo.gov/content/pkg/SMAN-110/html/SMAN-110-pg20-2.htm

### Findings
- A leader short of 60 does not simply lose. In practice the majority leader negotiates: an amendment the holdouts will accept, or a unanimous consent agreement on time. Rule XXII contains no such trade; it happens through the ordinary amendment process while the motion ripens.
- Because cloture limits later amendments to a pre-specified set, the trade has to be struck **before** the vote, which is why the modeled offer arrives on the failed vote rather than after it.
- The House has no cloture, so a House majority always reaches a vote (already modeled through `fpath`, including suspension of the rules).

### Model
- When a Senate bill fails cloture with at least 46 Yeas, the majority leader computes the smallest amendment that reaches 60 (`compromise(b, V, members("USS"), 60)`). If there is one, the bill stays on the calendar and is voted on again with the new text.
- NPC-sponsored bills: the leader settles it, the bill's record names the members who offered the amendments, and the change is announced.
- The player's own bill: offered as a decision (“Accept the amendment” / “Hold the text”), because it is the player's text. Holding is recorded on the bill and refuses the trade for good.
- **Nothing passes on fewer than 60 Yeas.** The trade changes the text; the vote is taken again. No threshold was lowered.

### Documented simplifications
- No 16-signature petition, no two-day layover and no 30-hour post-cloture clock; the motion and its ripening are folded into the quarterly vote.
- Only the leader's amendment trade is modeled. A formal unanimous consent agreement or a time agreement is not.
- The amendment search is bounded to two rounds of `amendOpts`, the same limit the committee compromise uses, so the most generous possible package may be missed on a very wide bill.

### Verification
- `tests/cloture-negotiation.test.js`: accepting changes the Senate text (not the filed text) and records the negotiation; holding refuses it and leaves the bill as filed; a 28-quarter run contains no Senate passage below 60 Yeas.
- Measured over four seeded careers × 40 quarters (seeds 7, 19, 43, 55): Senate passages 38 → 41, enacted laws 87 → 90, ten bills took the trade. In one seed nothing came close to 60 and no offer appeared, which is the honest result.

## Integration onto alpha and the 59-Yea defect (2026-12-06)

The discharge petition and cloture-trade rules were ported onto `chatgpt/integrated-alpha` `fa3bf1b`, which had neither.
The port immediately failed the "no Senate bill passes on fewer than 60 Yeas" test: a `Regulatory Relief Act` passed 59-35
with five not voting. The filibuster was only modeled when the opposition was the sponsor's opposite party or ideologically
distant, and its trigger also subtracted not-voting senators from the 41-Nay threshold, so a recorded majority could pass a
Senate bill short of 60. The model has no unanimous-consent or voice-vote path, so a recorded passage must require 60 Yeas
whatever the Nays and absences are; the condition is now simply `Yeas < 60` and the bill goes through cloture, the leader's
amendment trade or reconciliation. The test was not changed.

## Session clock (1225)
Sources read: Council of State Governments, *Book of the States* 2023, table 3.14 "Bill Pre-Filing, Reference and Carryover" (https://bookofthestates.org/tables/2023-3-14/): 24 states allow carryover (AK CA GA HI IL IA KS ME MA MI MN NE NH NJ NY NC OH OK SC TN VT VA WA WI), the rest do not or are not listed. NCSL (via search summary): legislation in 25 states carries over from the odd to the even year; NJ and VA carry from the even to the odd year; MT, NV, ND and TX meet only in odd years. U.S. bills die at the end of the two-year Congress (Constitution Art. I; every bill must be reintroduced in the next Congress).
Game rule: a bill that never received a hearing dies when its Congress (8 quarters, January of odd years) or session ends (carry states: two-year session, others: each year; NJ and VA turn over in even years; MT NV ND TX use eight quarters). Delaware and Pennsylvania are treated as carry states against the 2023 table (two-year General Assemblies; FiscalNote 2025 list): **to verify**.
Documented simplification: a game quarter is a season, so stages move once a quarter; a strict clock on every stage cut laws from ~16% to ~2% of bills in 12 scripted careers. Only bills that never reached a hearing (and have sat two quarters) die at the boundary; bills that moved are carried through the end-of-session rush. Measured after the change: player's own bills 21.6% to 21.1% become law, NPC federal 15.6% to 12.2%, NPC state 16.9% to 14.5%.
Code: `CARRY`, `sessCfg`, `sessLeft`, `sessEnded`, `sessMark`, `dieIn` in `src/congress.js`; tests in `tests/stall-warning.test.js`.

## State legislative term limits (1225)
Source read 2026-12-25: Wikipedia, "Term limits in the United States" (https://en.wikipedia.org/wiki/Term_limits_in_the_United_States), citing NCSL. In force: AZ 8 years, AR 12, CA 12, CO 8, FL 8, LA 12, ME 8, MI 12, MO 8, MT 8 (within 16 years), NE 8 (unicameral), NV 12, ND 8 (for members elected after 2022), OH 8, OK 12, SD 8. Illinois limits only Senate leaders (not modelled). Repealed or struck down: ID, UT, MA, WA, WY, OR. No federal term limits for Congress. NCSL's own page returned 403 from this environment; **to verify** against NCSL when reachable.
Game: `TLIM`, `tlimOf`, `tlOut` in `src/campaign.js`. NPC incumbents who have completed the limit in their chamber retire at the next election ("Term-limited out of the ..."); the player's `eligP` bars another term when years served by the election reach the limit. Simplifications: years are counted in the current chamber (AR, CA, LA, MI, NV, OK count across chambers; MT uses a 16-year window).

## U.S. Senate vacancies by state (1225)
Sources read 2026-12-25: Pew Research Center, "How do states fill vacancies in the U.S. Senate?" (https://www.pewresearch.org/short-reads/2024/08/06/how-do-states-fill-vacancies-in-the-us-senate-it-depends-on-the-state/): 45 states let the governor appoint, 11 of them with limits; special election only: KY ND OR RI WI; same-party: AZ NV OK; list of three from the departed senator's party: HI MD MT NC WV WY; Utah: list from the legislature; Connecticut: two thirds of the legislature approve and only if a year or less remains. Wikipedia, "United States Senate special elections" (https://en.wikipedia.org/wiki/United_States_Senate_special_elections): Oregon reinstated a same-party appointment in 2025; Kentucky ended appointments in 2024; Alaska's law is unclear. Game: `SVAC` and `mdSucceed` in `src/mind.js`. Special-election states return no appointee and the existing generic fill stands in for the winner (simplification: no vacant seat or special-election campaign for Senate vacancies). Open gap: a player governor has no desk for choosing a Senate appointee. **To verify**: Connecticut and Alaska, and the Oregon 2025 change.

## Line-item veto (1225)
Sources read 2026-12-25 (search summaries): Ballotpedia, "Line item veto authority" (https://ballotpedia.org/Line_item_veto_authority): 44 states give governors a line-item veto; Indiana, Nevada, New Hampshire, North Carolina, Rhode Island and Vermont do not (the page says it is not regularly updated; PolitiFact traced the 44 to The Book of the States 2012 survey). The President has none (*Clinton v. City of New York*, 1998, NPR). Game: `NOILV`, `hasILV`, `itemVeto` and the NPC governor path in `execStep` (`src/congress.js`). Simplifications: only spending/tax provisions (`FISC`) can be struck; a struck item is not put to an override vote; the player governor's desk has no item-veto button yet; bills mixing spending items with other items are rare in generated play, so in 12 scripted careers the rule never fired (state laws 9.7% to 10.0%, no change).

## Override bases and carry-over verified against sources (1225)
Wikipedia, "Veto power in the United States" (https://en.wikipedia.org/wiki/Veto_power_in_the_United_States, read 2026-12-25) agrees with the game's majority (AL AR IN KY TN WV) and three-fifths (DE IL MD NE OH elected; NC RI present) states, and says two thirds of members **present** applies in FL ID MT NH NM OR TX VT WA WI (Virginia: two thirds present including a majority of those elected). The game previously counted two thirds of members elected everywhere else; those eleven states now use the present basis (`OVR` in `src/data.js`). Alaska and Arizona have a three-quarters rule for some bills (not modelled). The six states without a line-item veto match Ballotpedia. All of these are now machine-checked in `tests/facts/real-world-facts.json` (ids `override.*`, `termlimit.*`, `vacancy.*`, `carryover.*`); `tests/real-world-facts.test.js` fails if the game drifts from a source.

Sources read 2026-12-25 (search summaries): Ballotpedia, "Line item veto authority" (https://ballotpedia.org/Line_item_veto_authority): 44 states give governors a line-item veto; Indiana, Nevada, New Hampshire, North Carolina, Rhode Island and Vermont do not (the page says it is not regularly updated; PolitiFact traced the 44 to The Book of the States 2012 survey). The President has none (*Clinton v. City of New York*, 1998, NPR). Game: `NOILV`, `hasILV`, `itemVeto` and the NPC governor path in `execStep` (`src/congress.js`). Simplifications: only spending/tax provisions (`FISC`) can be struck; struck items are put to the same override vote as a whole-bill veto (`ovRule` of each chamber); the player governor strikes items with checkboxes on the Executive desk; bills mixing spending items with other items are rare in generated play, so in 12 scripted careers the rule never fired (state laws 9.7% to 10.0%, no change).
