# How each state passes a bill and overrides a veto

Opened 2027-01-02. The text of all 50 state constitutions was read at https://50constitutions.org (one page a state, linked below), and chamber rules or official guides where a constitution is silent. Data: `PASSP` and `OVR` in `desktop-preview/src/data.js`. Facts: `passage.*` and `override.*` in `tests/facts/real-world-facts.json`. Test: `tests/state-votes.test.js`.

**What was wrong before:** the game asked for a majority of all members elected in 48 states. Fifteen more states count only those voting or present, so a bill that wins 55 to 50 in a 120-seat Florida House is passed, not lost. Massachusetts, Maine, Mississippi and South Carolina also count a veto override on members present and voting, not on members elected.

## Passing a bill

| State | Counted on | Clause or source |
|---|---|---|
| Alabama | those voting, with a quorum | Const. s. 63 asks for "a majority of each house"; the legislature has counted votes cast for decades and the state supreme court accepted it (BJCCA v. City of Birmingham, 912 So. 2d 204, 2005) ([source](https://learninglink.oup.com/protected/files/content/file/1622805757989-birmingham-jefferson_civil_center_v_birmingham_1.pdf)) |
| Alaska | members elected | Art. II s. 14 ([source](https://50constitutions.org/ak/constitution)) |
| Arizona | members elected | Art. IV pt. 2 s. 15 ([source](https://50constitutions.org/az/constitution)) |
| Arkansas | members elected | Art. 5 s. 22 asks for "a majority of each house"; the same constitution makes a majority of all members elected a quorum and the measure for a veto override. **Inferred** as members elected ([source](https://50constitutions.org/ar/constitution)) |
| California | members elected | Art. IV s. 8 ([source](https://50constitutions.org/ca/constitution)) |
| Colorado | members elected | Art. V s. 22 ([source](https://50constitutions.org/co/constitution)) |
| Connecticut | those voting, with a quorum | Constitution sets only a quorum; the official House roll call prints 147 voting, 74 "Necessary for Passage" ([source](https://www.cga.ct.gov/2024/VOTE/H/PDF/2024HV-00230-R00SB00014-HV.PDF)) |
| Delaware | members elected | Art. II s. 10 ([source](https://50constitutions.org/de/constitution)) |
| Florida | those voting, with a quorum | Art. III s. 7: "passage of a bill shall require a majority vote in each house" ([source](https://50constitutions.org/fl/constitution)) |
| Georgia | members elected | Art. III s. V para. V ([source](https://50constitutions.org/ga/constitution)) |
| Hawaii | members elected | Art. III s. 13 ([source](https://50constitutions.org/hi/constitution)) |
| Idaho | members present, with a quorum | Art. III s. 15: "a majority of the members present" ([source](https://50constitutions.org/id/constitution)) |
| Illinois | members elected | Art. IV s. 8 ([source](https://50constitutions.org/il/constitution)) |
| Indiana | members elected | Art. 4 s. 25 ([source](https://50constitutions.org/in/constitution)) |
| Iowa | members elected | Art. III s. 17 ([source](https://50constitutions.org/ia/constitution)) |
| Kansas | members elected | Art. 2 s. 13 ([source](https://50constitutions.org/ks/constitution)) |
| Kentucky | those voting, with a quorum | S. 46: two fifths of the members elected and a majority of the members voting; a majority of all members elected when the bill appropriates money or creates debt ([source](https://50constitutions.org/ky/constitution)) |
| Louisiana | members elected | Art. III s. 15 ([source](https://50constitutions.org/la/constitution)) |
| Maine | those voting, with a quorum | House FAQ: "more than half of those voting" ([source](https://mainelegislature.org/house/HouseActivities/FAQs)) |
| Maryland | members elected | Art. III s. 28 ([source](https://50constitutions.org/md/constitution)) |
| Massachusetts | those voting, with a quorum | Constitution sets only a quorum; the drafting manual speaks of a "standard majority vote". **Inferred** from those two ([source](https://malegislature.gov/Download/Joint/Legislative%20Drafting%20Manual)) |
| Michigan | members elected | Art. IV s. 26 ([source](https://50constitutions.org/mi/constitution)) |
| Minnesota | members elected | Art. IV s. 22 ([source](https://50constitutions.org/mn/constitution)) |
| Mississippi | those voting, with a quorum | House rules: questions are "decided as the majority of those voting shall appear" ([source](https://billstatus.ls.state.ms.us/htms/h_rules.pdf)) |
| Missouri | members elected | Art. III s. 27 ([source](https://50constitutions.org/mo/constitution)) |
| Montana | those voting, with a quorum | Art. V s. 11: "a majority of all members present and voting" ([source](https://50constitutions.org/mt/constitution)) |
| Nebraska | members elected | Art. III s. 13 ([source](https://50constitutions.org/ne/constitution)) |
| Nevada | members elected | Art. IV s. 18 ([source](https://50constitutions.org/nv/constitution)) |
| New Hampshire | those voting, with a quorum | Constitution sets only a quorum; the supreme court reads "that house" as members present and voting (Warburton v. Thomas, 1992). **Inferred** for passage ([source](https://hallapproved.com/nh/cases/supreme/1992/8091040)) |
| New Jersey | members elected | Art. IV s. IV para. 6 ([source](https://50constitutions.org/nj/constitution)) |
| New Mexico | members present, with a quorum | Art. IV s. 17: "a majority of the members present" ([source](https://50constitutions.org/nm/constitution)) |
| New York | members elected | Art. III s. 14 ([source](https://50constitutions.org/ny/constitution)) |
| North Carolina | those voting, with a quorum | House Rule 22(a): "a simple majority of the members present and voting" ([source](https://www.ncleg.gov/Sessions/2025/Bills/House/PDF/H1v1.pdf)) |
| North Dakota | members elected | Art. IV s. 13 ([source](https://50constitutions.org/nd/constitution)) |
| Ohio | members elected | Art. II s. 15 ([source](https://50constitutions.org/oh/constitution)) |
| Oklahoma | members elected | Art. V s. 34 ([source](https://50constitutions.org/ok/constitution)) |
| Oregon | members elected | Art. IV s. 25 ([source](https://50constitutions.org/or/constitution)) |
| Pennsylvania | members elected | Art. III s. 4 ([source](https://50constitutions.org/pa/constitution)) |
| Rhode Island | members elected | Constitution sets only a quorum; the Secretary of State's glossary says "half of the total number of senators or representatives ... plus one". An ACLU pamphlet says members present; the state's own page is used ([source](https://www.sos.ri.gov/divisions/open-government-center/glossary)) |
| South Carolina | those voting, with a quorum | House rules read "a majority of each branch" as "a majority of those voting, a quorum being present" ([source](https://www.scstatehouse.gov/housepage/HouseRules2025.pdf)) |
| South Dakota | members elected | Art. III s. 18 ([source](https://50constitutions.org/sd/constitution)) |
| Tennessee | members elected | Art. II s. 18 ([source](https://50constitutions.org/tn/constitution)) |
| Texas | those voting, with a quorum | Constitution sets only a quorum; the Legislative Council guide says "simple majority vote" ([source](https://tlc.texas.gov/docs/legref/legislativeprocess.pdf)) |
| Utah | members elected | Art. VI s. 22 ([source](https://50constitutions.org/ut/constitution)) |
| Vermont | those voting, with a quorum | "a quorum's majority of votes cast" ([source](https://legislature.vermont.gov/assets/Clerk-of-the-House-Documents/Overview-and-Training-Docs/2025_Vermont_Legislative_Process_htm.pdf)) |
| Virginia | those voting, with a quorum | Art. IV s. 11: a majority of those voting, at least two fifths of the members elected; a majority of all members elected for appropriations, debts, taxes and new offices ([source](https://50constitutions.org/va/constitution)) |
| Washington | members elected | Art. II s. 22 ([source](https://50constitutions.org/wa/constitution)) |
| West Virginia | members elected | Art. VI s. 31 states a majority of all members elected for agreeing to the other house's amendments; the clause for first passage was not seen. **Inferred** as the same ([source](https://50constitutions.org/wv/constitution)) |
| Wisconsin | members present, with a quorum | Assembly rules: a majority of the members present, a quorum being present (read in a search result only; the legislature's site refused) ([source](https://50constitutions.org/wi/constitution)) |
| Wyoming | members elected | Art. III s. 25 ([source](https://50constitutions.org/wy/constitution)) |

## Overriding a veto

The share for each state stays as read on 2026-12-25; the basis was read again in each constitution. Corrected to members present and voting:

- Massachusetts: two thirds of the members present (Part the Second, ch. 1, s. 1, art. 2) ([source](https://50constitutions.org/ma/constitution)).
- Maine: two-thirds of the members present and voting ([source](https://www.legislature.maine.gov/uploads/visual_edit/117-07-09-2018r2.pdf)).
- Mississippi: House Rule 103(3): two-thirds of those present and voting ([source](https://billstatus.ls.state.ms.us/htms/h_rules.pdf)).
- South Carolina: two-thirds of those voting, a quorum being present ([source](https://www.scstatehouse.gov/housepage/HouseRules2025.pdf)).
- New Hampshire stays on members present and voting: Warburton v. Thomas, 1992 (https://hallapproved.com/nh/cases/supreme/1992/8091040). Minnesota stays on members elected, 90 and 45 votes (https://www.house.mn.gov/hrd/pubs/vetoproc.pdf).

## One subject per bill

Most constitutions limit a bill to one subject. None was found for general bills in Connecticut, Maine, Massachusetts, New Hampshire, North Carolina, Rhode Island and Vermont; in Arkansas, Mississippi, New York and Wisconsin the clause covers only appropriation or local bills.

## Also read in the constitutions on the same day

- Minimum ages for governor and legislators, and the six states without an item veto (Indiana, Nevada, New Hampshire, North Carolina, Rhode Island, Vermont): all agree with the game.
- Pennsylvania: the General Assembly is "a continuing body during the term for which its Representatives are elected" (art. II s. 4), so bills carry over. Delaware: bills not passed in the first year continue in the second (https://spotlightdelaware.org/2026/01/14/delaware-explained-the-2026-general-assembly/, a search summary; the legislature's own FAQ is the recorded fact).
- South Carolina elects governor and lieutenant governor jointly (art. IV s. 8). New Hampshire judges leave at seventy (part II art. 78).

## The November 2026 ballot

Every approved statewide measure of 2026 was read on https://en.wikipedia.org/wiki/2026_United_States_ballot_measures (opened 2027-01-02) and compared with the game:

- **Already in the game:** Louisiana's two-term lifetime limit for governors, Colorado's graduated income tax (a lawsuit was pending in December), Alaska keeping ranked-choice voting.
- **Added now:** North Carolina caps the tax on incomes at 3.5% (Session Law 2026-4). New Mexico pays legislators the median household income from 2029 (amendment 4).
- **Now matches:** New Mexico ended the governor's pocket veto, so a bill left alone becomes law, as the game already has it.
- **Not modeled:** Iowa's two-thirds vote for income tax increases, Kentucky's pardon limits around an election, Wisconsin's ban on raising taxes by partial veto.

## Deliberate simplifications

1. **Tax increases** need more than a majority in Arizona (art. IX s. 22, two thirds), Arkansas (art. 5 s. 38, three quarters, or a vote of the people), California (art. XIII A s. 3, two thirds), Delaware (art. VIII ss. 10 and 11, three fifths), Florida (art. VII s. 19, two thirds), Iowa (income tax only, since November 2026, two thirds), Kentucky (s. 36, three fifths in odd years), Louisiana (art. VII s. 2, two thirds), Nevada (art. IV s. 18, two thirds), Oregon (art. IV s. 25, three fifths) and South Dakota (art. XI ss. 13 and 14, two thirds). The list may be incomplete. The game asks for the normal majority, because the change would make tax laws much harder there, which is a balance decision.
2. **Quorum** is a majority everywhere; Indiana, Oregon, Tennessee and Texas ask for two thirds.
3. **Kentucky and Virginia** spending and tax rules are tied to the kinds of provision the game has; debt and new offices are not provisions.
4. Alaska overrides in a joint session; the game asks each chamber.
