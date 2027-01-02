# National emergencies and impeachment (governing accuracy audit, December 2026)

Status: research note written before building either system. Facts below marked **read** were read at the source; the Constitution and sections 1621, 1622 and 1631 were read on 2027-01-02.

## National emergencies (President)

- National Emergencies Act, 50 U.S.C. 1621-1622 (https://www.law.cornell.edu/uscode/text/50/1622, **read**): the President declares a national emergency and must name the statutory powers used (1631, **read** 2027-01-02); Congress may end it by joint resolution; the President may end it by proclamation; each House must meet within six months of the declaration, and every six months after, to consider a vote on termination (1622(b)); an emergency ends on each anniversary unless, in the 90 days before it, the President publishes and transmits a notice of continuation (1622(d)).
- A joint resolution is subject to the President's veto, so ending an emergency against the President needs two-thirds of both chambers (1622(a)(1) says "enacted into law a joint resolution", read 2027-01-02; the history, *INS v. Chadha* and the 1985 amendment, is background and not used).
- The game today has `E.em` (a governor's or President's emergency span, limited to the existing `emOn` check), but no national-emergency declaration with named powers, no six-month review vote and no annual renewal.

Planned build (not done): a President's declaration naming the statute that gives the power; a six-month vote in each chamber on a termination resolution (through `chamberVote`/`carried`, never ad hoc); a veto-proof threshold to end it over the President's objection; annual renewal notice; courts may hear challenges through the existing `ctSet` modes.

Built (PR for this change): a President's declaration (`xNatEm`, five emergency kinds), the six-month review vote in both chambers (`natEmVote`, judged by each member's party and belief on the topic, never ad hoc), the veto and two-thirds override, and renewal at the anniversary. Simplifications: the named statutes are short descriptions (only the NEA was read), computer-run Presidents never declare, the termination resolution is not a filed bill, and courts do not yet hear challenges to a declaration itself. Not built: impeachment (below). Original plan, kept for the record: a President's declaration naming the statute that gives the power; a six-month vote in each chamber on a termination resolution (through `chamberVote`/`carried`, never ad hoc); a veto-proof threshold to end it over the President's objection; annual renewal notice; courts may hear challenges through the existing `ctSet` modes.



## Impeachment

- Constitution Art. I, sec. 2, cl. 5: the House has the sole power of impeachment. Art. I, sec. 3, cl. 6-7: the Senate has the sole power to try all impeachments, a conviction needs two-thirds of the members present, and the penalty is limited to removal and disqualification. Art. II, sec. 4: the President, Vice President and civil officers may be removed for treason, bribery, or other high crimes and misdemeanors. The Chief Justice presides when the President is tried (all read at https://www.archives.gov/founding-docs/constitution-transcript, 2027-01-02).
- State governors may be impeached under each state constitution; procedures differ by state (no state source read).
- The game today has no impeachment of any official.

Planned build (not done): articles drafted in the House from a documented scandal or abuse of power; a majority House vote; a Senate trial and a two-thirds conviction vote; removal triggering the existing `presExit`/`govDies` succession paths; state-level versions through each chamber's rules.

## Not claimed

Neither system is built by this note. They stay on the governing list (rows 17 and 20 of `/mnt/project-files/accuracy-1225/governing.md`).

Built (impeachment change): the lower chamber impeaches by majority and the upper chamber tries the case next quarter and convicts by two thirds (`impVote`, a roll of the real members by party, record severity and a seeded roll); the player may mount a defense (one slot) before the trial; a conviction removes the player through `setExec` and the Vice President or lieutenant governor takes over. It needs a record: the sum of the `ethics` opinion measures over eight quarters at or below -5. Simplifications: only the player's own office is tried; all states use the federal procedure (two-thirds conviction, lower chamber majority); no disqualification from future office; no Chief Justice presiding; articles are not itemised. Original plan, kept for the record: articles drafted in the House from a documented scandal or abuse of power; a majority House vote; a Senate trial and a two-thirds conviction vote; removal triggering the existing `presExit`/`govDies` succession paths; state-level versions through each chamber's rules.

## Not claimed

National emergencies and impeachment are built in their own changes; the unbuilt parts are listed above as simplifications.
