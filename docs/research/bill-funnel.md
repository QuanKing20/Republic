# Where a state legislator's own bills die (funnel study, 2026-12-28)

Tool: `node tools/qa/lab/bill-funnel.js [strategy] [quarters]`, with `MODE=starter` (files the first "Where to start" bill and works it with `negotiate`) or `MODE=starterwait` (files it and only advances quarters). Ten careers (OH D/R, TX R/D, CA D/R, PA D/R, GA R, NY D), 32 quarters, state legislature, preview build.

## Results (own bills only)
| Player | Filed | Heard | Signed | Main deaths |
|---|---|---|---|---|
| Strategist bot (reads chamber, files up to 2 live) | 56 | 86% | 54% | 6 session ended before a hearing, others 1 each |
| Starter bill + negotiate | 10 | 100% | 90% | 1 sponsor left office |
| Starter bill, then wait | 10 | 100% | 30% | 7 sponsor left office |

Friendly vs hostile chambers: strategist 63% vs 49% signed; the starter bill with negotiation 100% vs 83%.
No single step kills nearly everything. The wait-only deaths are "sponsor left office": that bot never campaigns, so it loses its seat. That is a harness artifact, not a legislative wall.
Metric note: "passed first/second chamber" undercounts for bills that became law (pass flags are cleared), so use heard and signed.

## Real rates
Opened 2026-12-28: Montana Legislative Services, bills introduced vs enacted by session, https://www.legmt.gov/?p=2102 : 2025 950 of 1,759 (54%); 2023 885 of 1,698 (52%); 2021 725/1,313 (55%); 2019 597/1,309 (46%); 2017 544/1,188 (46%). Montana counts committee-requested bills, so it is a high example. Not opened (search snippet only, not used by the game): FiscalNote's 2026 recap gives a spread from about 70% (Colorado) to 1.1% (Minnesota).
Simplification: the game's rates for a carefully worked bill (about 50-60%) sit inside the real spread; a first-term member's average real rate is lower, which DQuann accepted for small first bills in friendly states.

## More real rates (opened 2026-12-28)
- New York 2023-24: 13,375 bills introduced, 1,701 passed both houses (12.7%), 1,453 signed (10.9%). Reinvent Albany analysis of Legislative Research Service data: http://reinventalbany.org/2025/01/one-in-nine-bills-introduced-by-nys-legislature-becomes-law/
- Congress, 117th: 17,817 introduced, 1,234 enacted (7%). AFSA: https://afsaonline.org/2023/11/29/being-a-bill-on-the-hill-is-tough/ . The 118th (about 16,500 introduced, 274 enacted, ~1%) is from a search snippet quoting GovTrack, not opened and not used by the game.
- Deliberate choice: a worked bill in the game is signed 50-90% of the time, far above New York (11%) and Congress (1-7%) and near Montana (46-55%). Kept generous for play (DQuann approved easier early wins); bills are not made harder.
