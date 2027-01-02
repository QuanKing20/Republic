# What laws do: evidence behind the size and direction of each effect

All pages opened on 2026-12-29 unless marked "search only" (only a search summary was seen).

## Minimum wage (`econ.js`: MWJOB, MWLOSS, MWGAIN; `tests/law-effects-minwage.test.js`)
- Poverty falls when the floor rises: elasticity of the poverty rate -0.22 to -0.46. Dube 2019 (abstract), https://econpapers.repec.org/RePEc:aea:aejapp:v:11:y:2019:i:4:p:268-304
- The number of low-wage jobs is about unchanged over five years after 138 state raises. Cengiz and others 2019 (abstract), https://econpapers.repec.org/RePEc:oup:qjecon:v:134:y:2019:i:3:p:1405-1454.
- A $15 federal floor by 2025: 1.4 million fewer jobs, 900,000 fewer people in poverty (Congressional Budget Office, quoted by FactCheck because cbo.gov refused us), https://www.factcheck.org/?p=197368
- In the game: ordinary raises cost few jobs and lift the two lowest fifths; the cost per dollar grows once the floor nears typical pay.
- 2026-12-31: the floor a career opens on is no longer counted as a new cost (`tests/opening-economy-1231.test.js`). The jobs a state opens with were already hired at that wage. Counting it again took 2 to 6% of hospitality jobs from the nation in the first year of every career. This is a fault in the game's own arithmetic, so no outside figure was needed.

## State taxes, payments and public jobs (SPMPC, SQZ, SQADJ, PUBADJ; `tests/law-effects-budget.test.js`)
- No stable link between state tax levels and growth across states. Gale, Krupkin and Rueben 2015, https://www.brookings.edu/wp-content/uploads/2016/07/relationshiptaxesgrowthstatelevel_gale_revised.pdf
- State spending supports jobs while it is new: about $50,000 a job (range $25,000 to $125,000). Chodorow-Reich, summarized at https://equitablegrowth.org/what-have-we-learned-about-geographic-cross-sectional-fiscal-multipliers/
- Money given to lower incomes is spent sooner than money given to high incomes (Congressional Budget Office multipliers, search only).
- In the game: a tax or payment moves local demand against the level households are used to, and the push fades. The unemployment effect of public spending fades by half in about 3.5 years.

## General rules on business (REGJOB, REGHARM)
- Rising federal regulation cannot explain the fall in business dynamism. Goldschlag and Tabarrok 2018 (abstract), https://econpapers.repec.org/RePEc:oup:ecpoli:v:33:y:2018:i:93:p:5-44.
- Randomly chosen safety inspections cut injuries 9.4% and injury cost 26%, with no detectable job loss. Levine, Toffel and Johnson 2012 (search only: abstract and press material).
- Work injuries cost $181.4 billion in 2024. National Safety Council, https://injuryfacts.nsc.org/work/costs/work-injury-costs/ (search only).
- An advocacy group finds larger job effects (Pacific Legal Foundation 2026, search only), so the game keeps a small job gain from lighter rules rather than none.
- In the game: a change of rules moves jobs a quarter as much as before, and lighter rules cost working families a little, most at the bottom. The strength of that cost is our judgment inside the injury figures above.

## Renewable and clean power standards (`energy.js`: RECP, RPSAHEAD)
- States have generally met their interim targets; compliance costs average roughly 4% of retail bills, 11 to 12% at the highest. Berkeley Lab, 2024 Status Update, https://eta-publications.lbl.gov/sites/default/files/lbnl_rps_ces_status_report_2024_edition.pdf
- Fixed: the credit that steers builders was counted as outside money, so a mandate lowered bills, and utilities did not build for the target. They now build three years ahead and buy credits for the rest.

## Crime, courts and prisons (`justice.js`: JPOE, JUN, JDM, JPOSS, JPRE; `tests/law-effects-crime-homes.test.js`)
- Police: a tenth more officers cuts violent crime 3.4% and property crime 1.7%. Chalfin and McCrary, working paper of 2015, https://eml.berkeley.edu/~jmccrary/chalfin_mccrary2015.pdf . The game had cut property crime 5%.
- Unemployment: each point adds 1.6 to 2.4% to property crime (up to 5% in other estimates) and at most about 0.5% to violent crime. Raphael and Winter-Ebmer 2001, https://typeset.io/pdf/identifying-the-effect-of-unemployment-on-crime-4hgr1ycymu.pdf . The game had about ten times that: any law that cost jobs looked like a crime wave.
- Certainty of being caught deters; longer sentences do little. National Institute of Justice, https://nij.ojp.gov/topics/articles/five-things-about-deterrence
- 1,098,000 people in state prisons and 562,000 in local jails, 457,000 of them not convicted; 37,000 of 137,000 drug prisoners in state prisons are held for possession. Prison Policy Initiative, March 2025, https://www.prisonpolicy.org/reports/pie2025.html . So faster courts shorten the wait of about a quarter of the people locked up. Before, more money for courts did nothing at all, and a cut emptied the prisons by 43%.
- Re-arrested within three years: 62% (Bureau of Justice Statistics 2021, search only), https://bjs.ojp.gov/library/publications/recidivism-prisoners-released-34-states-2012-5-year-follow-period-2012-2017 . The game had 55%.
- Prison education: 13 points fewer return (RAND 2013, https://www.rand.org/pubs/research_briefs/RB9728.html ); a later review finds a smaller effect. Both search only. Doubling the budget pays for about one place for every prisoner.
- Marijuana possession: about 22% of drug arrests in 2024 (FBI figures reported by NORML, search only), https://norml.org/blog/2025/10/15/fbi-marijuana-possession-arrests-comprised-over-20-of-all-drug-related-arrests-in-2024/ . The game had 45%.
- Oregon's decriminalization: no lasting change in violent or property crime (Portland State University 2025, search only; a South Carolina and Nebraska working paper disagrees).

Simplifications, on purpose: courts that fall behind hear violent, then property, then drug cases. Cases that are not heard wait in a backlog; delay lowers convictions only in the kinds of case that wait (by up to 35%, a game choice). A fifth less money leaves about two years of cases waiting after ten years, with little change in the number locked up. From 21:00 to 22:20 UTC on 2026-12-29 a stray comment had switched the backlog off; the test "cases the courts cannot hear wait" guards it. Possession is set at 45% of drug prisoners, between the state prison figure and the higher share we expect in jails. The size of the certainty effect, the effect of poverty on crime (a tenth more poverty, about 5 to 6% more violent crime) and the effect of prevention money are our judgment; we found no single accepted figure.

## Homes and rents (`econ.js`: HCROWD, RCVAL, rentGap; same test)
- Three subsidized homes displace two private ones; the published version says each adds a third to a half of a home. Sinai and Waldfogel, https://econpapers.repec.org/RePEc:nbr:nberwo:8709 . The game uses 40%. Before, homes the state built never reached the market and employed nobody.
- Rent control in San Francisco: tenants stayed, landlords cut rental supply 15%, and rents across the city rose 5.1%. Diamond, McQuade and Qian, https://econpapers.repec.org/RePEc:nbr:nberwo:24181
- St. Paul's 3% cap: property values fell 6 to 7%, rental property up to 13% (Ahern and Giacoletti); apartment permits fell about 80% (search only). The city later exempted new buildings.
- Easing density rules: 0.8% more homes within three to nine years. Stacy and others 2023, https://econpapers.repec.org/RePEc:sae:urbstu:v:60:y:2023:i:14:p:2919-2940

Simplifications, on purpose: a cap covers every rental in the state, so there is no uncovered market whose rents rise; the harm shows as less building and fewer empty homes. A cap only binds when rents would have risen faster. Repeal returns 70% of the held-back rent at once, a game choice. Careers saved under the older rule, which capped home prices, release what they had held back when the cap is repealed.

## Which party a law suits (`lean` in policy.js, justice.js and energy.js; `tests/law-party-side.test.js`)
In `lean`, plus means left and minus means right; the beliefs table (`pvOf`) uses the opposite sign. Crime, energy, immigration, defense and tariff laws had been written with the beliefs sign, so Republicans were pulled toward carbon taxes and shorter sentences and Democrats toward more police and longer ones. Corrected 2026-12-29 against the party splits in the table below (police, tariffs, immigration, defense, marijuana). Laws that win votes from both sides (police, rehabilitation, treatment) sit closer to the center. That distance is our judgment.

## What voters think of a law (`beliefs.js`: VPOLL; `tests/law-voters.test.js`)
Percent [Democrats for, against; Republicans for, against].
| Change | Figures | Source |
|---|---|---|
| Higher minimum wage ($15) | 87, 13; 28, 72 | Pew, April 2021, https://www.pewresearch.org/short-reads/2021/04/22/most-americans-support-a-15-federal-minimum-wage/ |
| More for schools | 72 overall | Pew, April 2019, https://www.pewresearch.org/politics/2019/04/11/little-public-support-for-reductions-in-federal-spending/ |
| More for roads; health care | 64/57; 73/27 | same |
| More for defense | 26, 31; 56, 10 | same |
| More for the poor | about 6 in 10 overall | AP-NORC, January 2025, https://www.pbs.org/newshour/politics/where-u-s-adults-think-the-government-is-spending-too-much-and-too-little-according-to-ap-norc-poll |
| Higher tax on corporations; on income over $400,000 | 81/43; 74/43 | Pew, March 2025, https://www.pewresearch.org/short-reads/2025/03/19/most-americans-continue-to-favor-raising-taxes-on-corporations-higher-income-households/ |
| Broad taxes | "too high": 49 and 60; "too low": 3 overall | Gallup, March 2026, https://news.gallup.com/poll/707951/americans-tax-views-remain-negative.aspx |
| Rules on business | too much: 20 and 68; too little: 40 (D), 23 overall | Gallup, 2017, https://news.gallup.com/poll/220400/americans-views-government-regulations-remain-steady.aspx |
| More for police | 34, 25; 61, 5 | Pew, October 2021, https://www.pewresearch.org/short-reads/2021/10/26/growing-share-of-americans-say-they-want-more-spending-on-police-in-their-area/ |
| Caps on rents | 86; 79 | Ipsos for Redfin, September 2024, https://www.redfin.com/news/?p=78738 |
| Higher tariffs | 7, 93; 71, 28 | Pew, January 2026, https://www.pewresearch.org/politics/2026/02/04/americans-largely-disapprove-of-trumps-tariff-increases/ |
| Immigration level | Republicans: 10 up, 48 down; all: 26 up, 30 down; Democrats 16 down (search only) | Gallup, July 2025, https://www.adn.com/nation-world/2025/07/11/us-views-of-immigration-have-changed-since-trump-took-office-according-to-gallup-polling/ |
| Carbon tax on companies; zero-carbon plants by 2040 | 70; 61 overall | Pew, June 2023, https://www.pewresearch.org/science/2023/06/28/majorities-of-americans-prioritize-renewable-energy-back-steps-to-address-climate-change/ |
| Legal marijuana | 85; 40 | Gallup 2025, https://norml.org/news/2025/11/13/gallup-nearly-two-thirds-of-adults-favor-legalizing-marijuana-but-support-dips-among-republicans/ |
| Ending mandatory drug terms; treatment first | 63, 32; 67, 26 overall | Pew 2014, https://cbsnews.com/news/in-drug-war-americans-support-treatment-not-prosecution |

Simplifications, on purpose:
- Where a poll gives no party split, both parties get the overall figure. Where it gives only "for", the rest count as against.
- Pew says no more than about a quarter would cut any program, so 25 stands for "against" more spending. The poll's real figures are lower for popular programs.
- Two figures are our estimates to fit the published totals: Democrats who want more immigration (41) and Republicans who want more business rules (6).
- The game's $200,000 and up counts as "high income" (the poll asked about $400,000). Approval of legal marijuana stands in for ending arrests, and the question about corporate carbon taxes for the power-plant carbon price.
- A law no poll covers, such as state-built homes, leaves voters neutral; the player still gets a little credit for getting something done. Since 2027-01-02 that credit (up to 2 points) follows the size of the law, as the reaction always did: $30 a person or more counts in full, a law that is not about money counts in full, and nothing counts for less than 15%. A promise kept in the platform is sized the same way.
- Voters are the district for a member, the state for a governor and the nation for a President, split by party lean. Independents are not separate.
- How many approval points a reaction is worth (from -2 to +5) is a game choice, set so an ordinary popular law gives about what every law gave before (+3).

## Teacher pay (`parser.js`: TEACHPER, TEACHPAY, TEACHSH; `tests/law-wording.test.js`)
3,231,992 public school teachers and an average salary of $74,495 in 2024-25; states provide 48.0% of school money in 2025-26. National Education Association, August 2026, https://www.nea.org/sites/default/files/2026-08/2026-rankings-and-estimates-report-august-update.pdf . Every state uses the national ratio, pay and share.
