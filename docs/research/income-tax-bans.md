# States whose constitution bars a personal income tax

Opened 2026-12-28. Only states whose text was read are in the game's list (`NOINC`, src/parser.js).

| State | Provision | Text read | Source |
|---|---|---|---|
| Florida | Art. VII, s. 5(a) | "No tax upon estates or inheritances or upon the income of natural persons who are residents or citizens of the state shall be levied by the state, or under its authority, in excess of the aggregate of amounts which may be allowed to be credited upon or deducted from any similar tax levied by the United States or any state." | https://www.leg.state.fl.us/statutes/index.cfm?submenu=3 |
| Nevada | Art. 10, s. 1(9) | "No income tax shall be levied upon the wages or personal income of natural persons." | https://www.leg.state.nv.us/const/nvconst.html |
| Texas | Art. VIII, s. 24-a | "The legislature may not impose a tax on the net incomes of individuals, including an individual's share of partnership and unincorporated association income. (Added Nov. 5, 2019.)" | https://tlc.texas.gov/docs/legref/TxConst.pdf |
| Tennessee | Art. II, s. 28 | "...the Legislature shall not levy, authorize or otherwise permit any state or local tax upon payroll or earned personal income or any state or local tax measured by payroll or earned personal income..." | https://www.capitol.tn.gov/Bills/108/Bill/SJR0001.pdf (the resolution sent to voters in November 2014) |

Tennessee's text was read in the resolution that proposed it. Its adoption is from https://en.wikipedia.org/wiki/State_income_tax ("Voters approved a 2014 amendment"); and the article was read in the constitution's current text on 2027-01-02 (https://50constitutions.org/tn/constitution).

## A cap, not a ban: North Carolina (opened 2027-01-02)
Article V, Section 2(6): "The rate of tax on incomes shall not in any case exceed three and one-half percent." Voters lowered it from seven percent on November 3, 2026; it applies to tax years from January 1, 2027 (Session Law 2026-4, https://ncleg.gov/EnactedLegislation/SessionLaws/HTML/2025-2026/SL2026-4.html; result: https://fortune.com/2026/11/03/north-carolina-voters-approve-tax-limits-income-property/, read in a search result). The cap covers personal and corporate income. In the game (`INCCAP`) a bill that would take either rate above 3.5% is refused with the article named.

## Not in the list
- **Alaska, New Hampshire, South Dakota, Washington**: no broad personal income tax in the game's data, and no ban read. A bill can still create one.
- **Wyoming**: Art. 15, s. 18 was only seen in a search summary (an income tax is allowed with full credit for sales, use and property taxes paid). Not modeled.

## In the game
- A state bill that raises the income tax, for everyone or by bracket, is refused at analysis with the article named (`banWhy`, called from `vld`). Corporate, sales and property taxes are not affected. Federal income tax bills are not affected.
- The "pay for it with an income tax increase" amendment is not offered there.
- Bills written by other members and laws of other states use the sales tax instead (`lawfulTax`).

## Taxes a state does not have (read 2026-12-30)
- The last state to adopt a general sales tax was Vermont, in 1969; Alaska, Delaware, Montana, New Hampshire and Oregon have none (https://taxfoundation.org/data/all/state/when-did-your-state-adopt-its-sales-tax/).
- The last broad income tax was Connecticut's, in 1991 (https://en.wikipedia.org/wiki/State_income_tax; a secondary source).
- Washington signed a 9.9% tax on household income above $1 million in March 2026, from January 1, 2028; a lawsuit was filed (same page, and search reports of the suit; the outcome was not found). The game does not model it.
- So routine bills by other members, and laws in other states, only change a tax the state already levies: income first, then sales, then property (`noCut`, `liveCut`). A cut stops at zero. A change that moves to another tax is resized to raise about the same money (`swapTax`, using the game's own yield per point, `RF`). The player may still write a new tax where the constitution allows one. Test: tests/no-empty-tax-cuts.test.js.

## Simplifications
- Other members never propose a brand-new state tax, because the game has no separate debate for so rare a step.
- There is no constitutional amendment route: it would be a system of its own.
- Florida's exception for amounts creditable against another income tax is not modeled, because the federal credit it relied on is not in the game.
- Tennessee's bar covers earned income; the game has one income tax, which includes wages, so all of it is barred.
- Other limits read or seen but not modeled: Florida's 5 percent corporate cap without a three-fifths vote and its supermajority for state tax increases; rate caps in Georgia and North Carolina; flat-rate rules elsewhere.
