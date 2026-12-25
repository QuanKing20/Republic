# State emergency powers and federal disaster declarations (governing accuracy audit, December 2026)

Scope: how long a governor's emergency declaration lasts in the game, and how a federal disaster declaration is requested.

## Sources

- NCSL, state emergency declaration limits (summary read through search results; the page itself did not load for the author): limits on emergency orders range from 5 days to 6 months; the governor or legislature may have power to renew; some states set no limit.
- Examples named in the same summary: Arizona (SB 1009: up to 120 days, extensions by the legislature in 30-day periods), Virginia (SB 4: 45 days for emergency rules and orders), West Virginia (SB 128: 60 days unless extended by concurrent resolution), North Carolina (G.S. 166A-19.20: 30 days unless the Council of State concurs; 60 days at most unless the General Assembly extends by law).
- 42 U.S.C. 5170 (Stafford Act, major disaster declaration): https://www.law.cornell.edu/uscode/text/42/5170. Read: all requests are made by the governor of the affected state, on a finding that the disaster is beyond the capabilities of the state and local governments; the governor certifies cost sharing. The statute sets no deadline for the request.

## Rules in the game

- A governor's declaration lasts **two quarters** by default (the top of the 5-day to 6-month range) and **one quarter** in Virginia, West Virginia and North Carolina (`EMDUR` in `exec.js`). The other states' exact limits are **to verify**; they use the default.
- The legislature may extend by **one quarter** at a time (a friendly chamber always agrees; otherwise it refuses with a 35 percent exception).
- Orders issued under the emergency lapse with it.
- Federal disaster aid requires the governor's request; the President's approval odds (90 percent same party, 50 percent otherwise) are a deliberate simplification.

## Simplifications

Real limits are measured in days; the game is quarterly, so durations round to whole quarters. Some states have no limit; the game does not model that. Emergency powers differ by what they unlock; the game applies one set of authority terms (`ordAuth`).

## Inauguration timing (simplification)

Real terms start in January (the President on January 20, 20th Amendment, §1; most governors and legislators in January, some other dates). The game resolves each election at the end of the fourth quarter and seats winners as the year turns, so the last weeks of the old term are not played after the vote. Election-night text says so. A playable lame-duck window is not built.
