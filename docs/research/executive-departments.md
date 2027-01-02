# Executive departments (governing accuracy audit, December 2026)

Real federal cabinet: fifteen executive departments (Agriculture, Commerce, Defense, Education, Energy, Health and Human Services, Homeland Security, Housing and Urban Development, Interior, Justice, Labor, State, Transportation, Treasury, Veterans Affairs) plus cabinet-level offices. Source to read: https://www.whitehouse.gov/administration/cabinet/ (opened 2027-01-02: it lists the same fifteen). The page calls one of them the Department of War; the law still says Department of Defense ([10 U.S.C. 111](https://www.law.cornell.edu/uscode/text/10/111)).

The game models seven agencies (`AGD` in `exec.js`) because each one drives a spending area and an effect on the economy (`s.agf`). The omissions are deliberate simplifications: Defense, State, Treasury, Homeland Security, Energy, Interior, Agriculture and Veterans Affairs are federal matters handled elsewhere (`foreign.js`, `fiscal.js`, `energy.js`) or not modeled.

Names used: Education; Health and Human Services; Transportation; Labor; Housing and Urban Development (federal) / Housing (state); Commerce; Justice (the Attorney General). The old "Labor and Welfare" and "Health" were not real department names. Welfare programs (TANF, SNAP) really sit with Health and Human Services and Agriculture; in the game the welfare spending area is still administered by the Labor agency, a documented simplification.

## A tied confirmation (added 2026-12-29)

- Source opened 2026-12-29: U.S. Senate, "Votes to Break Ties in the Senate", <https://www.senate.gov/legislative/TieVotes.htm>. It quotes the Constitution: the Vice President "shall have no Vote, unless they be equally divided", and lists cabinet nominees confirmed 51 to 50 this way (Elisabeth DeVos, February 7, 2017; Peter Hegseth, January 24, 2025).
- In the game: a President's nominee who ties in the Senate is confirmed when there is a Vice President (`cfV` in exec.js). Before this, a tie counted as a rejection.
- Simplification: the Vice President always votes for the President's own nominee. Whether a lieutenant governor may break such a tie differs from state to state and was not researched; in a state, a tie still fails.
- Checked by `tests/launcher-played-most-1302.test.js` ("a tied Senate").
