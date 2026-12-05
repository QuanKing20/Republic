# Candidacy and running for office (M16)

Status: constitutional age and residency rules read from the Constitution; state filing and resign-to-run details are search-result level and marked **to verify**.

## Findings
- **Constitutional qualifications.** U.S. House: 25 years old, citizen for seven years, inhabitant of the state (Art. I, §2). U.S. Senate: 30, citizen for nine years, inhabitant (Art. I, §3). President: natural-born citizen, 35, resident for 14 years (Art. II, §1); no more than two elected terms (22nd Amendment). Source: https://constitution.congress.gov
- **State offices.** Qualifications come from each state constitution (commonly 18-30 for legislators, 30 for governor in many states). The game uses 21 (state House), 25 (state Senate), 30 (governor) as a documented simplification. Governors' term limits vary by state: [Ballotpedia](https://ballotpedia.org/States_with_gubernatorial_term_limits) (read 2026-12-04) lists thirteen states with no limit (CT, ID, IL, IA, MA, MN, NH, NY, TX, UT, VT, WA, WI); in most others the limit is two consecutive terms, and nine have a lifetime limit. The game applies two consecutive terms in every other state to the player and to every NPC governor alike (`govCap` in `campaign.js`); lifetime limits are a documented simplification (a term-limited governor can return after sitting out). The game uses two consecutive terms.
- **Achievements are not qualifications.** No law requires prior office, laws passed or party standing for any of these offices. The game therefore treats law (age, residency, term limits) as the only barrier and reports inexperience as lower viability (the vote model's Experience term, name recognition, money, endorsements).
- **Resign-to-run.** Ballotpedia lists five states with resign-to-run laws (Arizona, Florida, Georgia, Hawaii, Texas); details differ and depend on the term remaining. https://ballotpedia.org/Resign-to-run_law (search summary; page not fetched). **Simplification:** the game applies one rule: you cannot appear on the ballot for two offices; if your own seat is up while you run for another office, a successor holds it.
- **Filing and primaries.** Filing deadlines and primary dates are set by each state and change by year (Ballotpedia and secretary of state candidate guides). **Simplification:** filing closes at the end of the first quarter (March) of the election year, primaries fall in the second quarter, debates in the third, and the general election is the Tuesday after the first Monday in November (federal law, 2 U.S.C. §7 and 3 U.S.C. §1).

## Verification status
Constitutional qualifications: verified from the Constitution text. State filing rules, resign-to-run specifics: **to verify** per state.

## Governors' term limits (2026-12-05)
Source: Ballotpedia, [States with gubernatorial term limits](https://ballotpedia.org/States_with_gubernatorial_term_limits) (37 states limit governors; nine of them by lifetime limit), cross-read with World Population Review's lifetime list and the NGA roster. The sitting-governor constitutional clauses were not read one by one: *to verify* per state.
| Rule | States |
|---|---|
| No limit (13) | CT, IA, ID, IL, MA, MN, NH, NY, TX, UT, VT, WA, WI |
| Two terms in a lifetime (9) | AR, CA, DE, MI, MO, MS, ND, NV, OK |
| May not succeed themself (one consecutive term; may run again after a gap) | VA |
| Two consecutive terms, then a gap | every other state |
Verified 2026-12-05: **Indiana** Constitution Art. 5 §1 ([Justia](https://law.justia.com/constitution/indiana/art5.html)) and **Oregon** Constitution Art. 5 §1 ([Ballotpedia](https://ballotpedia.org/Article_V,_Oregon_Constitution)) say no person is eligible for more than eight years in any twelve (two terms, then one term out); **Montana** Const. Art. 4 §8 (initiative CI-64, 1992; [Ballotpedia](https://ballotpedia.org/Montana_Term_Limits,_CI-64_(1992))) and **Wyoming** statute (kept for the governor after *Cathcart v. Meyer*, 2004, struck the legislative limits; [Wikipedia](https://en.wikipedia.org/wiki/Term_limits_in_Wyoming)) allow eight in sixteen (two terms, then two out). Montana's verbatim governor clause and Wyoming's statute number were not read: *to verify*. Kentucky: out for the next term (Ballotpedia). The game models these as `GVGAP` (years out after a second consecutive term: IN/OR/KY 4, MT/WY 8) with `m.gz` (set when a governor leaves office; `gzMark`), for the player (`eligP`) and every NPC (`eligible`) alike. Other simplification: the exact partial-term arithmetic of "eight in twelve" is not tracked (a governor who served one term has no gap).

### Verification round 2 (2026-12-05, web search; Ballotpedia itself could not be fetched from this environment, so each line is search-result level)
| State | Finding | Source |
|---|---|---|
| Kentucky | 1992 amendment, Constitution §71: two consecutive terms, then ineligible for four years | [Kentucky LRC research report](https://apps.legislature.ky.gov/lrc/publications/ResearchReports/RR137.pdf), [Ballotpedia](https://ballotpedia.org/Kentucky_Governor) |
| Tennessee | Art. III §4: no more than two consecutive terms, partial terms included; one term out | [Justia](https://law.justia.com/constitution/tennessee/article-iii/section-4/) |
| Nebraska | ineligible for four years after two consecutive terms | [Ballotpedia](https://ballotpedia.org/States_with_gubernatorial_term_limits) (quoted clause) |
| Alabama | Amendment 282: may succeed himself, but "no person shall be eligible to succeed himself for more than one additional term" = two consecutive terms | [Ballotpedia](https://ballotpedia.org/States_with_gubernatorial_term_limits) |
| Virginia | Art. V §1: a governor may not succeed himself; may serve again after a break | [Virginia LIS](https://law.lis.virginia.gov/constitution/article5/section1), [Ballotpedia](https://ballotpedia.org/Virginia_Governor) |
| Mississippi, Nevada | lifetime two-term limits (Art. 5 §116; Art. 5 §3, 1970 amendment) | [Ballotpedia](https://ballotpedia.org/Mississippi_Governor), [Nevada Question 3 (1970)](https://ballotpedia.org/Nevada_Question_3,_Governor_Term_Limits_Amendment_(1970)) |
| Oklahoma | **Sources conflict.** Ballotpedia lists a lifetime limit (eight years); Wikipedia and the Oklahoma Historical Society describe two consecutive terms after the 1966 amendment (State Question 436). The game follows Ballotpedia (lifetime); official Art. VI §4 text still *to verify* | [Justia §VI-4](https://law.justia.com/constitution/oklahoma/VI-4.html), [OHS](https://www.okhistory.org/publications/enc/entry?entry=TE028) |
| Indiana, Oregon | eight years in any twelve, constitution text read (see above) | |
| Montana, Wyoming | eight in sixteen: Montana by constitutional initiative, Wyoming by statute; verbatim text not read | |

A one-term gap (IN, OR, KY, TN, NE) is satisfied automatically in the game because the next election is four years after a governor leaves; only Montana and Wyoming (two terms out) change eligibility. States still classed "two consecutive terms" from the Ballotpedia table without a constitution read: AK, AZ, CO, FL, GA, HI, KS, LA, ME, MD, NJ, NM, NC, OH, PA, RI, SC, SD, WV, and the other consecutive-limit states. Next step for a session with access to the state constitutions: read each clause and record it here.
