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

## Design decisions
- Federal chambers (`USH`, `USS`): passage = quorum present and Yeas > Nays; override = Yeas ≥ two thirds of Yeas+Nays; cloture = 60 Yeas.
- State chambers (`SH`, `SS`): passage = Yeas ≥ a majority of the full membership; override = two thirds of the full membership. **Simplification:** one override rule for all 50 states instead of each state's own table; a per-state table is future work.
- Attendance: about 3% of members miss an ordinary roll call; leaders get nearly everyone to the floor on a close vote (0.8%). About 1% of members who would vote Nay vote Present instead. These rates are deterministic per member and bill (`hn`), never `rnd()`. They are judgment-based approximations of typical House attendance, not measured values.
- The player can vote Yea, Nay or Present on a close vote; Present is a real tactic (it protects you from a Nay on the record and does not help a federal majority; in a state it is exactly a Nay).
- Records: a member's voting record stores 1 (Yea), 0 (Nay), 2 (Present), 3 (Not Voting). Interface text uses the chamber's own words: Yeas, Nays, Present, Not Voting.
