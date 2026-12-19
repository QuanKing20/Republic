# Economy audit: orders of magnitude in an idle (current-law) world

Tool: `node tools/sim-economy-audit.js [seeds=4]` advances idle worlds with `tick()` and prints federal, national and state aggregates at quarters 0, 8, 20, 40, 80, 160 and 320 beside real figures. Mean of four seeds (OH D, TX R, CA D, NE R):

| Measure | q0 | q20 | q40 | q80 | q160 | q320 | Real benchmark |
|---|---|---|---|---|---|---|---|
| Federal revenue % GDP | 16.2 | 18.1 | 19.1 | 23.1 | 23.5 | 23.5 | 17.3 (1974-2023 average), peak 20.0 (2000) |
| Federal outlays % GDP | 22.0 | 24.3 | 25.6 | 26.6 | 26.8 | 29.0 | 21.1 average, 23.1 (2024) |
| Deficit % GDP | 5.8 | 6.1 | 6.5 | 3.5 | 3.3 | 5.5 | 3.8 average, 6.4 (2024) |
| Net interest % GDP | 2.9 | 4.5 | 5.4 | 5.8 | 4.6 | 5.6 | 3.1 (2024) |
| Debt held by public % GDP | 97 | 115 | 126 | 137 | 118 | 120 | 98 (2024), CBO 156 by 2055 |
| Unemployment % | 4.0 | 5.1 | 4.9 | 5.1 | 4.7 | 5.3 | 5.7 (1948-2024) |
| Inflation % | 2.5 | 1.8 | 2.8 | 1.4 | 2.1 | 2.1 | 3.5 (1948-2024), 2.5 (1990-2024) |
| Policy rate % | 3.8 | 3.6 | 4.0 | 2.1 | 3.1 | 3.8 | 4.6 (1954-2024), 3.0 (2000-2024) |
| Real growth %/yr | 2.0 | 0.7 | 1.1 | 1.5 | 2.5 | 1.4 | 3.1 (1948-2024), 2.1 (2008-2024) |

## Sources
- CBO, The Budget and Economic Outlook and The Long-Term Budget Outlook (revenue, outlays, deficit, interest, debt): https://www.cbo.gov/topics/budget
- CBO Historical Budget Data (1974-2023 averages): https://www.cbo.gov/data/budget-economic-data
- BLS (unemployment, CPI, productivity): https://www.bls.gov/
- BEA national accounts (real GDP growth): https://www.bea.gov/data/gdp
- Federal Reserve H.15 (federal funds rate): https://www.federalreserve.gov/releases/h15/
- NASBO, The Fiscal Survey of States (rainy-day funds, balanced-budget rules): https://www.nasbo.org/reports-data/fiscal-survey-of-states

## Findings
1. The starting point matches the 2025-27 baseline (debt 97%, deficit 5.8%, interest 2.9% of GDP).
2. Inflation, unemployment, the policy rate and growth stay inside the real long-run ranges (after the productivity and consumer-demand corrections in `long-horizon.md`).
3. Federal revenue climbs to 23.5% of GDP and outlays to 27-29%, above anything in the historical record (revenue peak 20.0%). Cause: `fedPolitics` (`fiscal.js`) raises income, corporate and payroll taxes whenever debt is above 105% and the deficit above 3%, and only cuts when debt is below 75% and the deficit below 3%; revenue is limited by `rich` (revenue above 22.5% of GDP), so it ratchets up to that line. NPC budgeting (`ndx`, `dfx`) adds about 1.2% a year to non-defense spending under Democratic presidents. Open: lower the revenue ceiling toward 20-21% and add the symmetric tax cut at moderate debt; Tried: lowering the revenue ceiling from 22.5% to 20.5% of GDP made debt worse (143% at quarter 160, 190% at quarter 320; interest 7.6-11.9% of GDP) because outlays keep rising (28.5-33.6%), so the ceiling is holding the debt down and the real fix is on the spending side (`ndx`/`dfx` growth, interest on debt). Any change needs the debt-bounded soak (`tools/soak.js`, debt below 260% in 50 years on seeds 55-58) after the change, and was not done here because it moves every long career.
4. NPC states hold reserves far above any real rainy-day fund: median 0.26 of annual spending at quarter 100 and 0.74 at quarter 200 (largest 5.0), against a NASBO median near 0.13. Revenue exceeds spending by 5-30% in many states because the tax base (wages, productivity) outgrows programs that are fixed in base dollars; the other-state agenda (`alWant`) taxes more only when reserves are low and never spends a surplus. A first attempt (a tax-relief need only) did not move the average because relief was a single bounded law per state (`alActive` blocks a repeat). **Corrected (`almanac.js`)**: a state whose reserve exceeds half a year of revenue (`alSurplus`) now passes repeatable, dated laws ("Taxpayer Relief Act of 2051", or "Budget Restoration Act of 2051", which funds the program furthest below its benchmark) that are real laws in the lawbook; a full year of revenue in the bank is the first item on the agenda. Mean reserves / spending, four seeds: quarter 160 0.72 → 0.49, quarter 320 1.09 → 0.39 (median at quarter 200 0.74-1.00 → 0.37-0.63; largest 3.9 → 2.3). Still above the NASBO median 0.13 in the tail: revenue keeps outgrowing fixed-dollar programs (open: index programs to real income).
5. Real growth is 0.7-2.5% a year (history 2.1-3.1%); mean about 1.5%. Output per worker grows 2.1% a year but participation and employment rates erode slowly; see the long-run unemployment note in `long-horizon.md`.

6. Federal spending itself is not the distortion: at quarter 120 (about 2057) idle worlds spend Social Security 7.1-7.2%, Medicare 5.3-5.4%, defense 2.2-2.4%, nondefense discretionary 2.2-2.9%, interest 4.9-7.3% of GDP (outlays 27-29%). CBO's 2025 Long-Term Budget Outlook for 2055 has outlays 26.6% (Social Security 5.9%, major health programs 6.9%, interest 5.4%, revenue 19.4%). Entitlements grow with the 65+ share as in CBO; interest runs about one point high (average rate on debt 4.3-4.6% against 3.3-3.9%). The gap to CBO is revenue (above), which the political ratchet raises to hold debt near 120-135% instead of the 156% CBO projects.

7. **Root cause of the long-run unemployment drift (found, not yet fixed).** In worlds of 400-800 quarters, mean unemployment is 2 points higher in quarters 400-800 than 0-200 in all six matched seeds (before and after the NPC-politics change). Trace (OH D 601): demand index `Dn` falls from 0.999 to 0.93-0.96 after quarter 200, which adds 55 x (1 - Dn) = 2-4 points to structural unemployment (`econ.js` `ut`). It is driven by `Cdev` (consumption per unit of productivity, -0.3 by quarter 400) and the government-sector demand term (`spend`, 0.77-0.85). Consumption falls against productivity because disposable income falls: federal revenue climbs from 22% to 27.8% of GDP and the labor share from 0.48 to 0.45, so after-tax income does not keep up with productivity growth (6.6x by quarter 560). The federal revenue ratchet (finding 3) and interest at 6-11% of GDP (average rate 6.5% on debt of 170%) are therefore the real fix point; lowering the revenue ceiling alone made debt worse. Candidate corrections for a later pass: a revenue-relief rule that cuts taxes when revenue exceeds about 24% of GDP and the deficit is below 4%, paired with an interest-driven spending brake, run through `tools/soak.js`.

## Verification status
Numbers above were measured from the game with the tool; sources were read earlier in this sprint (CBO, BLS, NASBO) and are listed for review; the 1974-2023 and 1948-2024 averages are as published by those agencies. Finding 3 is an open item (documented, not changed: lowering the ceiling worsened debt); finding 4 is corrected in the tail only partly (reserves still above the NASBO median).
