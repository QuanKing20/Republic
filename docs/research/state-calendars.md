# State election calendars, terms and ballot access

Code: `src/calendar.js` (tables, `seatUpC`, `chUpC`, `govUpC`, `calNext`, `balOf`), used by `sim.js` (`seatUp`), `career.js` (`kindFor`, `campElection`), `candidacy.js` (`avail`, `legal`), `congress.js` (`runOpts`).
Games created after this change store `G.cal = 1` and use these schedules. Older saves keep the original calendar (state House every even year, state Senate in presidential years, governor in midterm years) so that an election already scheduled in a saved career never moves.

## Why this exists

The first version used one calendar for every state. A reviewer found that Alabama's state House was given an election in 2028 although its members serve four-year terms and are elected in midterm years. Terms, election years and ballot access differ by state and are now data, not constants.

## Sources

- Ballotpedia, [Length of terms of state representatives](https://ballotpedia.org/Length_of_terms_of_state_representatives): lower-house members serve four-year terms in five states (Alabama, Louisiana, Maryland, Mississippi, North Dakota) and two-year terms in the other 44 bicameral states. Read through a search summary (August 2025 data).
- Ballotpedia, [Length of terms of state senators](https://ballotpedia.org/Length_of_terms_of_state_senators): senators serve two-year terms in 12 states, four-year terms in 30 states, and a 2-4-4 pattern in eight states (Arkansas, Delaware, Florida, Hawaii, Illinois, Minnesota, New Jersey, Texas).
- NCSL, [Number of legislators and length of terms](https://www.ncsl.org/resources/details/number-of-legislators-and-length-of-terms-in-years): the per-state table. The session could not open this page directly (the network allows search only), so the table was not read in full.
- Ballotpedia, [Signature requirements and deadlines for 2026 state government elections](https://ballotpedia.org/Signature_requirements_and_deadlines_for_2026_state_government_elections) and NCSL, [Petition requirements to run for the state legislature](https://www.ncsl.org/elections-and-campaigns/petition-requirements-to-run-for-the-state-legislature): ballot access differs by state; many states let major-party candidates pay a filing fee, some let them petition instead, some require both. Examples read from search summaries: Texas (fee $750 for the House, $1,250 for the Senate, or 500 and 1,000 signatures), New Hampshire (fee $2 for the House, $10 for the Senate), Illinois (about 500 to 1,500 signatures for the House), Washington (fee of 1 percent of the annual salary, or signatures equal to that dollar amount), Iowa (petition in lieu of a fee).

## Modeled facts

| Item | Rule in the game | Status |
|---|---|---|
| Lower house, four-year terms | AL, LA, MD, MS (all seats at once in midterm years), ND (staggered) | Verified: which five states (Ballotpedia). Election pattern for each: to verify |
| Lower house, other states | Two-year terms, every even year | Verified (Ballotpedia: 44 states) |
| Senate, two-year terms | AZ, CT, GA, ID, ME, MA, NH, NY, NC, RI, SC, VT, every even year | To verify: AZ, CT, GA, ID, ME, NH confirmed; the other six from memory |
| Senate, four-year terms | Staggered halves (one class each even year), except AL, MD, MI, LA, MS, VA, NJ (all at once in midterm years) | Term lengths: partly verified. Patterns: to verify |
| Governor, four-year terms | Midterm years, except DE, IN, MO, MT, NH, NC, ND, UT, VT, WA, WV (presidential years) | To verify against each state constitution |
| Governor, two-year terms | NH, VT (every even year) | To verify |
| Staggered seats | Each seat belongs to class 0 (presidential years) or 1 (midterm years), fixed by member id and state | Documented simplification: real chambers stagger by district number |

## Documented simplifications

- **Odd-year elections.** Kentucky (governor), Louisiana and Mississippi (all state offices), New Jersey and Virginia (legislatures and governor) vote in odd-numbered years. The game's calendar advances through even election years only, so these five states are held on the even-year cycle. This is a known limitation, listed in `docs/COMPLETION.md`; the Elections screen says so when the player's home state is one of them.
- **2-4-4 senates** are modeled as ordinary four-year staggered senates. (Real terms shorten to two years in the election after each census.)
- **Special elections** keep the existing rules.
- **Other states.** The 49 states other than the player's home state still change party control on the shared biennial cycle (`alElecState`); their individual calendars are not simulated.

## Ballot access

A first-time candidate for the lower house of the home state qualifies by petition, by filing fee, or by either, depending on the state. The model records the number of signatures (`sig`), the fee in thousands of dollars (`fee`) and whether the entry has been read from a source (`v`).

| State | Signatures | Fee | Source status |
|---|---|---|---|
| Texas | 500 | $750 | Read from a search summary of Ballotpedia and the Texas Legislature |
| New Hampshire | none | $2 | Read from a Ballotpedia summary |
| Illinois | 500 | none | Low end of a 500 to 1,500 range; to verify |
| Washington | about 580 | none | Derived from the rule "1 percent of salary"; to verify |
| All others | 100 | none | **Not verified.** A placeholder; the interface says "approximate" |

Two kinds of signature are kept apart. Names gathered on a *community petition* (the local fight in the Stories tab) show support for a cause and never count toward ballot access. Only names collected for the candidate's own petition count, and they can be gathered only while the petition drive is open.

## Open work

- Read the NCSL table and each state's constitution and election code to verify every "to verify" cell; replace the placeholder signature figure for the other 45 states; add minimum ages by state (the model uses 21 for the lower house and 25 for the senate everywhere).
- Odd-year elections.
