# Candidacy and running for office (M16)

Status: constitutional age and residency rules read from the Constitution; state filing and resign-to-run details are covered by later notes: [ballot-access-50-states.md](ballot-access-50-states.md), [filing-calendar.md](filing-calendar.md).

## Findings
- **Constitutional qualifications.** U.S. House: 25 years old, citizen for seven years, inhabitant of the state (Art. I, §2). U.S. Senate: 30, citizen for nine years, inhabitant (Art. I, §3). President: natural-born citizen, 35, resident for 14 years (Art. II, §1); no more than two elected terms (22nd Amendment). Source: https://constitution.congress.gov
- **State offices.** Qualifications come from each state constitution (commonly 18-30 for legislators, 30 for governor in many states). The ages are listed by state in "Minimum ages by state" below. Governors' term limits vary by state: [Ballotpedia](https://ballotpedia.org/States_with_gubernatorial_term_limits) (read 2026-12-04) lists thirteen states with no limit (CT, ID, IL, IA, MA, MN, NH, NY, TX, UT, VT, WA, WI); in most others the limit is two consecutive terms, and nine have a lifetime limit. The game applies two consecutive terms in every other state to the player and to every NPC governor alike (`govCap` in `campaign.js`); lifetime limits are a documented simplification (a term-limited governor can return after sitting out). The game uses two consecutive terms.
- **Achievements are not qualifications.** No law requires prior office, laws passed or party standing for any of these offices. The game therefore treats law (age, residency, term limits) as the only barrier and reports inexperience as lower viability (the vote model's Experience term, name recognition, money, endorsements).
- **Resign-to-run.** Ballotpedia lists five states with resign-to-run laws (Arizona, Florida, Georgia, Hawaii, Texas); details differ and depend on the term remaining. https://ballotpedia.org/Resign-to-run_law (search summary; page not fetched). **Simplification:** the game applies one rule: you cannot appear on the ballot for two offices; if your own seat is up while you run for another office, a successor holds it.
- **Filing and primaries.** Filing deadlines and primary dates are set by each state and change by year (Ballotpedia and secretary of state candidate guides). **Simplification:** filing closes at the end of the first quarter (March) of the election year, primaries fall in the second quarter, debates in the third, and the general election is the Tuesday after the first Monday in November (federal law, 2 U.S.C. §7 and 3 U.S.C. §1).

## Verification status
Constitutional qualifications: verified from the Constitution text. State minimum ages read in all 50 constitutions (2027-01-02). State filing rules: [ballot-access-50-states.md](ballot-access-50-states.md). Resign-to-run laws are not modeled (simplification).

## Governors' term limits (2026-12-05)
**All 37 states were checked in their constitution or statute on 2026-12-28, and Louisiana now has a lifetime limit: see [term-limits.md](term-limits.md), which replaces the notes below where they differ.**
Source: Ballotpedia, [States with gubernatorial term limits](https://ballotpedia.org/States_with_gubernatorial_term_limits) (37 states limit governors; nine of them by lifetime limit), cross-read with World Population Review's lifetime list and the NGA roster. The sitting-governor constitutional clauses were read later: [term-limits.md](term-limits.md).
| Rule | States |
|---|---|
| No limit (13) | CT, IA, ID, IL, MA, MN, NH, NY, TX, UT, VT, WA, WI |
| Two terms in a lifetime (9) | AR, CA, DE, MI, MO, MS, ND, NV, OK |
| May not succeed themself (one consecutive term; may run again after a gap) | VA |
| Two consecutive terms, then a gap | every other state |
Verified 2026-12-05: **Indiana** Constitution Art. 5 §1 ([Justia](https://law.justia.com/constitution/indiana/art5.html)) and **Oregon** Constitution Art. 5 §1 ([Ballotpedia](https://ballotpedia.org/Article_V,_Oregon_Constitution)) say no person is eligible for more than eight years in any twelve (two terms, then one term out); **Montana** Const. Art. 4 §8 (initiative CI-64, 1992; [Ballotpedia](https://ballotpedia.org/Montana_Term_Limits,_CI-64_(1992))) and **Wyoming** statute (kept for the governor after *Cathcart v. Meyer*, 2004, struck the legislative limits; [Wikipedia](https://en.wikipedia.org/wiki/Term_limits_in_Wyoming)) allow eight in sixteen (two terms, then two out). Both texts were read on 2027-01-01 (round 3 below). Kentucky: out for the next term (Ballotpedia). The game models these as `GVGAP` (years out after a second consecutive term: IN/OR/KY 4, MT/WY 8) with `m.gz` (set when a governor leaves office; `gzMark`), for the player (`eligP`) and every NPC (`eligible`) alike. Other simplification: the exact partial-term arithmetic of "eight in twelve" is not tracked (a governor who served one term has no gap).

### Verification round 2 (2026-12-05, web search; Ballotpedia itself could not be fetched from this environment, so each line is search-result level)
| State | Finding | Source |
|---|---|---|
| Kentucky | 1992 amendment, Constitution §71: two consecutive terms, then ineligible for four years | [Kentucky LRC research report](https://apps.legislature.ky.gov/lrc/publications/ResearchReports/RR137.pdf), [Ballotpedia](https://ballotpedia.org/Kentucky_Governor) |
| Tennessee | Art. III §4: no more than two consecutive terms, partial terms included; one term out | [Justia](https://law.justia.com/constitution/tennessee/article-iii/section-4/) |
| Nebraska | ineligible for four years after two consecutive terms | [Ballotpedia](https://ballotpedia.org/States_with_gubernatorial_term_limits) (quoted clause) |
| Alabama | Amendment 282: may succeed himself, but "no person shall be eligible to succeed himself for more than one additional term" = two consecutive terms | [Ballotpedia](https://ballotpedia.org/States_with_gubernatorial_term_limits) |
| Virginia | Art. V §1: a governor may not succeed himself; may serve again after a break | [Virginia LIS](https://law.lis.virginia.gov/constitution/article5/section1), [Ballotpedia](https://ballotpedia.org/Virginia_Governor) |
| Mississippi, Nevada | lifetime two-term limits (Art. 5 §116; Art. 5 §3, 1970 amendment) | [Ballotpedia](https://ballotpedia.org/Mississippi_Governor), [Nevada Question 3 (1970)](https://ballotpedia.org/Nevada_Question_3,_Governor_Term_Limits_Amendment_(1970)) |
| Oklahoma | Settled 2026-12-28 from the text of Art. VI §4: eight years, which "need not be consecutive", so a lifetime limit ([term-limits.md](term-limits.md)). Wikipedia and the Oklahoma Historical Society describe two consecutive terms | [Justia §VI-4](https://law.justia.com/constitution/oklahoma/VI-4.html), [OHS](https://www.okhistory.org/publications/enc/entry?entry=TE028) |
| Indiana, Oregon | eight years in any twelve, constitution text read (see above) | |
| Montana, Wyoming | eight in sixteen: Montana by constitutional initiative, Wyoming by statute; both texts read in round 3 below | |

### Verification round 3 (2027-01-01, each text opened and read unless marked)
| Rule | Text | Source |
|---|---|---|
| President | "No person shall be elected to the office of the President more than twice" (Twenty-Second Amendment, section 1) | [National Archives](https://www.archives.gov/founding-docs/amendments-11-27) |
| Nebraska | Art. IV-1: the governor "shall be ineligible to the office of Governor for four years next after the expiration of two consecutive terms" | [Nebraska Legislature](https://nebraskalegislature.gov/laws/articles.php?article=IV-1) |
| Kentucky | Section 71: "ineligible for the succeeding four years after the expiration of any second consecutive term" | [Kentucky Legislature](https://apps.legislature.ky.gov/law/constitution/Constitution/ViewConstitution?rsn=79) |
| Montana | Art. IV, sec. 8: off the ballot if, "at the end of the current term of that office", the candidate will have served "8 or more years in any 16-year period as governor" | [Montana Legislature](https://archive.legmt.gov/bills/mca/title_0000/article_0040/part_0010/section_0080/0000-0040-0010-0080.html) |
| Wyoming | W.S. 22-5-103(a)(i): off the ballot if the person "by the end of the current term of office will have served, or but for resignation, would have served eight (8) or more years in any sixteen (16) year period in the office for which the candidate is seeking nomination or election"; time before January 1, 1993 is left out, and it "shall apply to the office of governor" | [Wyoming Legislature, Title 22](https://wyoleg.gov/statutes/compress/title22.pdf), opened 2027-01-01 |
| Indiana, Oregon, Tennessee | not opened again; see the rows above | |

The wait runs from the end of the old term to the start of the new one, so it is measured to the next race for governor (`govGapYr`). Until 2027-01-01 the shipped game counted quarters since election night instead: through the whole filing season four years later it still said "one more year", so a former governor of IN, OR, KY, TN or NE lost the first race the law opens to them, and one of MT or WY the first after two terms out.

Simplifications, on purpose: (1) the wait is counted from the year a governor left. Resigning during the second term does not shorten it: races are four years apart, so the first open race is the same as after a full term, which is what Wyoming's "but for resignation" asks (tested for every quarter of that term). The one exception is resigning in the last quarter of the race year, after winning the second term and before it begins: the game then opens the race four years sooner. Wyoming, like Montana, is read as two terms out. (2) Montana is read as two terms out, as Ballotpedia describes it; a strict count of "any 16-year period" could be longer. (3) The amendment's second clause (more than two years of another President's term counts toward the limit) is not tracked by length of service. Tests: `tests/term-rules-live-0101.test.js`; `tools/qa/planted-faults.js` proves they notice.

A governor of IN, OR, KY, TN or NE who leaves after two terms in a row sits out one term and may file for the race four years later; one of MT or WY sits out two terms and waits eight years. Both are real waits in the game (`govGapYr`; corrected 2027-01-01, round 3 above). States still classed "two consecutive terms" from the Ballotpedia table without a constitution read: AK, AZ, CO, FL, GA, HI, KS, LA, ME, MD, NJ, NM, NC, OH, PA, RI, SC, SD, WV, and the other consecutive-limit states. Next step for a session with access to the state constitutions: read each clause and record it here.

## Minimum ages by state (opened 2026-12-28)
Until this date the game used 21 for every state house and 25 for every state senate. That was wrong for the house in 22 states and for the senate in 31, and for governor in Louisiana, Massachusetts and Washington.

Source: the current text of each state constitution at `https://50constitutions.org/<state>/constitution` (University of Wisconsin Law School), for example [Kentucky](https://50constitutions.org/ky/constitution) s. 32. Where a constitution asks only for a qualified voter, the age is 18. Statutes and guides used in addition: Idaho legislators 21 ([I.C. 34-614](https://legislature.idaho.gov/statutesrules/idstat/title34/t34ch6/sect34-614/)); Nevada legislators 21 ([NRS 218A.200](https://www.leg.state.nv.us/nrs/nrs-218a.html)); Kansas governor 25 ([K.S.A. 25-101a](https://ksrevisor.gov/statutes/chapters/ch25/025_001_0001a.html)); Massachusetts 18 for every state office ([Secretary of the Commonwealth, 2022 Candidate's Guide](https://www.sec.state.ma.us/divisions/elections/download/getting-on-the-ballot/Candidates-Guide-22.pdf), p. 8).

| State house / senate | States |
|---|---|
| 21 / 25 | AL, AK, AR, GA, IN, IA, ME, MD, MS, NM, NC, OK, PA, SC, WY |
| 18 / 18 | CA, CT, HI, KS, LA, MA, MT, NY, ND, OH, RI, VT, WA, WI |
| 21 / 21 | FL, ID, IL, MI, MN, NE, NV, OR, SD, VA |
| 25 / 25 | AZ, CO, UT |
| other | DE 24 / 27, KY 24 / 30, MO 24 / 30, NH 18 / 30, NJ 21 / 30, TN 21 / 30, TX 21 / 26, WV 18 / 25 |

Governor: 30, except 31 in OK; 25 in AZ, IL, KS, LA, MN, MT, NV; 21 in SD; 18 in CA, MA, OH, RI, WA, WI, and in VT, which sets no age.

Conflicts: Wikipedia's table differs for the Hawaii, Louisiana, Idaho, Massachusetts and West Virginia legislatures. The constitution, statute or official guide was followed each time.

Congress (opened 2026-12-29): the House and the Senate treat the age as a qualification to hold the office, not to run for it. It counts when the member-elect takes the oath; both chambers have let one wait until old enough (John Y. Brown of Kentucky, elected to the House in 1859). Congressional Research Service, R41946, https://www.everycrsreport.com/files/20140710_R41946_f7ae9b6ee25768ba99a43936772496bce1440878.html . The game counts the player's age in the January after the election (`ageAt` in `campaign.js`; `tests/congress-age.test.js`). Invented candidates still need the age when they enter the race, so that nobody else's career changes.

Simplifications: for state offices and the presidency the age is checked when the player files, although some states count it on election day or when the term begins. Residency is always met, because the player has lived in the home state for life and in the district (state by state: [residency.md](residency.md)). A person already in the seat keeps it, so an older career is never put out of office by the correction. In a career begun before the correction the player also keeps the earlier 21 (house) and 25 (senate) wherever the law asks for more, so nobody is barred from a race that was open to them the day before (`plMin` in `campaign.js`). The office card states the real law and says so. Checked again on 2026-12-28 against The Book of the States 2023, table 3.5 (https://bookofthestates.org/tables/2023-3-5): it differs for the Minnesota House, the South Carolina Senate and the North Carolina House, and the constitutions were followed. North Carolina asks 21 of everyone elected by the people (article VI, section 6, https://50constitutions.org/nc/constitution).
