# Candidate filing deadlines and primary dates by state

## Source
FEC, "2026 Congressional Primary Dates and Candidate Filing Deadlines for Ballot Access", data as of 18 May 2026, compiled from state election offices, statutes and state parties: https://www.fec.gov/resources/cms-content/documents/2026pdates.pdf. Read in full with `pdftotext -layout`; the raw text is kept in `docs/research/data/fec-2026-congressional-primary-dates.txt`. The FEC says dates are subject to change and that it does not run elections.

## Findings
- Filing deadlines for the primary run from the year before the election (Arkansas 11 November, Illinois 3 November, Mississippi 26 December, North Carolina 19 December, Texas 8 December) to mid-July (Delaware 14 July); most fall between January and June.
- Primaries run from 3 March (Arkansas, North Carolina, Texas) to 15 September (Delaware); Louisiana held its 2026 House primary on 3 November after *Louisiana v. Callais* (FEC note 4).
- Runoff states in the table (AL, AR, GA, MS, NC, OK, SC, SD, TX, plus Louisiana) are exactly the states in the game's `RUNOFF` table.

## Game model (new games only; older saves keep March and June)
- The game moves in quarters. A primary is decided on entering the quarter of the state's primary month (March is the first quarter, April to June the second, July to September the third). A deadline in the year before closes with the fourth quarter of that year. Otherwise the window closes with the deadline's quarter, or the quarter before the primary when the two share a quarter (New York, North Dakota, Oklahoma, Delaware and similar).
- The screens show the state's own date when the game's window ends at it, otherwise "the end of" the quarter's last month.
- Code: `FILEC`, `filQ`, `priQ`, `filTxt`, `priTxt` in `src/calendar.js`; `filingOpen`, `filingLeft` and `campTick` use them.

## Simplifications (also in the facts file)
- The 2026 pattern applies to every cycle and every office. State and local offices, other years and later changes are not in the FEC table.
- Split or one-off 2026 schedules (Alabama's four-district August primary, Louisiana's November House primary, Virginia's Senate date) are not permanent rules.
- Presidential races use the player's home state.
- Elections in odd-numbered years (state offices only: Kentucky, Louisiana, Mississippi, New Jersey, Virginia) keep the plain calendar (filing closes with the first quarter, primary in the second), because the FEC table covers federal races and Mississippi's December 2026 deadline cannot apply to a 2027 state election. Found by a test that starts a career in Mississippi.
- Alabama's 11 August primary (four districts) was a special primary set by the governor after the Supreme Court lifted the block on the 2023 map, with no runoff (APR, CT Public and AP Decision Notes, found by search); Alabama's normal calendar is the May date. Louisiana's House primary on 3 November 2026 followed *Louisiana v. Callais* (FEC note 4). Neither carries into later cycles.
- Independent and third-party petition deadlines (the FEC's last column) are not modelled; the game uses the primary deadline for every route.

## Verification
Table values are facts `filing.<state>.deadline` and `filing.<state>.primary`, reviewed by 2027-12-01 (the 2028 table will replace them). Whether state offices share these dates was not checked state by state; the game uses one date for all (a listed simplification).
