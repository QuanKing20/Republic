# Baseline law: what each state's statutes say when a world begins

Issue #169, finding PT-008 (the owner's seed began with an empty lawbook and identical numbers in every state).

## Problem

Before this change `mk()` in `src/economy.js` gave every state the same tax rates (income 4.5%, sales 5.5%, corporate 6%, property 1.1%) and a minimum wage drawn at random from `[7.25, 7.25, 8, 9.5, 11, 12, 13]`. A player who opened the Laws screen in Texas found no law and a state income tax; in Washington, a $11 minimum wage; in California, a $7.25 one. The world did not start under the institutions the country actually has.

## Sources

Retrieved 2026-12-08. The machine-readable values are in `baseline-law-data.json` in this folder; its `sources` block repeats the links below.

| Instrument | Source | Notes |
|---|---|---|
| State individual income tax: rates, brackets, standard deduction | Tax Foundation, *State Individual Income Tax Rates and Brackets* (taxfoundation.org/data/all/state/state-income-tax-rates/) | Single-filer schedules. Bracket thresholds are the schedule's own; no inflation indexing is applied. |
| Corporate income tax, top marginal rate | Tax Foundation, *State Corporate Income Tax Rates & Brackets* (taxfoundation.org/data/all/state/state-corporate-income-tax-rates-brackets/) | NV, OH, SD, TX, WA and WY have no corporate income tax on net income. |
| State sales tax rate | Tax Foundation, *Sales Tax Rates* (2026) (taxfoundation.org/data/all/state/sales-tax-rates/) | State-level rate only; local add-ons are not included. AK, DE, MT, NH and OR have no state sales tax. |
| Effective property tax rate | Tax Foundation, *Property Taxes by State and County* (taxfoundation.org/data/all/state/property-taxes-by-state-county/) | Median-home effective rate, rounded in the source. |
| State minimum wage | Wikipedia, *Minimum wage in the United States*, state table | **To verify** against the U.S. Department of Labor, *State Minimum Wage Laws* (dol.gov/agencies/whd/minimum-wage/state). The Department's site returned HTTP 403 to the build environment, so the primary source could not be read. |
| Federal floor | Fair Labor Standards Act, 29 U.S.C. 206(a)(1)(C), $7.25 an hour | Where a state sets a lower figure or none (AL, LA, MS, SC, TN and a few others), the federal floor governs. |

## What the model does with them

`src/baseline.js` holds a 50-row table and four pure functions: `blTx(id)`, `blMW(id)`, `blRec(id)` and `blAvg(id, income)`. They draw no random numbers, so every other seeded system receives exactly the draws it did before (`tests/baseline-law.test.js` pins this).

* **Minimum wage** is `max($7.25, state law)`. `mk()` still calls `rnd()` once where it used to, to keep the stream stable.
* **Sales, corporate, property** rates are the table values.
* **Income tax.** The model has one number, `s.tx.inc`, applied to taxable income. It is set to the average rate a single filer with $75,000 of gross income pays under the state's schedule, measured over taxable income after the standard deduction (`blAvg`). Washington and the eight other states without a wage tax get 0.
* **The record `s.bl`** keeps the plain-language facts (schedule kind, top and bottom rate, bracket count, deduction, corporate, sales, property, state wage, effective wage) for the Laws screen. It is optional, so older saves load unchanged (save version stays 11) and the card simply does not appear for them.
* **Lawbook.** The baseline is not written into `G.al.lb` or `s.laws`: those hold bills enacted during the game, with dates, sponsors and outcomes. The Laws screen shows the baseline as its own card, "Law in force when the game began", and the enacted list says "No laws enacted since the game began".

## Simplifications (deliberate)

1. One reference income ($75,000, single filer) represents the whole income distribution. The population-weighted mean of the resulting rates is 3.4%, against a model constant of 4.5% before. The model sets spending from revenue when a world is built, so smaller or larger tax takes change the size of government, not the budget balance. At $100,000 the mean is 3.6% and at $150,000 3.9%.
2. Gross-receipts taxes (Ohio's Commercial Activity Tax, Texas's franchise tax, Washington's Business and Occupation tax, Nevada's Commerce Tax) are not corporate income taxes and are not modeled. Those states start with corporate tax 0, and the Laws card says "none on net income".
3. Washington's tax on capital gains and estate taxes are not modeled.
4. Local sales and income taxes are omitted; the model's state sector stands for state government.
5. Data are 2025–26 figures used as the law in 2027, the first game year. No indexing or scheduled change is applied.

## Verification

* All 50 rows are tested against the research JSON (`tests/baseline-law.test.js`), which includes spot checks (CA wage $16.90 and top rate 13.3%; TX, FL and WA no wage tax; AK, DE, MT, NH and OR no sales tax; AL and MS at the federal floor).
* Eight idle years in a baseline world stay finite and bounded in every state.
* Effect on the economy, six seeds of 24 quarters, population-weighted national unemployment (old → new): quarter 4 4.29 → 4.45; quarter 12 4.65 → 4.27; quarter 24 5.78 → 5.57. High wage floors (CA, NY, WA) raise the worst-state figure by about half a point; the nationwide path does not change.
* Open: minimum-wage values await the primary DOL source; revisit when the site is reachable.
