# Pardons and clemency

Status: **sources read 2026-12-28**.

## Federal
The President "shall have Power to Grant Reprieves and Pardons for Offences against the United States, except in Cases of Impeachment" (U.S. Constitution, Art. II, sec. 2, cl. 1; read at https://www.archives.gov/founding-docs/constitution-transcript, 2027-01-02).

## States
Main source for all 50: Collateral Consequences Resource Center, "50-State Comparison: Pardon Policy & Practice", sections 3 and 4, https://ccresourcecenter.org/state-restoration-profiles/50-state-comparisoncharacteristics-of-pardon-authorities-2/ (its long chart is marked July 2024 and "not updated recently"; section 3 has no date of its own).

| Game code | States | Rule |
|---|---|---|
| n | AL, CT, GA, SC, UT | An independent board decides. The governor keeps capital cases in AL and SC, which the game does not have. |
| i | ID | A commission decides. The governor must approve only where the crime can bring death or life. |
| r | AZ, DE, LA, MA, NH, OK, PA, RI, TX | The governor cannot act without a yes from a board, a council (MA, NH) or the senate (RI). |
| f, m, b, v | FL, MN, NE, NV | The governor is one member of the board that decides. |
| (advice) | AK, AR, KS, MI, MO, MT, OH, WA | The governor must hear a board but may decide the other way. |
| not listed | the other 23 | The governor decides. |

Laws opened for the unusual ones (2026-12-28):
- Idaho Code 20-1016: approval within 30 days for offenses whose maximum is death or life; drug offenses excepted. https://legislature.idaho.gov/statutesrules/idstat/Title20/T20CH10/SECT20-1016 . Robbery "may be extended to life", 18-6503: https://legislature.idaho.gov/statutesrules/idstat/Title18/T18CH65/SECT18-6503
- Minnesota Statutes 638.12: a grant fails "if the governor or a board majority duly convened opposes". https://www.revisor.mn.gov/statutes/cite/638.12
- Nevada Constitution, Art. 5, sec. 14: governor, justices and attorney general; "a majority of the members ... is sufficient for any action". https://www.leg.state.nv.us/const/nvconst.html
- Nebraska Constitution IV-13: governor, attorney general and secretary of state sitting as a board. https://nebraskalegislature.gov/laws/articles.php?article=IV-13
- South Carolina Code 24-21-920: clemency other than capital cases "shall be vested in the Board". https://www.scstatehouse.gov/code/t24c021.php
- Connecticut General Statutes ch. 961, 54-130a (board's authority over commutations and pardons; heading read only). https://www.cga.ct.gov/current/pub/chap_961.htm
- Iowa Code 914.3 and 914.4: the board of parole advises "upon request of the governor", may also recommend people itself, and the governor must answer such a recommendation within 90 days but may refuse it. https://www.legis.iowa.gov/docs/code/914.pdf . The 50-state source lists Iowa under "may consult" in section 3 but says "required to consider" in section 4; the code settles it.
- Florida (governor with two Cabinet members), Georgia (board): search summaries of the constitutions, plus the 50-state source. Alabama and Utah: the 50-state source only.

`tests/clemency.test.js` fails if the game's table (`CLEM`, exec.js) stops matching this one.

## Game (`exec.js`: `clemOf`, `clemSays`, `exClemency`, `exClemAct`, `exClemReport`)
At most one petition is open at a time, about one quarter in five. The card gives the offense, the sentence, the prison record, whether the victims object, what the board or the other members think, and what the attorney general thinks. The attorney general remembers whether you took the advice. Going against a parole board you must consult costs a little trust. On a board, a lost vote is still a public vote but frees nobody. A release is judged three quarters later by a fixed roll; violent offenders with poor records are arrested again most often. Where a board decides alone, its decisions appear in the news. A petition left unanswered frees nobody, unless the rest of the board has the votes without the governor.

## Simplifications
- Iowa's board can recommend people on its own, and the governor may ask its advice. The game's Iowa cards show neither.
- On a board, the attorney general's vote follows the opinion printed on the card. The other members' votes are rolled.
- Pardon and commutation follow the same rule in each state. The 50-state source is about pardons; commutation rules differ in places.
- California's supreme court approval for people with two felonies is left out: petitions do not say how many convictions a person has.
- South Dakota is left to the governor: the constitution allows it, though in practice the board is asked.
- How other board members vote, how often a board says yes, and every chance of a new arrest are the game's own numbers.
- No waiting periods, no pardons of allies, no mass clemency, and no effect on the prison count.
- A petition already open in an older save is decided under the old rule.

## Federal petitions never speak of a parole hearing (checked 2026-12-30)
Source: 18 U.S.C. 3551, effective-date and savings notes, https://www.law.cornell.edu/uscode/text/18/3551 (opened 2026-12-30). The Sentencing Reform Act, enacted October 12, 1984, took effect "on the first day of the first calendar month beginning 36 months after the date of enactment", which is November 1, 1987. The old parole chapter (311) stays in force only for people whose crimes came before that day. The petitions in the game are for sentences partly served in 2027 and later, so nobody in them ever had a federal parole hearing. The card used to say "at the last parole hearing". A state petition does not mention one either, because some states have ended parole too. Federal petitions name the U.S. attorney and federal agents, not a county prosecutor or a sheriff.
