# How states choose their supreme courts (governing accuracy audit, December 2026)

## Sources (read through the tools available; neither is an official court site)

- Pollcheck, "State Supreme Courts: How Justices Are Chosen": https://www.pollcheck.com/state-supreme-courts/ (table of method, seats and term for all 50 states).
- Congress Countdown, "Judicial Elections 2026: How Judges Are Chosen in Every State": https://www.congresscountdown.com/judicial-elections (method and term; no seat counts).
- Brennan Center, "How State Judges Are Selected": https://www.brennancenter.org/our-work/research-reports/how-state-judges-are-selected : 38 states use elections in some form; 8 contested partisan, 14 nonpartisan; Virginia and South Carolina use legislative selection; Illinois, Kentucky, Louisiana and Mississippi elect by district.

The two tables agree on all but a few cells (Michigan labelled "Michigan method" or nonpartisan; Connecticut and Delaware "appointed" or "merit"; the Indiana term; New Mexico's term). Each state's own court website is the authority and was not read: every row is **to verify** against it.

## What the game does (`CTSEL` in `courts.js`)

Per state: method, seats, term. Methods: partisan election (8 states), nonpartisan election (14), governor-appoints-from-a-commission with retention elections (no legislative confirmation), governor appoints with legislative confirmation (no vote of the people), legislature elects (SC, VA). The bench is seeded with the real number of seats; elected benches follow the state's lean; the governor fills vacancies in election and retention states without a confirmation vote; in legislature states the legislature chooses; at the end of a term a justice stands: removed by voters with a probability that grows with how far they are from the state's lean (retention elections almost always keep the justice).

## Simplifications

District-based election of justices (IL, KY, LA, MS) is not modeled; California and Michigan's variants are approximated; reappointment of fixed-term appointed justices (CT, DE, HI, ME, NJ, NY, VT) is automatic; mandatory retirement ages are modeled only for Massachusetts and New Hampshire (70) and Rhode Island (life tenure), while other states keep the generic age-72 hazard; New Hampshire's five seats are from general knowledge. Justices chosen in partisan or nonpartisan elections are labeled as elected by the voters in their history, retirement news and bench card (pass 4).

## Bug found along the way

The initial bench tilt had the wrong sign: Republican-leaning states seated liberal-leaning benches (Alabama's court was liberal). Fixed in the same change.
