# What rules a federal department can propose (2026-12-28)
Used by `RULESF` in `desktop-preview/src/exec.js`. All pages below were opened through the Federal Register's public search on 2026-12-28 (title, date and summary; the full rules were not read).

## What was wrong
A President's Secretary of Education proposed "Teacher-licensing reform", and the Secretary of Health proposed licensing doctors for video visits. Those are state jobs. Governors keep that list; a President has a list of their own.
- Federal law says setting up the Education Department does not move responsibility for schools from the states, and the department may not control a school's personnel: 20 U.S.C. 3403, https://www.law.cornell.edu/uscode/text/20/3403
- Whether a doctor may treat across state lines depends on each state's rules: https://www.telehealth.hhs.gov/licensure

## The real rule behind each one
| In the game | Real rule |
|---|---|
| Fair-housing duties for cities | HUD, revised 2025-03-03: https://www.federalregister.gov/documents/2025/03/03/2025-03360/affirmatively-furthering-fair-housing-revisions |
| Designs for manufactured homes | HUD, 2024-09-16: https://www.federalregister.gov/documents/2024/09/16/2024-20545/manufactured-home-construction-and-safety-standards |
| Permanent sale of failed insured loans | HUD, makes a trial program permanent, 2024-12-11: https://www.federalregister.gov/documents/2024/12/11/2024-28706/federal-housing-administration-fha-single-family-sale-program |
| Hospital price lists | HHS, 2019-11-27: https://www.federalregister.gov/documents/2019/11/27/2019-24931/medicare-and-medicaid-programs-cy-2020-hospital-outpatient-pps-policy-changes-and-payment-rates-and |
| Video visits paid by Medicare | HHS physician payment rule, 2025-11-05: https://www.federalregister.gov/documents/2025/11/05/2025-19787/medicare-and-medicaid-programs-cy-2026-payment-policies-under-the-physician-fee-schedule-and-other |
| Insurers' prices | HHS, 2026-10-06: https://www.federalregister.gov/documents/2026/10/06/2026-20447/transparency-in-coverage |
| Earnings test for career training | Education, 2023-10-10: https://www.federalregister.gov/documents/2023/10/10/2023-20385/financial-value-transparency-and-gainful-employment |
| Charter-school grant conditions | Education, 2022-07-06: https://www.federalregister.gov/documents/2022/07/06/2022-14445/ |
| Environmental review of roads | Transportation, 2026-09-01: https://www.federalregister.gov/documents/2026/09/01/2026-17904/national-environmental-policy-act-regulations |
| American-made parts | Transportation, 2025-01-14: https://www.federalregister.gov/documents/2025/01/14/2024-31350/buy-america-requirements-for-manufactured-products |
| Fuel-economy targets | Transportation, 2026-09-30: https://www.federalregister.gov/documents/2026/09/30/2026-19964/ |
| Overtime salary line | Labor, history in the 2026-05-15 rule: https://www.federalregister.gov/documents/2026/05/15/2026-09839/ |
| Contractor test, both directions | Labor, 2024-01-10 https://www.federalregister.gov/documents/2024/01/10/2024-00067/ and 2026-11-23 https://www.federalregister.gov/documents/2026/11/23/2026-23777/ |
| Chip export licenses | Commerce, 2026-11-19: https://www.federalregister.gov/documents/2026/11/19/2026-23529/addressing-remote-access-to-advanced-semiconductors |
| Drone exports | Commerce, 2026-08-14: https://www.federalregister.gov/documents/2026/08/14/2026-16628/streamlining-export-controls-for-drone-exports |
| Satellites and rockets | Commerce, 2026-12-21: https://www.federalregister.gov/documents/2026/12/21/2026-25903/ |

## How long a rule lasts (added 2027-01-02)
A finished rule stays in force until it is repealed. The Department of Health and Human Services wrote a rule in January 2021 that would have given its regulations an end date; it was never in effect and was withdrawn: https://www.federalregister.gov/documents/2022/05/27/2022-11477/withdrawing-rule-on-securing-updated-and-necessary-statutory-evaluations-timely (opened 2027-01-02). To repeal a rule is itself "rule making": 5 U.S.C. 551(5), https://www.law.cornell.edu/uscode/text/5/551.
The game ended every rule after four years and let the department propose it again, so a President approved the same four rules twice. Now a rule stays until it is revoked, struck down, or replaced by its opposite (`ruleOn`, `ruleReplace`), and it stays when the administration changes. A new President may be offered the opposite of an old rule.

**A later administration can undo a rule.** It must ask for comments again and give its reasons; courts look at a repeal as closely as at the rule itself: Congressional Research Service, R46673 (8 February 2021), https://www.everycrsreport.com/reports/R46673.html (opened 2027-01-02). In the game a President or governor of the other side undoes about six in ten of the player's rules that pull the other way, one to two and a half years into the term (`exUndoRules`).

## Simplifications
- **Six in ten is a game figure.** We found no count of how many rules a new administration repeals. Rules that only change how a department works (they have no effect on regulation) are left alone.
- **State rules do not run out either.** Some states review or end their rules after a number of years; we did not read each state's law.
- **Careers begun before this keep their old rules' end date** (four years); after that the rule can be proposed again.
- The size of each rule's effect, and which of the game's eight interest groups gains or loses, are game figures. The game has no group for students, drivers or tech firms, so the nearest one stands in.
- "Fewer conditions on charter-school grants" is the 2022 rule turned around.
- The Labor Department also covers welfare in the game, but benefit rules are left to governors.
- A rule is written and in force within two quarters. Real ones take a year or more.
