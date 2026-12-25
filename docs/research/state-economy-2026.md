# State economy baseline (data pass, Dec 2026)
- Opening unemployment per state: BLS Local Area Unemployment Statistics state ranking, November 2026, preliminary (https://www.bls.gov/web/laus/laumstrk.htm, read for SD 2.0, ND 2.3, CA 5.0, OH 3.4, TX 4.3; the other states were read from the same release earlier in this audit). The game's national rate stays at its own start value.
- Minimum wage: US Department of Labor state table, updated Nov 5, 2026 (https://www.dol.gov/agencies/whd/minimum-wage/state; read for AK, WA, OH, FL, MO, MI, WV, MT). Some states change on Jan 1, 2027 (for example Michigan to 15.00); the game starts in the 2026 state of the law.
- Both replace random draws in `mk()` (`ECOSTART` in economy.js). The random draws still run in the same order, so other seeds keep their other random values.
- Still random: wages, poverty, housing, tax rates (audit rows E2-E5). Income, sales and corporate tax levels need a source read before they are entered.
