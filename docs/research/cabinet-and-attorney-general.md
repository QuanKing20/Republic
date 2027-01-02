# Cabinet votes, the attorney general, and who may run (opened 2027-01-02)

Found by the reviewer in careers played by hand. Each point was checked before it was changed.

## Who chooses a state's attorney general
- 43 states: the voters. Alaska, Hawaii, New Hampshire, New Jersey, Wyoming: the governor. Maine: the legislature, every two years. Tennessee: the state Supreme Court, every eight years.
- Sources: https://en.wikipedia.org/wiki/State_attorney_general and the Alaska Legislature's file on SJR 12, https://www.akleg.gov/pdf/billfiles/Committee%20Bill%20Files/2015-2016%20-%2029th%20Legislature/SJUD29/SJUD29%20SJR%2012.pdf
- Before: every governor named and could dismiss the attorney general. Now (`AGSEL`, `ownAG`, `agTurn` in exec.js) the governor does so only in the five states. Elsewhere there is no Replace button, no nomination and no Senate vote; the post changes at its own election; a big case asks where the governor stands instead of what to order.
- Simplified: all elected ones are chosen with the governor (Pennsylvania's is chosen in presidential years); at the start of a career they share the governor's party; the chief deputy fills a gap; other elected department heads (schools, labor) are not modeled.

## How often a chamber refuses a cabinet name
- U.S. Senate: "fewer than 2 percent of all cabinet nominees since 1789" rejected. https://www.senate.gov/artandhistory/history/common/briefing/Nominations.htm , https://www.senate.gov/legislative/NominationsRejectedorWithdrawn.htm
- States: Wisconsin's 2019 rejection was the first there in decades (https://www.wxpr.org/post/making-history-wisconsin-senate-rejects-cabinet-nominee). Hawaii in 2023 refused more than in any year since statehood (https://news.yahoo.com/past-hawaii-governors-hit-nomination-213100624.html). Minnesota keeps a list (https://www.lrl.mn.gov/history/confirmations). No national count for states was found.
- Measured here (30 careers, ten states, 600 names of each kind):

| Chamber | Before | Now |
| --- | --- | --- |
| U.S. Senate, other party | 4% confirmed | 74% |
| State Senate, other party | 6% | 73% |
| Either, same party | 85 to 90% | 100% |

- The names that fail are weaker, less clean or further from the middle; for 9 in 10 posts at least one name of the chief's own party can win. Judges are still judged as before.

## Who may run for governor
- Pennsylvania: "seven years next preceding his election an inhabitant of this Commonwealth", for governor, lieutenant governor and attorney general (art. IV, sec. 5), read at https://50constitutions.org/pa/constitution . Other states ask for years of residence too (residency.md).
- Before: `hopefuls("gov")` took any former official in the country. Now only people of the home state.

## Checked and right as it was
- Virginia's short petition window: names count "on and after January 1" of the election year (Va. Code 24.2-506, https://law.lis.virginia.gov/vacode/title24.2/chapter5/section24.2-506/ ). The way through is a petition firm: see ballot-access-50-states.md.

## Heads from the other party (measured 2027-01-02)
A President career on an older build had five of seven heads from the other party. Real Presidents since Kennedy had 0 to 3 (PolitiFact, 10 February 2009, as cited in `tests/cabinet-own-party.test.js`). With the new votes, twelve careers of 20 years, looked at every second year: 0 to 3 of seven in every one of 120 looks at the President's cabinet and the governors' too, 6% of all posts. Nothing more was changed.
