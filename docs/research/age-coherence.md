# Age coherence: people age with the calendar, die, and leave posts

Issue #169 finding 6 ("investigate unrelated identity reuse and age coherence").

## Problem found in the model

`ageOf(m)` (src/art.js) gave every non-player person the age `34 + 1.6 x years in office + a fixed 0-16 offset`. `docs/research/long-horizon.md` documents it as "a display and rule proxy, not a stored birth date". A 40-year idle world measured four consequences (seed OH/D/8, probe in the evidence section):

1. A person in office aged 1.6 years for every calendar year (5,114 observations in 80 quarters of more than one year per year).
2. A person out of office did not age at all (11,513 observations of no change in the pool). A defeated legislator who returned 30 years later was the same age as on the day they left.
3. Mortality existed only for sitting legislators, so everyone else was immortal.
4. The proxy hid immortal post-holders. Once ages follow the calendar, agency heads who had held their department for 393 quarters (98 years) with no turnover showed ages near 150, as did the 49 Speakers and 49 minority leaders of the other legislatures, the utility and advocacy officers of the energy sector and a home-state governor re-elected until age 143 in a world with no term limit.

## Sources

Retrieved 2026-12-08.

| Fact | Source | Use |
|---|---|---|
| Male probability of dying within a year: 0.0271 at 70, 0.0646 at 80, 0.1745 at 90 (2021 period life table). | U.S. Social Security Administration, Actuarial Life Table (ssa.gov/oact/STATS/table4c6_2021_TR2024.html), read through a search summary; the site returned a block page to direct requests, so the numbers are **to verify** against the table. | The population hazard out of office. `popHaz(a) = 0.0042 x exp(0.088 x (a - 50))` gives 0.0246, 0.0594 and 0.1436 (within 18% of the table at all three ages). It is three times the in-office hazard the model already used (members are healthier than their cohort; `docs/research/long-horizon.md`). |
| Median tenure of Senate-confirmed executive appointees is about two to three years: GAO median 2.1 years (1994); NAPA 3.3 years overall and 2.8 years in departments; under four years for first-term cabinet secretaries (McKinsey summary of the record from Reagan to Trump). | GAO, *Political Appointees* (GGD-94-115FS, gao.justia.com/department-of-labor/1994/4/political-appointees-ggd-94-115fs); National Academy of Public Administration study; McKinsey chart of the day on cabinet tenure. Secondary summaries, **to verify**. | Agency heads change on average about every 3.5 years (one chance in fourteen a quarter), plus death and retirement. |

## What the model does

* **Anchoring.** Each quarter `ageSweep()` records, once, `ag0` (age) and `aq` (quarter) for every member of a chamber and everyone in the people pool who has none, taking the age they already display. Nobody's age changes on the day they are anchored (tested). From then on `ageOf` is `ag0 + whole years since aq`. Optional fields; `SAVE_VER` stays 11; `loadText` is unchanged and never anchors or draws a random number.
* **Out of office.** Age keeps advancing. Death comes at an age fixed by the person's id: the conditional Gompertz quantile `deathAge(age at exit, u)` with `u = hs(id, 17)`, capped at 108. `gone(m)` is true from that age; a gone person is never a candidate or a leader, and their age stops at death.
* **Posts nobody else retires.** The sweep retires (as "died") pool persons who hold a post and reach their death age: other states' Speakers and minority leaders, utility and advocacy officers, story characters. Their owners already replaced a missing holder; they now also replace a dead one (`live(id)` in `almanac.js` and `energy.js`). Governors, presidents, justices and agency heads keep their own succession.
* **Agency heads.** `exAttrit` (src/exec.js): death at `popHaz` once 62 or older, a 20% chance each quarter of retiring once 70 or older, and a one-in-fourteen chance each quarter of ordinary turnover. All three are hashes of the person and quarter, so the rule draws no random numbers. Refilling uses the existing vacancy path (the player nominates when they are the chief executive; otherwise `npcAppoint`).
* **Re-election.** Nobody 85 or older is eligible to seek a term (`eligible`, `willRun`); chamber members keep their existing retirement pressure (`retirePr`).

## Measured effect (three worlds, 400 quarters, before / after)

| | before | after |
|---|---|---|
| Median age of legislators in office | 60-61 | 57-59 |
| Oldest legislator in office | 92-99 | 96-101 |
| U.S. House mean tenure (years) | 12.0-12.8 | 11.7-12.7 |
| Longest tenure in a chamber (years) | 32-38 | 33-43 |
| Agency heads: longest tenure (OH seed 8) | 393 quarters | 50 quarters |
| Agency posts vacant at a given time (average, quarters 40-300) | 6-7% | 19-20% |
| Mean agency morale (OH, TX) | 68-69 | 64 |
| Mean home-state unemployment (OH, TX; quarters 40-300) | 4.55-5.68 | 4.65-4.94 |
| People in the pool who died | 258-302 | 421-442 |
| Oldest person displayed | 99-104, 150 for post-holders | 108 |

## Simplifications

* A person's age at creation is the tenure proxy's value, not a birth year; only what happens afterwards is calendar-true.
* One mortality curve (male, 2021); no sex-specific or cohort effects.
* The in-office hazard is the old one-third-of-population rate; at 85 or older a member is pressed to retire as before.
* Vacancy share rose from 6% to 19% of agency heads; the real federal rate of vacant Senate-confirmed positions is also a persistent concern (Partnership for Public Service), so no correction was made, but the number is reported.
