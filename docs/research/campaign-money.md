# Campaign money at real scale (stage 1)
Display layer: the game keeps its internal money units (win odds, difficulty and saves are unchanged); `mny(x)` shows campaign money at the real scale of the office being run for (`mfac(k)` in contest.js). Campaign cash is counted in the scale of the office you are running for; moving up opens, in effect, a new committee.

| Office | Real winning-campaign anchor | Source / status |
|---|---|---|
| U.S. House | $2.79 million (2022 average winner) | Wikipedia, "Campaign finance in the United States" (read) |
| U.S. Senate | $26.53 million average winner; about $3.96 per resident of the average state (6.7M) | same page; the year of the Senate figure was not stated there. FEC candidate totals 2024 (api.open.fec.gov, read): Cruz $105M, Brown $104M, Tester $98M, Allred $95M; top-70 median $13.0M |
| President | $1.074 billion (Biden 2020 campaign disbursements, the winning campaign; Trump 2016, the other recent winner, $343M; Harris 2024 lost at $1.176B) | FEC API candidate totals, `candidates/totals` (read 2026-12-25) |
| Governor | $4 per resident | ESTIMATE: same per-resident rate as the Senate. Two competitive races sit far higher: Wisconsin 2022 $164M ($28/resident), Maine 2022 $28.5M ($20/resident) (news reports via search) |
| State senate / state house | $1.4 and $1.7 per resident of the district | ESTIMATE from state examples: Michigan incumbents $173k (House) and $337k (Senate) (Ballotpedia via search), Wyoming $12.8k and $17.7k (2022), Nebraska over $100k in most 2022 races |

Game baselines (winner's ad spending in game thousands of dollars, NPC races, Ohio, 14 contests each): state house 37, state senate 92, U.S. House 63, Senate 180, governor 193; the presidential baseline (about 560) is a design estimate of the 4-round AI budget (FS 14 times 10 per round). Factors: U.S. House about 44, Senate about 260, governor about 245, president about 2,100, state house and senate depend on the district size (about 5 to 6 in Ohio).

Not yet done (stage 2): office budgets and salaries (House allowance about $1.93M a year from the CRS note in legislator-office-allowances.md), filing fees (real dollars today), a message when cash changes scale on moving up, money shown in the news and crew text, FollowTheMoney figures for governors and legislatures.

Office funds, salaries and staff budget (`omny`, factor 3.8): the game's quarterly office funds are the part a member directs beyond the standing staff, so they are scaled to a staffer's pay (one staffer-quarter = $19k, ESTIMATE from an assumed $75k yearly staff salary; a source for congressional staff pay is still to verify). The real House allowance (about $1.93M a year, CRS R40962) is in `legislator-office-allowances.md`.

Moving up: same-level moves (federal to federal, state to state) carry the same real dollars; cross-level moves close the old committee and open a new one on launch pledges (documented simplification that keeps difficulty unchanged).
