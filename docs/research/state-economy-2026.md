# State economy baseline (data pass, Dec 2026)
- Opening unemployment per state: BLS Local Area Unemployment Statistics state ranking, November 2026, preliminary (https://www.bls.gov/web/laus/laumstrk.htm, read for SD 2.0, ND 2.3, CA 5.0, OH 3.4, TX 4.3; the other states were read from the same release earlier in this audit). The game's national rate stays at its own start value.
- Minimum wage: US Department of Labor state table, updated Nov 5, 2026 (https://www.dol.gov/agencies/whd/minimum-wage/state; read for AK, WA, OH, FL, MO, MI, WV, MT). Some states change on Jan 1, 2027 (for example Michigan to 15.00); the game starts in the 2026 state of the law.
- Both replace random draws in `mk()` (`ECOSTART` in economy.js). The random draws still run in the same order, so other seeds keep their other random values.
- Still random: wages, poverty, housing, tax rates (audit rows E2-E5). Income, sales and corporate tax levels need a source read before they are entered.

## State tax rates (added)
- Individual income tax (top marginal or flat rate, 2026): Tax Foundation, https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/ (read in full; no tax: AK FL NV NH SD TN TX WY; Washington taxes only capital gains).
- State sales tax (2026): https://taxfoundation.org/data/all/state/2026-sales-tax-rates/ (read; none: AK DE MT NH OR).
- Top corporate income tax (2026): https://taxfoundation.org/data/all/state/state-corporate-income-tax-rates-brackets/ (read; gross receipts instead: NV OH TX WA; none: SD WY).
- Property tax rates are still the generic 1.1 (not sourced yet). Balance check: 50 states, 20 idle years: reserves 0 to 75% of revenue, no arrears, unemployment 3.3 to 6.8 (preview: reserves 0 to 61%, unemployment 5.2 to 7.4).

## National start and long-run drift (CBO, February 2026)
- CBO Budget and Economic Outlook 2026 to 2036 (via CRFB summary https://www.crfb.org/blogs/cbo-releases-february-2026-budget-and-economic-outlook and a web summary; cbo.gov itself returned 403): deficit 5.8% of GDP in 2026 rising to 6.7% in 2036; debt held by the public 101% of GDP in 2026 rising to 120% in 2036; net interest 3.2% of GDP in 2025 rising to 4.6% in 2036.
- The game now opens at deficit 5.8% (unchanged) and debt 101% (was 97%).
- Idle drift measured (8 seeds, 10 years, nobody changes policy): average deficit 7.3% of GDP (6.2 to 9.7 by seed), debt 131% of GDP at year 10 (119 to 148) against CBO's 120%. The game has recessions and rate cycles that CBO's baseline leaves out, so some overshoot is expected; a single recession year reaches 9 to 10.5%. Seeds 2 and 5 (deficit averages 9.7% and 8.3%) are the high end. Not yet tuned; recorded as an open item in docs/COMPLETION.md terms: reduce the structural overshoot (about 1 point of GDP a year above the CBO path) without removing recessions.

## Settled opening economy (applied)
- `settleStart()` (economy.js) steps a copy of every state for 16 quarters with no policy and neutral national inputs and stores, per quarter, the gap between the state's real unemployment rate (BLS, Nov 2026) and the model's own moving target (`s.ucs`), so a state stays on its real rate while nothing changes. The random stream is untouched. Minimum wages are the Department of Labor's 2026 table.
- The earlier regression in 'Your laws in practice' was not a settling transient: Florida (real $15 wage) passed a "Wage Uniformity Act" through its NPC legislature that cut the wage to the $7.25 floor within six quarters. That bill is now only filed for wages within $2.50 of the floor (a deliberate simplification: states do not repeal higher minimum wages; Florida's is constitutional).
