# State emergency powers and federal disaster declarations (governing accuracy audit, December 2026)

Scope: how long a governor's emergency declaration lasts in the game, and how a federal disaster declaration is requested.

## Sources

- NCSL, state emergency declaration limits (summary read through search results; the page itself did not load for the author): limits on emergency orders range from 5 days to 6 months; the governor or legislature may have power to renew; some states set no limit.
- Examples named in the same summary: Arizona (SB 1009: up to 120 days, extensions by the legislature in 30-day periods), Virginia (SB 4: 45 days for emergency rules and orders), West Virginia (SB 128: 60 days unless extended by concurrent resolution), North Carolina (G.S. 166A-19.20: 30 days unless the Council of State concurs; 60 days at most unless the General Assembly extends by law).
- 42 U.S.C. 5170 (Stafford Act, major disaster declaration): https://www.law.cornell.edu/uscode/text/42/5170. Read: all requests are made by the governor of the affected state, on a finding that the disaster is beyond the capabilities of the state and local governments; the governor certifies cost sharing. The statute sets no deadline for the request.

## Rules in the game

- A governor's declaration lasts **two quarters** by default (the top of the 5-day to 6-month range) and **one quarter** in Virginia, West Virginia and North Carolina (`EMDUR` in `exec.js`). Ten more states were added from the table below; all others use the default, a listed simplification.
- The legislature may extend by **one quarter** at a time (a friendly chamber always agrees; otherwise it refuses with a 35 percent exception).
- Orders issued under the emergency lapse with it.
- Federal disaster aid requires the governor's request; the President's approval odds (90 percent same party, 50 percent otherwise) are a deliberate simplification.

## Simplifications

Real limits are measured in days; the game is quarterly, so durations round to whole quarters. Some states have no limit; the game does not model that. Emergency powers differ by what they unlock; the game applies one set of authority terms (`ordAuth`).

## Fixed limits by state (added in the governing accuracy audit; source read)

Source: NCSL, "Legislative Oversight of Emergency Executive Powers" (26 Sept 2022), Appendix A, read as reproduced in the Wyoming Legislative Service Office fact sheet "Limits on Executive Authority in Other States" (https://wyoleg.gov/InterimCommittee/2024/07-2024042215-03LimitsonExecutiveAuthorityinOtherStatesFactSheet.pdf). The NCSL page itself returned 403. Laws have changed since 2022: the rows for Kansas, Michigan, Minnesota, Montana, North Carolina, South Carolina, Washington, Virginia (45 days) and West Virginia (60 days) were read again in the current statutes on 2027-01-02 and agree (links in the facts `emergency.limit.*`). Alaska, Utah and Wisconsin rest on the 2022 table (the statute sites refused); Kentucky on a news summary.

| State | Limit without legislative action | Game |
|---|---|---|
| Alaska | 30 days (disaster and war emergencies) | 1 quarter |
| Kansas | 15 days, extendable by the Legislative Coordinating Council in 30-day steps | 1 |
| Kentucky | 30 days (SB 1, 2021; from a news summary, not the statute) | 1 |
| Michigan | 28 days | 1 |
| Minnesota | 5 days, up to 30 with the Executive Council | 1 |
| Montana | 45 days | 1 |
| North Carolina | 60 days if the Council of State concurs (N.C.G.S. 166A-19.20) | 1 |
| South Carolina | 15 days without the General Assembly | 1 |
| Utah | 30 days | 1 |
| Washington | 30 days for waivers of statutory obligations | 1 |
| Wisconsin | 60 days | 1 |
| Virginia | 45 days ([Va. Code 44-146.17](https://law.lis.virginia.gov/vacode/title44/chapter3.2/section44-146.17/)) | 1 |
| West Virginia | 60 days ([W. Va. Code 15-5-6](https://code.wvlegislature.gov/15-5-6/)) | 1 |

Florida limits each order to 60 days but allows renewal, and Maine's 30 days can be renewed by the governor, so neither ends the emergency: default. Georgia requires a special session for public-health emergencies; Oklahoma, New Hampshire (90-day address), North Dakota (public health only) and the Virgin Islands are not a fixed end. In Alabama, Arizona, Arkansas, California, Colorado, Connecticut, Delaware, Hawaii, Louisiana, Massachusetts, Mississippi, Nevada, New Jersey, New Mexico, New York, Ohio, Pennsylvania, Rhode Island, South Dakota, Tennessee, Texas, Vermont, Wyoming and others the compilation lists only termination powers or no relevant provision: the game's two-quarter span is a **simplification**, not a sourced figure.
