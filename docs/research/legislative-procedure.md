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
