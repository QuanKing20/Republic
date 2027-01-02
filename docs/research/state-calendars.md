# State election calendars, terms and ballot access

Code: `src/calendar.js` (tables, `seatUpC`, `chUpC`, `govUpC`, `calOdd`, `calNext`, `balOf`) and `src/candidacy.js` (`balRoute`, `balFile`), used by `sim.js` (`seatUp`), `career.js` (`kindFor`, `campElection`), `candidacy.js` (`avail`, `legal`), `congress.js` (`runOpts`).
Games created after the South Carolina/South Dakota correction store `G.cal = 2` and use these schedules. Games created in the first calendar release (`G.cal = 1`) keep the schedule they were given — South Carolina's Senate in even years and South Dakota's Senate in staggered halves — because changing it now would move an election a player already planned around. Saves from before state calendars existed keep the original calendar (state House every even year, state Senate in presidential years, governor in midterm years).

## Why this exists

The first version used one calendar for every state. A reviewer found that Alabama's state House was given an election in 2028 although its members serve four-year terms and are elected in midterm years. Terms, election years and ballot access differ by state and are now data, not constants.

## Sources

- South Carolina General Assembly, [Frequently Asked Questions](https://www.scstatehouse.gov/studentpage/coolstuff/faqs.shtml): "The Senate is composed of 46 Senators elected to serve for terms of 4 years" (Constitution Art. III §6) and "The House of Representatives is composed of 124 Representatives elected to serve for terms of 2 years" (Art. III §§2-4). Read directly, 2026-12-06. The Senate elects all seats in presidential years; the House every even year.
- South Dakota Legislature, [Constitution Art. III §6](https://sdlegislature.gov/Constitution/3-6): "The terms of office of the members of the Legislature shall be two years." Read directly, 2026-12-06. Both chambers are elected every even year; no staggered Senate classes.
- North Dakota's four-year, staggered lower-house terms were confirmed by its official legislature (owner-provided verification, 2026-12-06); no change was made to `CAL_LOW4.ND`.
- Ballotpedia, [Length of terms of state representatives](https://ballotpedia.org/Length_of_terms_of_state_representatives): lower-house members serve four-year terms in five states (Alabama, Louisiana, Maryland, Mississippi, North Dakota) and two-year terms in the other 44 bicameral states. Read through a search summary (August 2025 data).
- Ballotpedia, [Length of terms of state senators](https://ballotpedia.org/Length_of_terms_of_state_senators): senators serve two-year terms in 12 states, four-year terms in 30 states, and a 2-4-4 pattern in eight states (Arkansas, Delaware, Florida, Hawaii, Illinois, Minnesota, New Jersey, Texas).
- NCSL, [Number of legislators and length of terms](https://www.ncsl.org/resources/details/number-of-legislators-and-length-of-terms-in-years): the per-state table. The session could not open this page directly (the network allows search only), so the table was not read in full.
- NCSL, [For an odd year, 2025 packs big elections](https://www.ncsl.org/resources/details/for-an-odd-year-2025-packs-big-elections) and [Odd ones out: just four states hold off-year elections](https://www.ncsl.org/resources/details/odd-ones-out-just-4-states-hold-off-year-elections); Ballotpedia, [State legislative elections, 2027](https://ballotpedia.org/State_legislative_elections,_2027) and [Gubernatorial elections, 2027](https://ballotpedia.org/Gubernatorial_elections,_2027): New Jersey and Virginia elect governors and lower houses in 2025, and in 2027 their senates; Kentucky, Louisiana and Mississippi elect governors in 2027; Louisiana and Mississippi legislatures in 2027. Read through search summaries.
- Ballotpedia, [An overview of ballot access requirements for candidates running in 2026](https://news.ballotpedia.org/2025/12/01/an-overview-of-ballot-access-requirements-for-candidates-running-in-2026-2/): forty states require or allow signatures for the U.S. House and forty-two a filing fee; among set U.S. House fees Florida's is the highest ($10,440) and New Hampshire's the lowest ($50); U.S. Senate fees range from $100 (Alaska, New Hampshire) to $10,440 (Delaware, Florida). State officials and statutes quoted: North Carolina State Board of Elections (1 percent of salary, $1,740 for Congress in 2026), Kansas Secretary of State and statute ($1,740; governor $1,740 plus $430), West Virginia Code 3-5-8 (1 percent of salary), Delaware Department of Elections (1 percent of the aggregate term salary: $10,440 Senate, $3,480 House, $7,404 governor in 2024), California Secretary of State (governor 2 percent of salary, $4,918.58), Florida Division of Elections 2026 qualifying fees (governor $8,484 partisan; 6 percent of salary for partisan offices; Florida House example $1,781.82), Georgia (governor $5,250, Ballotpedia).
- Ballotpedia, [Signature requirements and deadlines for 2026 state government elections](https://ballotpedia.org/Signature_requirements_and_deadlines_for_2026_state_government_elections) and NCSL, [Petition requirements to run for the state legislature](https://www.ncsl.org/elections-and-campaigns/petition-requirements-to-run-for-the-state-legislature): ballot access differs by state; many states let major-party candidates pay a filing fee, some let them petition instead, some require both. Examples read from search summaries: Texas (fee $750 for the House, $1,250 for the Senate, or 500 and 1,000 signatures), New Hampshire (fee $2 for the House, $10 for the Senate), Illinois (about 500 to 1,500 signatures for the House), Washington (fee of 1 percent of the annual salary, or signatures equal to that dollar amount), Iowa (petition in lieu of a fee).

## Modeled facts

| Item | Rule in the game | Status |
|---|---|---|
| Lower house, four-year terms | AL, LA, MD, MS (all seats at once in midterm years), ND (staggered) | Verified: which five states (Ballotpedia). The pattern of each is in the game's calendar tests |
| Lower house, other states | Two-year terms, every even year | Verified (Ballotpedia: 44 states) |
| Senate, two-year terms | AZ, CT, GA, ID, ME, MA, NH, NY, NC, RI, VT, SD, every even year | SD verified (South Dakota Constitution Art. III §6: all legislators serve two years). SC removed: its Senate serves four years |
| Senate, four-year terms | Staggered halves (one class each even year), except AL, MD, MI (all at once in midterm years), LA, MS, VA (all at once in 2027, 2031), NJ, MN, KS, NM (see the last section) and SC (all 46 seats in presidential years) | SC verified (South Carolina Constitution Art. III §6; House 124 at 2 years, Senate 46 at 4 years). Other patterns: partly verified |
| Governor, four-year terms | Midterm years, except DE, IN, MO, MT, NH, NC, ND, UT, VT, WA, WV (presidential years); KY, LA, MS (odd years, 2027, 2031); NJ, VA (odd years, 2029, 2033) | Odd-year states: verified (NCSL, Ballotpedia). Others: the next election year of all 50 was compared on 2027-01-02 with https://en.wikipedia.org/wiki/List_of_current_United_States_governors (facts `governor.next-election.*`) |
| Lower house, odd years | NJ and VA (two-year terms, every odd year: 2025, 2027); LA and MS (four-year terms, 2027, 2031) | Verified (Ballotpedia, NCSL) |
| Senate, odd years | NJ, VA (2027, 2031), LA, MS (2027, 2031) | NJ and VA verified; LA and MS from NCSL summary |
| Kentucky legislature | Even years (House every two years, Senate staggered). Only the governor is elected in odd years | NCSL; one Ballotpedia piece states otherwise, so this is flagged as a conflict |
| Governor, two-year terms | NH, VT (every even year) | Compared 2027-01-02 with the same list |
| Staggered seats | Each seat belongs to class 0 (presidential years) or 1 (midterm years), fixed by member id and state | Documented simplification: real chambers stagger by district number |

## Documented simplifications

- **Odd-year elections (implemented).** Kentucky, Louisiana, Mississippi, New Jersey and Virginia hold state elections in odd-numbered years, when no federal office is on the ballot. The game follows them: `NEXTY()` returns an odd year for a player whose home state has a state election that year (`calOdd`), `elect(yr)` runs a state-only election (no U.S. House, Senate or presidential contest, no other-state elections), and the player's campaign uses the same quarterly phases (filing, primary, general election in the fourth quarter). The game begins in 2027, so a player in one of these states faces a state election in November 2027.
- **Louisiana** uses a different calendar in reality (a primary in October and a general election in November, with a runoff for some races, and closed party primaries for some offices from 2026). The game uses the common Tuesday general election for all states.
- **2-4-4 senates** are modeled as ordinary four-year staggered senates. (Real terms shorten to two years in the election after each census.)
- **Special elections** keep the existing rules.
- **Other states.** The 49 states other than the player's home state still change party control on the shared biennial cycle (`alElecState`); their individual calendars are not simulated.

## Ballot access and filing fees

Ballot access is data by state **and office** (`CAL_BA`, `CAL_BAD` in `calendar.js`): the number of valid petition signatures (`sig`), the filing fee in thousands of dollars (`fee`) and whether the figure has been read from a source (`v`). A fee stated as a share of the office's salary is converted into dollars. Where a state is not in the table the game uses a typical value for the office and says "a typical figure; the statute has not yet been checked".

| State | Office | Signatures | Fee | Status |
|---|---|---|---|---|
| Texas | State House / State Senate | 500 / 1,000 | $750 / $1,250 | Read from a Ballotpedia summary |
| New Hampshire | State House / Senate / U.S. House / U.S. Senate | none | $2 / $10 / $50 / $100 | Read from Ballotpedia summaries |
| Illinois | State House | 500 | none | Replaced: see ballot-access-50-states.md |
| Washington | State House | about 580 | none | Replaced: see ballot-access-50-states.md |
| Florida | State House / U.S. House / U.S. Senate / Governor | none | $1,782 / $10,440 / $10,440 / $8,484 | Read from Florida Division of Elections |
| North Carolina, Kansas, West Virginia, Montana | U.S. House (and U.S. Senate) | none | $1,740 | Read from state sources |
| Kansas | Governor | none | $2,170 | Read from Kansas statute |
| Delaware | U.S. House / U.S. Senate / Governor | none | $3,480 / $10,440 / $7,404 | Read from the Department of Elections (2024) |
| Idaho | U.S. House | 500 | $300 | Read from Ballotpedia |
| California / Georgia | Governor | none | $4,919 / $5,250 | Read from state sources |
| Alaska | U.S. Senate | none | $100 | Read from Ballotpedia |
| Every other state | State House / Senate | 100 / 150 | none | Replaced for most states: ballot-access-50-states.md; the rest are shown as estimates in the game |
| Every other state | U.S. House / U.S. Senate / Governor | none | $1,740 / $1,740 / $3,500 | Replaced for most states: ballot-access-50-states.md; the rest are shown as estimates in the game |
| All states | President | none | none | Presidential access is won through party nomination; state fees and electors are handled by the parties. Documented simplification |

**How the game applies it** (`balRoute`, `balFile`):

- A **first-time candidate** (a citizen who has never held office) qualifies for the state House with their own candidate petition or pays the fee from their own campaign funds. Names on a *community petition* (a cause in the Stories tab) never count.
- An **established candidate** (a sitting or former official) pays the filing fee from campaign funds the moment the campaign is opened. If funds fall short, the state party committee covers the rest. The amount actually paid and the amount covered are recorded on the campaign (`fee`, `pty`) and in its log. Where a state offers only a petition, the party organization gathers it. This is a deliberate simplification: the game does not simulate petition drives for established candidates.
- The fee is not refunded if the candidate withdraws or switches offices.

## Open work

- Read the NCSL table and each state's constitution and election code for the last estimated fees (Arizona, Arkansas and the single offices listed in ballot-access-50-states.md). Minimum ages by state are done (`GOVAGE`, `LEGAGE`), and were read in all 50 constitutions on 2027-01-02.
- Verify the placeholder ballot-access figures for the other states and for state senators; per-office minimum ages; the 2-4-4 senate cycle; the Louisiana primary system.

## Whole-senate elections in Kansas, New Mexico, Minnesota and New Jersey (2026-12-28)
The game split the Kansas, New Mexico and Minnesota senates into two halves. All three elect the whole senate at once.
- **Kansas** (40 seats) and **New Mexico** (42 seats): all in 2024 and all again in 2028. Terms are four years by constitution ([Kansas art. 2 s. 2](https://50constitutions.org/ks/constitution), [New Mexico art. IV s. 4](https://50constitutions.org/nm/constitution)); the seat counts and years were read on Wikipedia ([Kansas Senate](https://en.wikipedia.org/wiki/Kansas_Senate), [New Mexico Senate](https://en.wikipedia.org/wiki/New_Mexico_Senate)). Confirmed on official pages for Kansas: all 40 districts appear in the Secretary of State's totals for [2020](https://sos.ks.gov/elections/20elec/2020_General_Official_Vote_Totals.pdf) and [2024](https://sos.ks.gov/elections/24elec/2024-General-Election-Official-Vote-Totals.pdf). For New Mexico no complete official list was found.
- **Minnesota** (67 seats): four-year terms, "except there shall be an entire new election of all the senators at the first election of representatives after each new legislative apportionment" ([art. IV s. 4](https://50constitutions.org/mn/constitution)). That gives years ending in 0, 2 and 6; the Legislature's own page says senators elected in years ending in 0 serve two years ([Minnesota Legislature](https://www.leg.mn.gov/leg/FAQ/faq.aspx?id=79)).
- **New Jersey**: a senator elected for the term "beginning in January of the second year following the year in which a decennial census of the United States is taken" serves two years ([art. IV s. II para. 2](https://50constitutions.org/nj/constitution)). That gives years ending in 1, 3 and 7: 2027, 2031, 2033.

New careers use these (`G.cal` 3). Careers begun earlier keep the elections they were promised (`CAL_LEG2`). Other states with a two-year term after a census still use plain staggered halves.
